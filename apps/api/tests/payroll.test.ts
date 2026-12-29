import type { KpiReview, KpiReviewSummary, PayrollPeriod, Payslip } from '@restaurant/shared';
import { calculatePay, getKpiBonus, getKpiGrade, getTotalScore, scoreCriterion } from '@restaurant/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { type Agent, PHONES, expectError, getBranchId, loginAs } from './helpers/client';
import {
  MONDAY,
  TUESDAY,
  addWorkedShift,
  createSchedule,
  getPositionIds,
  getUserId,
  recordAttendance,
  setStoreTime,
} from './helpers/workforce';

const MONTH = '2026-12';

describe('công thức KPI và lương', () => {
  it('chấm điểm theo mục tiêu, chỉ số càng thấp càng tốt và bỏ tiêu chí thiếu số liệu', () => {
    expect(scoreCriterion('ORDERS_HANDLED', 200, 150)).toBe(75);
    expect(scoreCriterion('ORDERS_HANDLED', 200, 500)).toBe(100);
    expect(scoreCriterion('AVERAGE_COOK_MINUTES', 10, 8)).toBe(100);
    expect(scoreCriterion('AVERAGE_COOK_MINUTES', 10, 20)).toBe(50);
    expect(scoreCriterion('REMAKE_RATE', 0, 5)).toBe(0);
    expect(
      getTotalScore([
        { weight: 60, score: 100 },
        { weight: 20, score: 50 },
        { weight: 20, score: null },
      ]),
    ).toBe(87.5);
    expect(getTotalScore([{ weight: 100, score: null }])).toBeNull();
    expect([95, 80, 60, 59.99].map(getKpiGrade)).toEqual(['A', 'B', 'C', 'D']);
    expect([95, 80, 60, null].map((score) => getKpiBonus(score, 1_000_000))).toEqual([1_000_000, 700_000, 0, 0]);
  });

  it('tính lương theo giờ, ca, tháng và làm thêm', () => {
    const base = {
      standardShifts: 26,
      overtimePercent: 150,
      workedShifts: 10,
      workedMinutes: 4500,
      paidLeaveDays: 0,
      overtimeMinutes: 60,
    };
    expect(calculatePay({ ...base, payType: 'HOURLY', baseRate: 28_000 })).toEqual({
      basePay: 2_100_000,
      overtimePay: 42_000,
    });
    expect(calculatePay({ ...base, payType: 'SHIFT', baseRate: 240_000 })).toEqual({
      basePay: 2_400_000,
      overtimePay: 45_000,
    });
    expect(
      calculatePay({ ...base, payType: 'MONTHLY', baseRate: 10_400_000, workedShifts: 25, paidLeaveDays: 3 }),
    ).toEqual({ basePay: 10_400_000, overtimePay: 75_000 });
  });
});

describe('làm thêm giờ, KPI và bảng lương', () => {
  let admin: Agent;
  let manager: Agent;
  let staff: Agent;
  let branchId: number;
  let staffId: number;
  let assignmentId: number;
  let period: { branchId: number; month: string };

  const getReviews = async (agent = manager): Promise<KpiReviewSummary[]> =>
    (await agent.get(`/api/kpi/reviews?branchId=${branchId}&month=${MONTH}`).expect(200)).body;
  const getReview = async (id: number): Promise<KpiReview> =>
    (await manager.get(`/api/kpi/reviews/${id}`).expect(200)).body;
  const getPeriod = async (): Promise<PayrollPeriod> =>
    (await manager.get(`/api/payroll/period?branchId=${branchId}&month=${MONTH}`).expect(200)).body;
  const findStaffReview = async () => (await getReviews(admin)).find(({ employee }) => employee.id === staffId)!;
  const adjust = (agent: Agent, body: object) =>
    agent.post('/api/payroll/adjustments').send({ ...period, userId: null, reason: 'Lý do thử', ...body });

  beforeAll(async () => {
    [admin, manager, staff] = await Promise.all([
      loginAs(PHONES.admin),
      loginAs(PHONES.manager),
      loginAs(PHONES.staff),
    ]);
    branchId = await getBranchId('Q1');
    staffId = await getUserId(PHONES.staff);
    period = { branchId, month: MONTH };
    const scheduleId = await createSchedule(manager, branchId);
    const shifts = [
      await addWorkedShift(manager, branchId, MONDAY, PHONES.staff, 'Phục vụ'),
      await addWorkedShift(manager, branchId, TUESDAY, PHONES.staff, 'Phục vụ'),
      await addWorkedShift(manager, branchId, MONDAY, PHONES.cashier, 'Thu ngân'),
    ];
    await manager.post(`/api/scheduling/schedules/${scheduleId}/publish`).expect(204);
    assignmentId = shifts[0]!.assignmentId;
    await recordAttendance(shifts[0]!, 90);
    await recordAttendance(shifts[1]!);
    await recordAttendance(shifts[2]!);
    setStoreTime(TUESDAY, '20:00');
  });

  it('làm thêm không vượt giờ ra ca thật, quản lý duyệt một lần', async () => {
    const send = (minutes: number) =>
      staff.post('/api/overtime').send({ assignmentId, minutes, reason: 'Đông khách cuối ca' });
    expectError(await send(120), 422, 'VALIDATION_ERROR');
    const { body } = await send(60).expect(201);
    expectError(await send(30), 409, 'CONFLICT');
    expectError(await staff.post(`/api/overtime/${body.id}/review`).send({ isApproved: true }), 403, 'FORBIDDEN');
    const review = () => manager.post(`/api/overtime/${body.id}/review`).send({ isApproved: true, note: null });
    const statuses = (await Promise.all([review(), review()])).map(({ status }) => status).sort();
    expect(statuses).toEqual([204, 409]);
    expect((await staff.get('/api/overtime').expect(200)).body.items).toMatchObject([
      { status: 'APPROVED', minutes: 60 },
    ]);
  });

  it('mẫu KPI phải đủ 100%, chỉ người có quyền mới sửa, mỗi lần sửa ra phiên bản mới', async () => {
    const { 'Phục vụ': positionId } = await getPositionIds();
    const criteria = [
      { metric: 'ATTENDANCE_RATE', label: 'Đi làm đủ ca', weight: 50, target: 100 },
      { metric: 'MANUAL_SCORE', label: 'Thái độ', weight: 50, target: 100 },
    ];
    const save = (agent: Agent, body: object) => agent.put(`/api/kpi/templates/${positionId}`).send(body);
    expectError(await save(admin, { bonusAmount: 0, criteria: criteria.slice(1) }), 422, 'VALIDATION_ERROR');
    expectError(await save(manager, { bonusAmount: 0, criteria }), 403, 'FORBIDDEN');
    await save(admin, { bonusAmount: 1_000_000, criteria }).expect(204);
    const { body } = await manager.get('/api/kpi/templates').expect(200);
    expect(body.find(({ position }: { position: { id: number } }) => position.id === positionId)).toMatchObject({
      version: 2,
      bonusAmount: 1_000_000,
    });
  });

  it('lập phiếu tự lấy số liệu, chấm xong mới công bố, không tự chấm mình', async () => {
    setStoreTime('2027-01-02', '09:00');
    const { body } = await manager.post('/api/kpi/reviews/generate').send(period).expect(200);
    expect(body.created).toBeGreaterThanOrEqual(3);
    expect(body.skipped).toContain('Kho Quận 1');
    const managerId = await getUserId(PHONES.manager);
    expect((await getReviews()).some(({ employee }) => employee.id === managerId)).toBe(false);

    const { id } = await findStaffReview();
    const review = await getReview(id);
    expect(review.items).toMatchObject([
      { actual: 100, score: 100 },
      { actual: null, score: null },
    ]);
    expectError(await manager.post(`/api/kpi/reviews/${id}/publish`), 409, 'REVIEW_INCOMPLETE');
    const manualId = review.items[1]!.id;
    const { body: saved } = await manager
      .put(`/api/kpi/reviews/${id}`)
      .send({ comment: 'Chăm chỉ', goals: 'Học pha chế', items: [{ id: manualId, actual: 40, note: 'Còn chậm' }] })
      .expect(200);
    expect(saved).toMatchObject({ score: 70, grade: 'C', bonus: 0 });
    await manager.post('/api/kpi/reviews/generate').send(period).expect(200);
    const regenerated = await findStaffReview();
    expect(regenerated.score).toBe(70);
    expect((await staff.get('/api/kpi/mine').expect(200)).body).toHaveLength(0);
    await manager.post(`/api/kpi/reviews/${regenerated.id}/publish`).expect(204);
    expect((await staff.get('/api/kpi/mine').expect(200)).body).toMatchObject([{ score: 70, comment: 'Chăm chỉ' }]);
  });

  it('nhân viên khiếu nại, quản lý chấp nhận thì chấm lại, chốt khi hết việc', async () => {
    const { id } = await findStaffReview();
    await staff.post(`/api/kpi/mine/${id}/appeal`).send({ reason: 'Tôi hỗ trợ thêm ca chiều' }).expect(204);
    expectError(await staff.post(`/api/kpi/mine/${id}/appeal`).send({ reason: 'Gửi lại' }), 409, 'CONFLICT');
    expectError(await manager.post('/api/kpi/reviews/lock').send(period), 409, 'CONFLICT');
    await manager
      .post(`/api/kpi/reviews/${id}/appeal`)
      .send({ isAccepted: true, response: 'Đã kiểm tra lại' })
      .expect(204);
    const { items } = await getReview(id);
    await manager
      .put(`/api/kpi/reviews/${id}`)
      .send({ comment: null, goals: null, items: [{ id: items[1]!.id, actual: 90, note: null }] })
      .expect(200);
    for (const { id: reviewId, status } of await getReviews()) {
      if (status !== 'DRAFT' || reviewId === id) continue;
      const other = await getReview(reviewId);
      await manager.put(`/api/kpi/reviews/${reviewId}`).send({
        comment: null,
        goals: null,
        items: other.items
          .filter(({ metric }) => metric === 'MANUAL_SCORE')
          .map((item) => ({ id: item.id, actual: 80, note: null })),
      });
    }
    await manager.post('/api/kpi/reviews/publish').send(period).expect(204);
    const drafts = (await getReviews()).filter(({ status }) => status === 'DRAFT');
    expect(drafts.map(({ positionName }) => positionName)).toEqual([]);
    await staff.post(`/api/kpi/mine/${id}/acknowledge`).send({ reply: 'Cảm ơn quản lý' }).expect(204);
    await manager.post('/api/kpi/reviews/lock').send(period).expect(204);
    expect(await findStaffReview()).toMatchObject({ status: 'LOCKED', score: 95, grade: 'A', bonus: 1_000_000 });
  });

  it('khoản cộng trừ cần người khác duyệt, nhân viên chỉ tự xin tạm ứng', async () => {
    expectError(await adjust(staff, { kind: 'BONUS', amount: 500_000 }), 403, 'FORBIDDEN');
    expectError(
      await adjust(staff, { kind: 'ADVANCE', amount: 500_000, userId: await getUserId(PHONES.cashier) }),
      403,
      'FORBIDDEN',
    );
    const { body: advance } = await adjust(staff, { kind: 'ADVANCE', amount: 200_000 }).expect(201);
    const { body: bonus } = await adjust(manager, { kind: 'BONUS', amount: 300_000, userId: staffId }).expect(201);
    const review = (agent: Agent, id: number) =>
      agent.post(`/api/payroll/adjustments/${id}/review`).send({ isApproved: true, note: null });
    expectError(await review(manager, bonus.id), 403, 'FORBIDDEN');
    await review(manager, advance.id).expect(204);
    await manager.post('/api/timesheets/lock').send(period).expect(204);
    expectError(await manager.post('/api/payroll/calculate').send(period), 409, 'CONFLICT');
    await review(admin, bonus.id).expect(204);
  });

  it('không tự đổi lương mình, đổi lương theo tháng áp dụng', async () => {
    const salary = {
      branchId,
      effectiveFrom: MONTH,
      payType: 'HOURLY',
      baseRate: 30_000,
      standardShifts: 26,
      overtimePercent: 150,
      allowances: [{ name: 'Tiền ăn', kind: 'PER_SHIFT', amount: 25_000 }],
    };
    expectError(
      await manager.put(`/api/payroll/salaries/${await getUserId(PHONES.manager)}`).send(salary),
      403,
      'FORBIDDEN',
    );
    expectError(await staff.get(`/api/payroll/salaries?branchId=${branchId}`), 403, 'FORBIDDEN');
    await manager.put(`/api/payroll/salaries/${staffId}`).send(salary).expect(204);
  });

  it('tính lương từ bảng công đã chốt, gửi duyệt, duyệt, trả và nhân viên xác nhận', async () => {
    await manager.post('/api/payroll/calculate').send(period).expect(204);
    const { payroll } = await getPeriod();
    const slip = payroll!.payslips.find(({ employee }) => employee.id === staffId)!;
    expect(slip).toMatchObject({
      workedShifts: 2,
      workedMinutes: 900,
      overtimeMinutes: 60,
      basePay: 450_000,
      overtimePay: 45_000,
      allowancePay: 50_000,
      kpiBonus: 1_000_000,
      additions: 300_000,
      deductions: 200_000,
      netPay: 1_645_000,
    });
    expect(payroll!.total).toBe(payroll!.payslips.reduce((sum, { netPay }) => sum + netPay, 0));

    const mine = async (): Promise<Payslip[]> => (await staff.get('/api/payroll/payslips/mine').expect(200)).body;
    await manager.post('/api/payroll/submit').send(period).expect(204);
    expect(await mine()).toHaveLength(0);
    const { payroll: submitted } = await getPeriod();
    const { id } = submitted!;
    expectError(await manager.post('/api/payroll/submit').send(period), 409, 'PAYROLL_LOCKED');
    expectError(
      await manager.post('/api/timesheets/unlock').send({ ...period, reason: 'Sửa công' }),
      409,
      'PAYROLL_LOCKED',
    );
    expectError(await adjust(staff, { kind: 'ADVANCE', amount: 100_000 }), 409, 'PAYROLL_LOCKED');
    expectError(await manager.post(`/api/payroll/${id}/review`).send({ isApproved: true }), 403, 'FORBIDDEN');
    expectError(await admin.post(`/api/payroll/${id}/pay`), 409, 'PAYROLL_CHANGED');
    await admin.post(`/api/payroll/${id}/review`).send({ isApproved: true, note: null }).expect(204);
    const results = await Promise.all([admin.post(`/api/payroll/${id}/pay`), admin.post(`/api/payroll/${id}/pay`)]);
    expect(results.map(({ status }) => status).sort()).toEqual([204, 409]);

    const [payslip] = await mine();
    expect(payslip).toMatchObject({ netPay: 1_645_000, month: MONTH });
    await staff.post(`/api/payroll/payslips/${payslip!.id}/acknowledge`).expect(204);
    const cashier = await loginAs(PHONES.cashier);
    expectError(await cashier.post(`/api/payroll/payslips/${payslip!.id}/acknowledge`), 409, 'CONFLICT');
    expectError(
      await manager.put(`/api/payroll/salaries/${staffId}`).send({
        branchId,
        effectiveFrom: MONTH,
        payType: 'HOURLY',
        baseRate: 10_000,
        standardShifts: 26,
        overtimePercent: 150,
        allowances: [],
      }),
      409,
      'CONFLICT',
    );
  });
});
