import type { ChecklistTemplate, checklistTemplateSchema } from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { badRequest, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';
import { recordAudit } from '../audit/audit.service';

type TemplateInput = z.output<typeof checklistTemplateSchema>;

const templateInclude = {
  items: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
} as const satisfies Prisma.ChecklistTemplateInclude;

const toTemplate = (
  template: Prisma.ChecklistTemplateGetPayload<{ include: typeof templateInclude }>,
): ChecklistTemplate => ({
  id: template.id,
  name: template.name,
  moment: template.moment,
  dueTime: template.dueTime,
  isActive: template.isActive,
  items: template.items.map(({ id, label }) => ({ id, label })),
});

export async function listChecklistTemplates(auth: AuthContext, branchId: number) {
  assertBranchAccess(auth, branchId);
  const templates = await prisma.checklistTemplate.findMany({
    where: { branchId },
    include: templateInclude,
    orderBy: [{ moment: 'asc' }, { id: 'asc' }],
  });
  return templates.map(toTemplate);
}

export async function createChecklistTemplate(auth: AuthContext, branchId: number, input: TemplateInput) {
  assertBranchAccess(auth, branchId);
  const { items, ...data } = input;
  const template = toTemplate(
    await prisma.checklistTemplate.create({
      data: { ...data, branchId, items: { create: items.map(({ label }, sortOrder) => ({ label, sortOrder })) } },
      include: templateInclude,
    }),
  );
  await recordAudit(prisma, auth, {
    action: 'checklist.create',
    entity: 'checklist',
    entityId: template.id,
    after: template,
  });
  return template;
}

const findTemplate = async (db: DbClient, auth: AuthContext, id: number) => {
  const template = await db.checklistTemplate.findUnique({ where: { id }, include: templateInclude });
  if (!template) throw notFound('Không tìm thấy checklist');
  assertBranchAccess(auth, template.branchId);
  return toTemplate(template);
};

export async function updateChecklistTemplate(auth: AuthContext, id: number, input: TemplateInput) {
  return prisma.$transaction(async (tx) => {
    const before = await findTemplate(tx, auth, id);
    const { items, ...data } = input;
    const keptIds = items.flatMap((item) => (item.id ? [item.id] : []));
    if (keptIds.some((itemId) => !before.items.some((item) => item.id === itemId))) {
      throw badRequest('Checklist đã được người khác sửa, hãy tải lại');
    }
    await tx.checklistItem.updateMany({ where: { templateId: id, id: { notIn: keptIds } }, data: { isActive: false } });
    for (const [sortOrder, { id: itemId, label }] of items.entries()) {
      if (itemId) await tx.checklistItem.update({ where: { id: itemId }, data: { label, sortOrder } });
      else await tx.checklistItem.create({ data: { templateId: id, label, sortOrder } });
    }
    await tx.checklistTemplate.update({ where: { id }, data });
    const after = await findTemplate(tx, auth, id);
    await recordAudit(tx, auth, { action: 'checklist.update', entity: 'checklist', entityId: id, before, after });
    return after;
  });
}
