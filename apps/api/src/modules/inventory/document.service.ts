import { PERMISSIONS, type documentQuerySchema, type reviewSchema } from '@restaurant/shared';
import type { z } from 'zod';
import type { DbClient } from '../../config/database';
import { conflict } from '../../lib/app-error';
import type { AuthContext } from '../../lib/auth-context';
import { notify } from '../notifications/notification.service';
import { findWarehouseUserIds, getWarehouseFilter } from './warehouse.policy';
import { prisma } from '../../config/database';

export type ReviewInput = z.output<typeof reviewSchema>;

export const documentLink = (tab: string) => `/dashboard/inventory-documents?tab=${tab}`;

export const alreadyReviewed = () => conflict('Phiếu đã được xử lý, hãy tải lại', 'DOCUMENT_CHANGED');

export const getReviewData = (auth: AuthContext, { isApproved, note }: ReviewInput) => ({
  status: isApproved ? ('APPROVED' as const) : ('REJECTED' as const),
  reviewedById: auth.userId,
  reviewNote: note,
  reviewedAt: new Date(),
});

export const getDocumentWhere = async (auth: AuthContext, query: z.output<typeof documentQuerySchema>) => ({
  warehouse: await getWarehouseFilter(auth, query.warehouseId),
  ...(query.isPending && { status: 'PENDING' as const }),
});

interface ApproverNotice {
  warehouseId: number;
  title: string;
  body: string;
  link: string;
}

export async function notifyApprovers(auth: AuthContext, { warehouseId, ...content }: ApproverNotice) {
  const userIds = await findWarehouseUserIds(prisma, warehouseId, PERMISSIONS.INVENTORY_APPROVE);
  await notify({ userIds: userIds.filter((id) => id !== auth.userId), ...content });
}

export async function notifyReviewed(
  auth: AuthContext,
  { createdById, code, link }: { createdById: number; code: string; link: string },
  { isApproved, note }: ReviewInput,
) {
  if (createdById === auth.userId) return;
  await notify({
    userIds: [createdById],
    title: `Phiếu ${code} ${isApproved ? 'đã được duyệt' : 'bị từ chối'}`,
    body: note ?? `${auth.fullName} đã xử lý phiếu`,
    link,
  });
}

export async function assertSupplier(db: DbClient, id: number) {
  const supplier = await db.supplier.findUnique({ where: { id } });
  if (!supplier?.isActive) throw conflict('Nhà cung cấp không tồn tại hoặc đã ngừng hợp tác');
  return supplier;
}
