import type { AnnouncementReaders, DailyChecklist } from '@restaurant/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/config/database';
import { sendDueReminders } from '../src/modules/reminders/reminder.service';
import { type Agent, PHONES, expectError, getBranchId, loginAs } from './helpers/client';
import {
  MONDAY,
  assign,
  createSchedule,
  findShift,
  getBoard,
  getPositionIds,
  getUserId,
  getWeek,
  setStoreTime,
} from './helpers/workforce';

describe('tự xếp ca, nhắc việc, thông báo và checklist', () => {
  let admin: Agent;
  let manager: Agent;
  let staff: Agent;
  let cashier: Agent;
  let branchId: number;
  let staffId: number;
  let scheduleId: number;

  const countNotices = async (phone: string, title: string) =>
    prisma.notification.count({ where: { userId: await getUserId(phone), title } });

  beforeAll(async () => {
    admin = await loginAs(PHONES.admin);
    manager = await loginAs(PHONES.manager);
    staff = await loginAs(PHONES.staff);
    cashier = await loginAs(PHONES.cashier);
    branchId = await getBranchId('Q1');
    staffId = await getUserId(PHONES.staff);
  });

  it('nhắc đăng ký ca một lần cho người chưa đăng ký, rồi tự xếp từ đăng ký', async () => {
    scheduleId = await createSchedule(manager, branchId);
    await manager
      .post(`/api/scheduling/schedules/${scheduleId}/open`)
      .send({ registrationDeadline: '2026-12-27T10:00:00.000Z' })
      .expect(204);
    const { openShifts } = await getWeek(staff);
    for (const { id } of openShifts.filter(({ date }) => date === MONDAY)) {
      await staff.post('/api/my-work/registrations').send({ shiftId: id, note: null }).expect(204);
    }
    setStoreTime('2026-12-27', '08:00');
    await sendDueReminders();
    await sendDueReminders();
    expect(await countNotices(PHONES.staff, 'Sắp hết hạn đăng ký ca')).toBe(0);
    expect(await countNotices(PHONES.cashier, 'Sắp hết hạn đăng ký ca')).toBe(1);

    expectError(await staff.post(`/api/scheduling/schedules/${scheduleId}/auto-assign`), 403, 'FORBIDDEN');
    const { body } = await manager.post(`/api/scheduling/schedules/${scheduleId}/auto-assign`).expect(200);
    expect(body).toEqual({ assigned: 2, missing: 14 * 3 - 2 });
    const again = await manager.post(`/api/scheduling/schedules/${scheduleId}/auto-assign`).expect(200);
    expect(again.body.assigned).toBe(0);
    const board = await getBoard(manager, branchId);
    expect(findShift(board, MONDAY, 'Ca sáng').registrations[0]?.status).toBe('ASSIGNED');
  });

  it('nhắc trước ca, nhắc khi chưa vào ca và không nhắc trùng', async () => {
    const positions = await getPositionIds();
    const shift = findShift(await getBoard(manager, branchId), MONDAY, 'Ca sáng');
    await assign(manager, shift.id, await getUserId(PHONES.cashier), positions['Thu ngân']!).expect(204);
    await manager.post(`/api/scheduling/schedules/${scheduleId}/publish`).expect(204);
    expectError(await manager.post(`/api/scheduling/schedules/${scheduleId}/auto-assign`), 409, 'CONFLICT');

    setStoreTime(MONDAY, '05:30');
    await Promise.all([sendDueReminders(), sendDueReminders()]);
    expect(await countNotices(PHONES.staff, 'Sắp tới ca làm')).toBe(1);

    const { body: settings } = await manager.get(`/api/attendance/settings?branchId=${branchId}`).expect(200);
    await manager
      .post(`/api/attendance/networks?branchId=${branchId}`)
      .send({ address: settings.currentIp, label: 'Wifi' })
      .expect(204);
    const [today] = (await staff.get('/api/attendance/today').expect(200)).body;
    await staff.post('/api/attendance/check-in').send({ assignmentId: today.shift.assignmentId }).expect(200);

    setStoreTime(MONDAY, '06:20');
    await sendDueReminders();
    expect(await countNotices(PHONES.staff, 'Bạn chưa vào ca')).toBe(0);
    expect(await countNotices(PHONES.cashier, 'Bạn chưa vào ca')).toBe(1);
    expect(await countNotices(PHONES.manager, 'Nhân viên chưa vào ca')).toBe(1);

    const { body: summary } = await manager
      .get(`/api/attendance/summary?branchId=${branchId}&date=${MONDAY}`)
      .expect(200);
    expect(summary).toMatchObject({
      working: [{ id: staffId }],
      absent: [{ name: 'Thu ngân Quận 1' }],
      upcoming: [{ id: staffId }],
      finished: [],
    });
    expectError(await staff.get(`/api/attendance/summary?branchId=${branchId}&date=${MONDAY}`), 403, 'FORBIDDEN');

    setStoreTime(MONDAY, '14:20');
    await sendDueReminders();
    expect(await countNotices(PHONES.staff, 'Bạn chưa ra ca')).toBe(1);
  });

  it('thông báo nội bộ chỉ tới đúng chi nhánh và đếm được ai đã đọc', async () => {
    const post = (agent: Agent, target: number | null) =>
      agent
        .post('/api/announcements')
        .send({ branchId: target, title: 'Đồng phục mới', body: 'Mặc từ thứ Hai', isPinned: true });
    expectError(await post(staff, branchId), 403, 'FORBIDDEN');
    expectError(await post(manager, null), 403, 'FORBIDDEN');
    expectError(await post(manager, await getBranchId('TD')), 403, 'FORBIDDEN');
    const { body: created } = await post(manager, branchId).expect(201);
    await post(admin, await getBranchId('TD')).expect(201);

    const list = (await staff.get('/api/announcements').expect(200)).body;
    expect(list.items).toMatchObject([{ id: created.id, isRead: false, readCount: 0 }]);
    await staff.post(`/api/announcements/${created.id}/read`).expect(204);
    await staff.post(`/api/announcements/${created.id}/read`).expect(204);
    const readers = (await manager.get(`/api/announcements/${created.id}/readers`).expect(200))
      .body as AnnouncementReaders;
    expect(readers.read.map(({ id }) => id)).toEqual([staffId]);
    expect(readers.unread.map(({ name }) => name).sort()).toEqual(['Kho Quận 1', 'Pha chế Quận 1', 'Thu ngân Quận 1']);
    const customer = await loginAs(PHONES.customer);
    expectError(await customer.get('/api/announcements'), 403, 'FORBIDDEN');
    expectError(await staff.delete(`/api/announcements/${created.id}`), 403, 'FORBIDDEN');
    await manager.delete(`/api/announcements/${created.id}`).expect(204);
  });

  it('checklist ghi rõ ai làm, báo trễ và giữ lịch sử khi sửa', async () => {
    const getDaily = async (agent = staff, date = MONDAY): Promise<DailyChecklist[]> =>
      (await agent.get(`/api/checklists?branchId=${branchId}&date=${date}`).expect(200)).body;
    const [opening] = await getDaily();
    expect(opening).toMatchObject({ name: 'Mở cửa hàng', isOverdue: true });
    const [first, second] = opening!.items;
    const check = (agent: Agent, id: number, isChecked: boolean) =>
      agent.put(`/api/checklists/items/${id}/check`).send({ isChecked, note: null });

    const results = await Promise.all([check(staff, first!.id, true), check(staff, first!.id, true)]);
    expect(results.map(({ status }) => status).sort()).toEqual([204, 409]);
    await check(cashier, second!.id, true).expect(204);
    expectError(await check(staff, second!.id, false), 403, 'FORBIDDEN');
    await check(manager, second!.id, false).expect(204);
    expectError(await check(await loginAs(PHONES.customer), second!.id, true), 403, 'FORBIDDEN');

    const { body: templates } = await manager.get(`/api/checklists/templates?branchId=${branchId}`).expect(200);
    const { id, items, ...template } = templates[0];
    await manager
      .put(`/api/checklists/templates/${id}`)
      .send({ ...template, items: [...items.slice(1), { label: 'Bật nhạc' }] })
      .expect(200);
    const [today] = await getDaily();
    expect(today!.items.map(({ label }) => label)).toContain('Bật nhạc');
    expect(today!.items.find((item) => item.id === first!.id)?.check?.userId).toBe(staffId);
    expect(await countNotices(PHONES.manager, 'Checklist chưa xong')).toBe(2);

    setStoreTime('2026-12-29', '01:00');
    const closing = (await getDaily(staff, MONDAY)).find(({ moment }) => moment === 'CLOSING')!;
    await check(staff, closing.items[0]!.id, true).expect(204);
    const afterMidnight = (await getDaily(staff, MONDAY)).find(({ moment }) => moment === 'CLOSING')!;
    expect(afterMidnight.items[0]?.check?.userId).toBe(staffId);
  });

  it('nhắc hợp đồng sắp hết hạn cho người quản lý hồ sơ', async () => {
    const { body } = await manager.get('/api/employees?search=0900000003').expect(200);
    const [employee] = body.items;
    await manager
      .put(`/api/employees/${staffId}`)
      .send({
        positionIds: employee.positions.map(({ id }: { id: number }) => id),
        employmentType: 'FULL_TIME',
        status: 'WORKING',
        hiredOn: '2026-01-10',
        contractEndsOn: '2027-01-10',
        emergencyContact: null,
        note: null,
      })
      .expect(200);
    await sendDueReminders();
    await sendDueReminders();
    expect(await countNotices(PHONES.manager, 'Hợp đồng sắp hết hạn')).toBe(1);
  });
});
