import {
  PERMISSIONS,
  idParamSchema,
  promotionPreviewSchema,
  voucherQuerySchema,
  voucherSchema,
} from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth, requirePermission } from '../../middlewares/authenticate';
import { previewBenefits } from './benefit.service';
import { getLoyaltySummary } from './loyalty.service';
import * as voucherService from './voucher.service';

export const promotionRouter = Router();
const canManage = requirePermission(PERMISSIONS.PROMOTION_MANAGE);

promotionRouter.use(requireAuth);
promotionRouter.get(
  '/loyalty/mine',
  defineHandler({}, ({ auth }) => getLoyaltySummary(auth.userId)),
);
promotionRouter.get(
  '/vouchers/mine',
  defineHandler({}, ({ auth }) => voucherService.listMyVouchers(auth)),
);
promotionRouter.post(
  '/preview',
  defineHandler({ body: promotionPreviewSchema }, ({ auth, body }) => previewBenefits(auth, body)),
);
promotionRouter.get(
  '/vouchers',
  canManage,
  defineHandler({ query: voucherQuerySchema }, ({ query }) => voucherService.listVouchers(query)),
);
promotionRouter.post(
  '/vouchers',
  canManage,
  defineHandler({ body: voucherSchema, status: 201 }, ({ auth, body }) => voucherService.createVoucher(auth, body)),
);
promotionRouter.put(
  '/vouchers/:id',
  canManage,
  defineHandler({ params: idParamSchema, body: voucherSchema }, ({ auth, params, body }) =>
    voucherService.updateVoucher(auth, params.id, body),
  ),
);
