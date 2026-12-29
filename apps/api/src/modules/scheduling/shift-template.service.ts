import type { ShiftTemplate, shiftTemplateSchema } from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';
import { recordAudit } from '../audit/audit.service';
import { assertPositionsExist } from '../employees/position.service';
import { toRequirements } from './shift.mapper';

type TemplateInput = z.output<typeof shiftTemplateSchema>;

const templateInclude = {
  requirements: { include: { position: { select: { name: true } } }, orderBy: { positionId: 'asc' } },
} satisfies Prisma.ShiftTemplateInclude;

const toTemplate = (template: Prisma.ShiftTemplateGetPayload<{ include: typeof templateInclude }>): ShiftTemplate => ({
  id: template.id,
  name: template.name,
  startTime: template.startTime,
  endTime: template.endTime,
  breakMinutes: template.breakMinutes,
  requirements: toRequirements(template.requirements),
});

async function findTemplate(db: DbClient, auth: AuthContext, id: number) {
  const template = await db.shiftTemplate.findUnique({ where: { id }, include: templateInclude });
  if (!template) throw notFound('Không tìm thấy mẫu ca');
  assertBranchAccess(auth, template.branchId);
  return toTemplate(template);
}

export async function listTemplates(auth: AuthContext, branchId: number) {
  assertBranchAccess(auth, branchId);
  const templates = await prisma.shiftTemplate.findMany({
    where: { branchId },
    include: templateInclude,
    orderBy: [{ startTime: 'asc' }, { id: 'asc' }],
  });
  return templates.map(toTemplate);
}

const assertRequirements = (db: DbClient, { requirements }: TemplateInput) =>
  assertPositionsExist(
    db,
    requirements.map(({ positionId }) => positionId),
  );

export async function createTemplate(auth: AuthContext, branchId: number, input: TemplateInput) {
  assertBranchAccess(auth, branchId);
  await assertRequirements(prisma, input);
  const { requirements, ...data } = input;
  const template = toTemplate(
    await prisma.shiftTemplate.create({
      data: { ...data, branchId, requirements: { create: requirements } },
      include: templateInclude,
    }),
  );
  await recordAudit(prisma, auth, {
    action: 'shift_template.create',
    entity: 'shift_template',
    entityId: template.id,
    after: template,
  });
  return template;
}

export async function updateTemplate(auth: AuthContext, id: number, input: TemplateInput) {
  return prisma.$transaction(async (tx) => {
    const before = await findTemplate(tx, auth, id);
    await assertRequirements(tx, input);
    const { requirements, ...data } = input;
    const after = toTemplate(
      await tx.shiftTemplate.update({
        where: { id },
        data: { ...data, requirements: { deleteMany: {}, create: requirements } },
        include: templateInclude,
      }),
    );
    await recordAudit(tx, auth, {
      action: 'shift_template.update',
      entity: 'shift_template',
      entityId: id,
      before,
      after,
    });
    return after;
  });
}

export async function deleteTemplate(auth: AuthContext, id: number) {
  await prisma.$transaction(async (tx) => {
    const before = await findTemplate(tx, auth, id);
    await tx.shiftTemplate.delete({ where: { id } });
    await recordAudit(tx, auth, { action: 'shift_template.delete', entity: 'shift_template', entityId: id, before });
  });
}
