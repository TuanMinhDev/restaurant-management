import type { TodayShift } from '@restaurant/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { isIpAllowed } from '../src/lib/network';
import { type Agent, PHONES, expectError, getBranchId, loginAs } from './helpers/client';
import {
  MONDAY,
  TUESDAY,
  assign,
  createSchedule,
  findShift,
  getBoard,
  getPositionIds,
  getUserId,
  setStoreTime,
} from './helpers/workforce';

describe('mạng của cửa hàng', () => {
  it('nhận địa chỉ đơn, dải mạng và địa chỉ IPv4 dạng IPv6', () => {
    const networks = [{ address: '203.0.113.10' }, { address: '192.168.1.0/24' }, { address: '2001:db8::/32' }];
    expect(isIpAllowed('203.0.113.10', networks)).toBe(true);
    expect(isIpAllowed('::ffff:192.168.1.77', networks)).toBe(true);
    expect(isIpAllowed('2001:db8::1', networks)).toBe(true);
    expect(isIpAllowed('192.168.2.1', networks)).toBe(false);
    expect(isIpAllowed(null, networks)).toBe(false);
    expect(isIpAllowed('192.168.2.1', [])).toBe(true);
    expect(isIpAllowed(null, [])).toBe(true);
  });
});

describe('chấm công và bảng công', () => {
  let manager: Agent;
  let staff: Agent;
  let branchId: number;
  let staffId: number;

  const getToday = async (): Promise<TodayShift[]> => (await staff.get('/api/attendance/today').expect(200)).body;
  const review = (id: number, isApproved = true) =>
    manager.post(`/api/attendance/requests/${id}/review`).send({ isApproved, note: isApproved ? null : 'Không đúng' });

  beforeAll(async () => {
    manager = await loginAs(PHONES.manager);
    staff = await loginAs(PHONES.staff);
    branchId = await getBranchId('Q1');
    staffId = await getUserId(PHONES.staff);
    const positions = await getPositionIds();
    const scheduleId = await createSchedule(manager, branchId);
    const board = await getBoard(manager, branchId);
    for (const date of [MONDAY, TUESDAY]) {
      await assign(manager, findShift(board, date, 'Ca sáng').id, staffId, positions['Phục vụ']!).expect(204);
    }
    await manager.post(`/api/scheduling/schedules/${scheduleId}/publish`).expect(204);
  });

  it('chưa tới giờ thì chưa vào ca được', async () => {
    setStoreTime(MONDAY, '05:00');
    const [today] = await getToday();
    expect(today).toMatchObject({ canCheckIn: false, canCheckOut: false });
    expectError(
      await staff.post('/api/attendance/check-in').send({ assignmentId: today!.shift.assignmentId }),
      409,
      'ATTENDANCE_NOT_ALLOWED',
    );
  });

  it('chưa điền mạng thì mở cho mọi nơi, đã điền thì sai mạng bị chặn, đúng mạng tự ghi nhận kèm phút trễ', async () => {
    setStoreTime(MONDAY, '06:12');
    const [today] = await getToday();
    const assignmentId = today!.shift.assignmentId;
    const checkIn = () => staff.post('/api/attendance/check-in').send({ assignmentId });
    expect(today).toMatchObject({ canCheckIn: true, isNetworkAllowed: true });
    await manager
      .post(`/api/attendance/networks?branchId=${branchId}`)
      .send({ address: '203.0.113.99', label: 'Mạng khác' })
      .expect(204);
    expect((await getToday())[0]).toMatchObject({ canCheckIn: true, isNetworkAllowed: false });
    expectError(await checkIn(), 409, 'NETWORK_NOT_ALLOWED');
    expectError(
      await staff.post('/api/attendance/check-in').set('X-Forwarded-For', '8.8.8.8').send({ assignmentId }),
      409,
      'NETWORK_NOT_ALLOWED',
    );

    const { body: settings } = await manager.get(`/api/attendance/settings?branchId=${branchId}`).expect(200);
    await manager
      .post(`/api/attendance/networks?branchId=${branchId}`)
      .send({ address: settings.currentIp, label: 'Wifi quán' })
      .expect(204);
    const results = await Promise.all([checkIn(), checkIn()]);
    expect(results.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect(results.find(({ status }) => status === 200)?.body.lateMinutes).toBe(12);

    setStoreTime(MONDAY, '13:40');
    const { body } = await staff.post('/api/attendance/check-out').send({ assignmentId }).expect(200);
    expect(body).toMatchObject({ earlyMinutes: 20, isAdjusted: false });
    expect(body.workedMinutes).toBe(7 * 60 + 28 - 30);
  });

  it('không chấm công hộ được', async () => {
    const [today] = await getToday();
    const cashier = await loginAs(PHONES.cashier);
    expectError(
      await cashier.post('/api/attendance/check-in').send({ assignmentId: today!.shift.assignmentId }),
      404,
      'NOT_FOUND',
    );
  });

  it('yêu cầu ngoại lệ chờ duyệt, quản lý duyệt thì mới tính công', async () => {
    setStoreTime(TUESDAY, '06:00');
    const today = (await getToday()).find(({ shift }) => shift.date === TUESDAY)!;
    const { assignmentId } = today.shift;
    const send = (body: Record<string, unknown>) =>
      staff.post('/api/attendance/requests').send({ assignmentId, reason: 'Wifi quán hỏng', ...body });
    const { body: checkIn } = await send({ kind: 'CHECK_IN' }).expect(201);
    expectError(await send({ kind: 'CHECK_IN' }), 409, 'CONFLICT');
    expectError(
      await staff.post(`/api/attendance/requests/${checkIn.id}/review`).send({ isApproved: true }),
      403,
      'FORBIDDEN',
    );
    const results = await Promise.all([review(checkIn.id), review(checkIn.id)]);
    expect(results.map(({ status }) => status).sort()).toEqual([204, 409]);

    setStoreTime(TUESDAY, '20:00');
    const { body: correction } = await send({ kind: 'CORRECTION', checkInTime: '', checkOutTime: '14:00' }).expect(201);
    await review(correction.id).expect(204);
    const { body: list } = await manager.get(`/api/attendance?branchId=${branchId}&date=${TUESDAY}`).expect(200);
    expect(list.items).toMatchObject([
      {
        employee: { id: staffId },
        attendance: { workedMinutes: 450, lateMinutes: 0, earlyMinutes: 0, isAdjusted: true },
      },
    ]);
  });

  it('chốt bảng công khi hết tháng, chốt rồi thì khóa sửa, mở lại cần lý do', async () => {
    const key = { branchId, month: '2026-12' };
    expectError(await manager.post('/api/timesheets/lock').send(key), 409, 'CONFLICT');
    setStoreTime('2027-01-05', '09:00');
    const [mine] = (await staff.get('/api/timesheets/mine?month=2026-12').expect(200)).body.days;
    const correction = {
      kind: 'CORRECTION',
      assignmentId: mine.shift.assignmentId,
      checkInTime: '',
      checkOutTime: '13:50',
      reason: 'Nhập nhầm giờ',
    };
    const { body: pending } = await staff.post('/api/attendance/requests').send(correction).expect(201);
    expectError(await manager.post('/api/timesheets/lock').send(key), 409, 'CONFLICT');
    await review(pending.id, false).expect(204);
    await manager.post('/api/timesheets/lock').send(key).expect(204);
    expectError(await manager.post('/api/timesheets/lock').send(key), 409, 'CONFLICT');

    const { body } = await manager.get(`/api/timesheets?branchId=${branchId}&month=2026-12`).expect(200);
    expect(body.isLocked).toBe(true);
    expect(body.entries).toMatchObject([
      {
        employee: { id: staffId },
        scheduledShifts: 2,
        workedShifts: 2,
        workedMinutes: 868,
        lateCount: 1,
        earlyCount: 1,
      },
    ]);
    expectError(await staff.post('/api/attendance/requests').send(correction), 409, 'TIMESHEET_LOCKED');
    expectError(await manager.post('/api/timesheets/unlock').send({ ...key, reason: '' }), 422, 'VALIDATION_ERROR');
    await manager
      .post('/api/timesheets/unlock')
      .send({ ...key, reason: 'Tính sót ca' })
      .expect(204);
    await staff.post('/api/attendance/requests').send(correction).expect(201);
  });

  it('bàn giao ca cần người nhận xác nhận, lệch thì phải ghi lý do', async () => {
    const { body } = await staff
      .post('/api/handovers')
      .send({
        branchId,
        toUserId: await getUserId(PHONES.cashier),
        shiftName: 'Ca sáng',
        openingCash: 500000,
        closingCash: 1250000,
        inventoryNote: null,
        equipmentNote: null,
        issueNote: null,
      })
      .expect(201);
    const cashier = await loginAs(PHONES.cashier);
    const respond = (agent: Agent, response: object) => agent.post(`/api/handovers/${body.id}/respond`).send(response);
    expectError(await respond(staff, { isAccepted: true, note: null }), 409, 'CONFLICT');
    expectError(await respond(cashier, { isAccepted: false, note: '' }), 422, 'VALIDATION_ERROR');
    await respond(cashier, { isAccepted: false, note: 'Thiếu 50.000' }).expect(204);
    expectError(await respond(cashier, { isAccepted: true, note: null }), 409, 'CONFLICT');
    await manager.post(`/api/handovers/${body.id}/review`).send({ note: 'Đã đối chiếu' }).expect(204);
    const kitchen = await loginAs(PHONES.kitchen);
    expect((await kitchen.get('/api/handovers').expect(200)).body.total).toBe(0);
    expect((await manager.get('/api/handovers').expect(200)).body.items).toMatchObject([
      { status: 'DISPUTED', reviewNote: 'Đã đối chiếu' },
    ]);
  });
});
