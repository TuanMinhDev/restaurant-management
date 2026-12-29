import type { AttendanceSettings, attendancePolicySchema, networkSchema } from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import { invalidField, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';
import { isUniqueViolation } from '../../lib/prisma-error';
import { recordAudit } from '../audit/audit.service';
import { findNetworks, findPolicy } from './attendance.repository';

export async function getSettings(auth: AuthContext, branchId: number): Promise<AttendanceSettings> {
  assertBranchAccess(auth, branchId);
  const [networks, { earlyCheckInMinutes, lateGraceMinutes }] = await Promise.all([
    findNetworks(prisma, branchId),
    findPolicy(prisma, branchId),
  ]);
  return { currentIp: auth.ipAddress, networks, earlyCheckInMinutes, lateGraceMinutes };
}

export async function updatePolicy(
  auth: AuthContext,
  branchId: number,
  input: z.output<typeof attendancePolicySchema>,
) {
  assertBranchAccess(auth, branchId);
  const { earlyCheckInMinutes, lateGraceMinutes } = await findPolicy(prisma, branchId);
  await prisma.attendancePolicy.upsert({ where: { branchId }, create: { ...input, branchId }, update: input });
  await recordAudit(prisma, auth, {
    action: 'attendance.policy',
    entity: 'branch',
    entityId: branchId,
    before: { earlyCheckInMinutes, lateGraceMinutes },
    after: input,
  });
}

export async function addNetwork(auth: AuthContext, branchId: number, input: z.output<typeof networkSchema>) {
  assertBranchAccess(auth, branchId);
  try {
    await prisma.branchNetwork.create({ data: { ...input, branchId } });
  } catch (error) {
    if (isUniqueViolation(error)) throw invalidField('address', 'Mạng này đã được thêm');
    throw error;
  }
  await recordAudit(prisma, auth, {
    action: 'attendance.network_add',
    entity: 'branch',
    entityId: branchId,
    after: input,
  });
}

export async function removeNetwork(auth: AuthContext, id: number) {
  const network = await prisma.branchNetwork.findUnique({ where: { id } });
  if (!network) throw notFound('Không tìm thấy mạng');
  assertBranchAccess(auth, network.branchId);
  await prisma.branchNetwork.delete({ where: { id } });
  await recordAudit(prisma, auth, {
    action: 'attendance.network_remove',
    entity: 'branch',
    entityId: network.branchId,
    before: { address: network.address, label: network.label },
  });
}
