import { beforeAll, describe, expect, it } from 'vitest';
import { type Agent, PHONES, expectError, getBranchId, loginAs } from './helpers/client';
import {
  MONDAY,
  TUESDAY,
  WEEK,
  assign,
  createSchedule,
  findShift,
  getBoard,
  getPositionIds,
  getUserId,
  getWeek,
} from './helpers/workforce';

describe('xếp lịch, đổi ca và nghỉ phép', () => {
  let admin: Agent;
  let manager: Agent;
  let staff: Agent;
  let cashier: Agent;
  let branchId: number;
  let staffId: number;
  let cashierId: number;
  let scheduleId: number;
  let positions: Record<string, number>;

  const shiftOn = async (date: string, name: string) => findShift(await getBoard(manager, branchId), date, name);

  beforeAll(async () => {
    admin = await loginAs(PHONES.admin);
    manager = await loginAs(PHONES.manager);
    staff = await loginAs(PHONES.staff);
    cashier = await loginAs(PHONES.cashier);
    branchId = await getBranchId('Q1');
    [staffId, cashierId] = [await getUserId(PHONES.staff), await getUserId(PHONES.cashier)];
    positions = await getPositionIds();
  });

  it('tạo lịch tuần từ mẫu ca, mỗi tuần chỉ một lịch', async () => {
    scheduleId = await createSchedule(manager, branchId);
    const board = await getBoard(manager, branchId);
    expect(board.shifts).toHaveLength(14);
    expect(board.schedule?.status).toBe('DRAFT');
    const again = await manager
      .post('/api/scheduling/schedules')
      .send({ branchId, weekStart: WEEK, source: 'EMPTY', registrationDeadline: '2026-12-27T10:00:00.000Z' });
    expectError(again, 409, 'CONFLICT');
  });

  it('nhân viên không xếp lịch được và không đụng chi nhánh khác', async () => {
    expectError(await staff.get(`/api/scheduling/schedules?branchId=${branchId}&weekStart=${WEEK}`), 403, 'FORBIDDEN');
    const other = await getBranchId('TD');
    expectError(await manager.get(`/api/scheduling/schedules?branchId=${other}&weekStart=${WEEK}`), 403, 'FORBIDDEN');
  });

  it('chỉ đăng ký được khi mở đăng ký và còn hạn', async () => {
    const shift = await shiftOn(MONDAY, 'Ca sáng');
    const register = () => staff.post('/api/my-work/registrations').send({ shiftId: shift.id, note: 'Em rảnh' });
    expectError(await register(), 409, 'REGISTRATION_CLOSED');
    expect((await getWeek(staff)).openShifts).toHaveLength(0);
    await manager
      .post(`/api/scheduling/schedules/${scheduleId}/open`)
      .send({ registrationDeadline: '2026-12-27T10:00:00.000Z' })
      .expect(204);
    await register().expect(204);
    const mine = (await getWeek(staff)).openShifts.find(({ id }) => id === shift.id);
    expect(mine?.myRegistration?.status).toBe('PENDING');
    expect((await shiftOn(MONDAY, 'Ca sáng')).registrations).toHaveLength(1);
  });

  it('chặn xếp sai vị trí và trùng giờ, đăng ký chuyển thành đã xếp', async () => {
    const shift = await shiftOn(MONDAY, 'Ca sáng');
    expectError(await assign(manager, shift.id, staffId, positions['Pha chế']!), 409, 'CONFLICT');
    await assign(manager, shift.id, staffId, positions['Phục vụ']!).expect(204);
    expect((await shiftOn(MONDAY, 'Ca sáng')).registrations[0]?.status).toBe('ASSIGNED');

    const { body } = await manager
      .post(`/api/scheduling/schedules/${scheduleId}/shifts`)
      .send({ date: MONDAY, name: 'Ca gãy', startTime: '13:00', endTime: '17:00', breakMinutes: 0, requirements: [] })
      .expect(201);
    expectError(await assign(manager, body.id, staffId, positions['Phục vụ']!), 409, 'SHIFT_OVERLAP');
    await manager.delete(`/api/scheduling/shifts/${body.id}`).expect(204);
  });

  it('nhân viên chỉ thấy lịch sau khi công bố', async () => {
    const tuesday = await shiftOn(TUESDAY, 'Ca chiều');
    await assign(manager, tuesday.id, cashierId, positions['Phục vụ']!).expect(204);
    expect((await getWeek(staff)).shifts).toHaveLength(0);
    await manager.post(`/api/scheduling/schedules/${scheduleId}/publish`).expect(204);
    expect((await getWeek(staff)).shifts).toMatchObject([{ name: 'Ca sáng', isAcknowledged: false }]);
    await staff.post('/api/my-work/acknowledge').send({ weekStart: WEEK }).expect(204);
    expect((await getWeek(staff)).shifts[0]?.isAcknowledged).toBe(true);
    const { body } = await staff.get('/api/notifications').expect(200);
    expect(JSON.stringify(body)).toContain('/dashboard/my-work?tab=schedule');
  });

  it('đồng nghiệp bận trùng giờ không có trong danh sách nhờ làm thay', async () => {
    const [mine] = (await getWeek(staff)).shifts;
    const candidates = async () =>
      (await staff.get(`/api/shift-swaps/candidates?assignmentId=${mine!.assignmentId}`).expect(200)).body;
    const { body } = await manager
      .post(`/api/scheduling/schedules/${scheduleId}/shifts`)
      .send({ date: MONDAY, name: 'Ca gãy', startTime: '13:00', endTime: '17:00', breakMinutes: 0, requirements: [] })
      .expect(201);
    await assign(manager, body.id, cashierId, positions['Phục vụ']!).expect(204);
    expect(await candidates()).toEqual([]);
    await manager.delete(`/api/scheduling/shifts/${body.id}`).expect(204);
    expect(await candidates()).toMatchObject([{ id: cashierId }]);
  });

  it('đổi ca cần đồng nghiệp đồng ý rồi quản lý duyệt', async () => {
    const [mine] = (await getWeek(staff)).shifts;
    const { body: candidates } = await staff
      .get(`/api/shift-swaps/candidates?assignmentId=${mine!.assignmentId}`)
      .expect(200);
    expect(candidates).toMatchObject([{ id: cashierId, shifts: [{ name: 'Ca chiều' }] }]);

    const { body } = await staff
      .post('/api/shift-swaps')
      .send({
        sourceAssignmentId: mine!.assignmentId,
        coworkerId: cashierId,
        targetAssignmentId: candidates[0].shifts[0].assignmentId,
        reason: 'Bận việc nhà',
      })
      .expect(201);
    const review = () => manager.post(`/api/shift-swaps/${body.id}/review`).send({ isApproved: true, note: null });
    expectError(await review(), 409, 'SWAP_CHANGED');
    expectError(await staff.post(`/api/shift-swaps/${body.id}/respond`).send({ isAccepted: true }), 404, 'NOT_FOUND');
    await cashier.post(`/api/shift-swaps/${body.id}/respond`).send({ isAccepted: true }).expect(204);
    const results = await Promise.all([review(), review()]);
    expect(results.map(({ status }) => status).sort()).toEqual([204, 409]);
    expect((await getWeek(staff)).shifts).toMatchObject([{ name: 'Ca chiều', date: TUESDAY }]);
    expect((await getWeek(cashier)).shifts).toMatchObject([{ name: 'Ca sáng', date: MONDAY }]);
  });

  it('duyệt nghỉ phép thì gỡ ca trùng và không xếp lại được', async () => {
    const leave = { type: 'ANNUAL', startDate: TUESDAY, endDate: TUESDAY, reason: 'Về quê' };
    const { body } = await staff.post('/api/leave-requests').send(leave).expect(201);
    expectError(await staff.post('/api/leave-requests').send(leave), 409, 'CONFLICT');
    expectError(await staff.get('/api/leave-requests?scope=managed'), 403, 'FORBIDDEN');
    const { body: list } = await manager.get('/api/leave-requests?scope=managed&isPending=true').expect(200);
    expect(list.items).toMatchObject([{ id: body.id, affectedShifts: 1 }]);
    const { body: result } = await manager
      .post(`/api/leave-requests/${body.id}/review`)
      .send({ isApproved: true, note: null })
      .expect(200);
    expect(result.removedShifts).toBe(1);
    expect((await getWeek(staff)).shifts).toHaveLength(0);
    const shift = await shiftOn(TUESDAY, 'Ca sáng');
    expectError(await assign(manager, shift.id, staffId, positions['Phục vụ']!), 409, 'CONFLICT');
  });

  it('quản lý không tự duyệt đơn nghỉ của mình, admin duyệt được', async () => {
    const { body } = await manager
      .post('/api/leave-requests')
      .send({ type: 'SICK', startDate: MONDAY, endDate: MONDAY, reason: 'Bị ốm' })
      .expect(201);
    const send = (agent: Agent) =>
      agent.post(`/api/leave-requests/${body.id}/review`).send({ isApproved: true, note: null });
    expectError(await send(manager), 403, 'FORBIDDEN');
    await send(admin).expect(200);
  });

  it('hai quản lý xếp cùng lúc hai ca trùng giờ thì chỉ một ca được nhận', async () => {
    const nextWeek = '2027-01-04';
    const nextId = await createSchedule(manager, branchId, nextWeek, 'EMPTY');
    const create = async (startTime: string, endTime: string) =>
      (
        await manager
          .post(`/api/scheduling/schedules/${nextId}/shifts`)
          .send({ date: nextWeek, name: 'Ca thử', startTime, endTime, breakMinutes: 0, requirements: [] })
          .expect(201)
      ).body.id as number;
    const [first, second] = [await create('08:00', '12:00'), await create('11:00', '15:00')];
    const results = await Promise.all([
      assign(manager, first, staffId, positions['Phục vụ']!),
      assign(admin, second, staffId, positions['Phục vụ']!),
    ]);
    expect(results.map(({ status }) => status).sort()).toEqual([204, 409]);
  });
});
