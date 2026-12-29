import {
  INCIDENT_SEVERITY_LABELS,
  type Incident,
  PERMISSIONS,
  type incidentQuerySchema,
  type incidentSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, invalidField, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess, assertBranchMember, can, getBranchFilter } from '../../lib/auth-context';
import { toIso } from '../../lib/iso-date';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { personSelect, toPerson } from '../../lib/person';
import { recordAudit } from '../audit/audit.service';
import { findApproverIds, findBranchUserIds } from '../auth/auth.repository';
import { activeStaffWhere } from '../employees/employee.service';
import { notify } from '../notifications/notification.service';

const INCIDENTS_LINK = '/dashboard/incidents';

const incidentInclude = {
  branch: { select: { id: true, name: true } },
  asset: { select: { id: true, name: true } },
  reporter: personSelect,
  assignee: personSelect,
} satisfies Prisma.IncidentInclude;

const toIncident = (incident: Prisma.IncidentGetPayload<{ include: typeof incidentInclude }>): Incident => ({
  id: incident.id,
  branch: incident.branch,
  asset: incident.asset,
  kind: incident.kind,
  severity: incident.severity,
  title: incident.title,
  description: incident.description,
  occurredAt: incident.occurredAt.toISOString(),
  status: incident.status,
  reporter: toPerson(incident.reporter),
  assignee: incident.assignee && toPerson(incident.assignee),
  resolution: incident.resolution,
  resolvedAt: toIso(incident.resolvedAt),
});

export async function listIncidents(auth: AuthContext, query: z.output<typeof incidentQuerySchema>) {
  const where: Prisma.IncidentWhereInput = {
    branchId: getBranchFilter(auth, query.branchId),
    status: query.status,
    ...(!can(auth, PERMISSIONS.INCIDENT_MANAGE) && {
      OR: [{ reporterId: auth.userId }, { assigneeId: auth.userId }],
    }),
  };
  const [incidents, total] = await Promise.all([
    prisma.incident.findMany({ where, include: incidentInclude, orderBy: { id: 'desc' }, ...toPageArgs(query) }),
    prisma.incident.count({ where }),
  ]);
  return toPaginated(incidents.map(toIncident), total, query);
}

export async function reportIncident(auth: AuthContext, input: z.output<typeof incidentSchema>) {
  if (!auth.hasAllBranches) assertBranchMember(auth, input.branchId);
  if (input.occurredAt.getTime() > Date.now()) throw invalidField('occurredAt', 'Giờ xảy ra không thể ở tương lai');
  if (input.assetId && !(await prisma.asset.count({ where: { id: input.assetId, branchId: input.branchId } }))) {
    throw invalidField('assetId', 'Thiết bị không thuộc chi nhánh này');
  }
  const { id } = await prisma.$transaction(async (tx) => {
    const incident = await tx.incident.create({ data: { ...input, reporterId: auth.userId } });
    if (input.assetId) {
      await tx.asset.updateMany({ where: { id: input.assetId, status: 'ACTIVE' }, data: { status: 'BROKEN' } });
    }
    return incident;
  });
  const findRecipients = input.severity === 'CRITICAL' ? findApproverIds : findBranchUserIds;
  const recipients = await findRecipients(prisma, input.branchId, PERMISSIONS.INCIDENT_MANAGE);
  await notify({
    userIds: recipients.filter((userId) => userId !== auth.userId),
    title: `Sự cố ${INCIDENT_SEVERITY_LABELS[input.severity].toLowerCase()}`,
    body: input.title,
    link: INCIDENTS_LINK,
  });
  return { id };
}

async function findManaged(auth: AuthContext, id: number) {
  const incident = await prisma.incident.findUnique({ where: { id } });
  if (!incident) throw notFound('Không tìm thấy sự cố');
  assertBranchAccess(auth, incident.branchId);
  return incident;
}

const alreadyResolved = () => conflict('Sự cố đã được xử lý xong');

export async function assignIncident(auth: AuthContext, id: number, assigneeId: number) {
  const { branchId, title } = await findManaged(auth, id);
  const isActive = await prisma.user.count({ where: { ...activeStaffWhere(branchId), id: assigneeId } });
  if (!isActive) throw invalidField('assigneeId', 'Người này không làm việc tại chi nhánh');
  const { count } = await prisma.incident.updateMany({
    where: { id, status: { not: 'RESOLVED' } },
    data: { assigneeId, status: 'PROCESSING' },
  });
  if (count === 0) throw alreadyResolved();
  await notify({
    userIds: [assigneeId].filter((userId) => userId !== auth.userId),
    title: 'Bạn được giao xử lý sự cố',
    body: title,
    link: INCIDENTS_LINK,
  });
}

export async function resolveIncident(auth: AuthContext, id: number, resolution: string) {
  const incident = await prisma.incident.findUnique({ where: { id } });
  if (!incident) throw notFound('Không tìm thấy sự cố');
  if (incident.assigneeId !== auth.userId) await findManagedByManager(auth, id);
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.incident.updateMany({
      where: { id, status: { not: 'RESOLVED' } },
      data: { status: 'RESOLVED', resolution, resolvedAt: new Date() },
    });
    if (count === 0) throw alreadyResolved();
    await recordAudit(tx, auth, {
      action: 'incident.resolve',
      entity: 'incident',
      entityId: id,
      after: { title: incident.title, resolution },
    });
  });
  await notify({
    userIds: [incident.reporterId].filter((userId) => userId !== auth.userId),
    title: 'Sự cố bạn báo đã xử lý xong',
    body: `${incident.title}: ${resolution}`.slice(0, 255),
    link: INCIDENTS_LINK,
  });
}

async function findManagedByManager(auth: AuthContext, id: number) {
  if (!can(auth, PERMISSIONS.INCIDENT_MANAGE)) throw notFound('Không tìm thấy sự cố');
  return findManaged(auth, id);
}
