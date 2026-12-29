import type { AllowanceKind, KpiMetric, PayType } from '@restaurant/shared';
import type { DbClient } from '../../src/config/database';

const EFFECTIVE_FROM = '2026-01';

interface CriterionSeed {
  metric: KpiMetric;
  label: string;
  weight: number;
  target: number;
}

const discipline: CriterionSeed[] = [
  { metric: 'ATTENDANCE_RATE', label: 'Đi làm đủ ca', weight: 20, target: 100 },
  { metric: 'ON_TIME_RATE', label: 'Đúng giờ', weight: 20, target: 95 },
];

const attitude: CriterionSeed = { metric: 'MANUAL_SCORE', label: 'Thái độ và phối hợp', weight: 30, target: 100 };

const templates: Record<string, { bonusAmount: number; criteria: CriterionSeed[] }> = {
  'Pha chế': {
    bonusAmount: 1_000_000,
    criteria: [
      ...discipline,
      { metric: 'AVERAGE_COOK_MINUTES', label: 'Tốc độ pha chế', weight: 15, target: 5 },
      { metric: 'REMAKE_RATE', label: 'Món làm lại', weight: 15, target: 2 },
      attitude,
    ],
  },
  'Phục vụ': {
    bonusAmount: 700_000,
    criteria: [...discipline, { metric: 'CHECKLIST_DONE', label: 'Việc checklist', weight: 30, target: 40 }, attitude],
  },
  'Thu ngân': {
    bonusAmount: 700_000,
    criteria: [...discipline, { metric: 'ORDERS_HANDLED', label: 'Đơn đã xử lý', weight: 30, target: 600 }, attitude],
  },
  'Quản lý ca': {
    bonusAmount: 2_000_000,
    criteria: [
      ...discipline,
      { metric: 'BRANCH_REVENUE', label: 'Doanh thu chi nhánh', weight: 30, target: 300_000_000 },
      attitude,
    ],
  },
};

const salaries: {
  phone: string;
  payType: PayType;
  baseRate: number;
  allowances?: { name: string; kind: AllowanceKind; amount: number }[];
}[] = [
  {
    phone: '0900000002',
    payType: 'MONTHLY',
    baseRate: 15_000_000,
    allowances: [{ name: 'Phụ cấp trách nhiệm', kind: 'MONTHLY', amount: 1_000_000 }],
  },
  {
    phone: '0900000003',
    payType: 'HOURLY',
    baseRate: 28_000,
    allowances: [{ name: 'Tiền ăn', kind: 'PER_SHIFT', amount: 25_000 }],
  },
  {
    phone: '0900000004',
    payType: 'MONTHLY',
    baseRate: 11_000_000,
    allowances: [{ name: 'Tiền ăn', kind: 'PER_SHIFT', amount: 25_000 }],
  },
  { phone: '0900000006', payType: 'SHIFT', baseRate: 260_000 },
  { phone: '0900000007', payType: 'MONTHLY', baseRate: 9_000_000 },
];

export async function seedPerformance(db: DbClient) {
  if ((await db.kpiTemplate.count()) || (await db.salaryProfile.count())) return false;
  const admin = await db.user.findUnique({ where: { phone: '0900000001' }, select: { id: true } });
  if (!admin) return false;
  for (const [name, { bonusAmount, criteria }] of Object.entries(templates)) {
    const position = await db.position.findUnique({ where: { name } });
    if (!position) continue;
    await db.kpiTemplate.create({
      data: { positionId: position.id, version: 1, bonusAmount, createdById: admin.id, criteria: { create: criteria } },
    });
  }
  for (const { phone, allowances = [], ...salary } of salaries) {
    const user = await db.user.findUnique({ where: { phone }, include: { branches: true } });
    const branchId = user?.branches[0]?.branchId;
    if (!user || !branchId) continue;
    await db.salaryProfile.create({
      data: {
        ...salary,
        branchId,
        userId: user.id,
        effectiveFrom: EFFECTIVE_FROM,
        createdById: admin.id,
        allowances: { create: allowances },
      },
    });
  }
  return true;
}
