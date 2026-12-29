import { ROLES } from '@restaurant/shared';
import type { DbClient } from '../../src/config/database';
import { hashPassword } from '../../src/lib/password';

const BRANCH_CODE = 'Q1';
const SECOND_STAFF = { phone: '0900000006', fullName: 'Thu ngân Quận 1' };

const positionsByPhone: Record<string, string[]> = {
  '0900000002': ['Quản lý ca'],
  '0900000003': ['Phục vụ', 'Đóng gói'],
  '0900000004': ['Pha chế'],
  '0900000006': ['Thu ngân', 'Phục vụ'],
};

const templates = [
  { name: 'Ca sáng', startTime: '06:00', endTime: '14:00', breakMinutes: 30 },
  { name: 'Ca chiều', startTime: '14:00', endTime: '22:00', breakMinutes: 30 },
];

const checklists = [
  {
    name: 'Mở cửa hàng',
    moment: 'OPENING',
    dueTime: '06:30',
    items: [
      'Vệ sinh quầy pha chế',
      'Ủ trà và nấu trân châu',
      'Kiểm tra sữa, trái cây và đá viên',
      'Vệ sinh máy pha cà phê và máy dập nắp',
      'Đếm tiền quỹ đầu ca',
    ],
  },
  {
    name: 'Đóng cửa hàng',
    moment: 'CLOSING',
    dueTime: '23:30',
    items: [
      'Đối soát tiền quỹ',
      'Xử lý đơn còn tồn',
      'Bỏ trà và trân châu còn thừa',
      'Vệ sinh máy pha chế và khu vực khách',
      'Tắt thiết bị, khóa cửa',
    ],
  },
] as const;

const requirements = [
  { name: 'Phục vụ', quantity: 1 },
  { name: 'Pha chế', quantity: 1 },
  { name: 'Thu ngân', quantity: 1 },
];

async function seedChecklists(db: DbClient, branchId: number) {
  if (await db.checklistTemplate.count()) return;
  for (const { items, ...checklist } of checklists) {
    await db.checklistTemplate.create({
      data: { ...checklist, branchId, items: { create: items.map((label, sortOrder) => ({ label, sortOrder })) } },
    });
  }
}

export async function seedWorkforce(db: DbClient, password: string) {
  const branch = await db.branch.findUnique({ where: { code: BRANCH_CODE } });
  if (!branch) return false;
  await seedChecklists(db, branch.id);
  if (await db.shiftTemplate.count()) return false;

  if (!(await db.user.findUnique({ where: { phone: SECOND_STAFF.phone } }))) {
    await db.user.create({
      data: {
        ...SECOND_STAFF,
        passwordHash: await hashPassword(password),
        roles: { create: { role: { connect: { code: ROLES.STAFF } } } },
        branches: { create: { branchId: branch.id } },
      },
    });
  }

  for (const [phone, names] of Object.entries(positionsByPhone)) {
    const user = await db.user.findUnique({ where: { phone }, select: { id: true } });
    if (!user) continue;
    const positions = await db.position.findMany({ where: { name: { in: names } } });
    await db.employee.createMany({ data: [{ userId: user.id }], skipDuplicates: true });
    await db.employeePosition.createMany({
      data: positions.map(({ id }) => ({ userId: user.id, positionId: id })),
      skipDuplicates: true,
    });
  }

  for (const template of templates) {
    await db.shiftTemplate.create({
      data: {
        ...template,
        branchId: branch.id,
        requirements: {
          create: requirements.map(({ name, quantity }) => ({ quantity, position: { connect: { name } } })),
        },
      },
    });
  }
  return true;
}
