import { PERMISSIONS, confirmPaymentSchema, idParamSchema, reasonBodySchema } from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requirePermission } from '../../middlewares/authenticate';
import { confirmPayment, refundPayment } from './payment.service';

export const paymentRouter = Router();

paymentRouter.post(
  '/orders/:id/confirm',
  requirePermission(PERMISSIONS.PAYMENT_CONFIRM),
  defineHandler({ params: idParamSchema, body: confirmPaymentSchema }, ({ auth, params, body }) =>
    confirmPayment(auth, params.id, body),
  ),
);
paymentRouter.post(
  '/orders/:id/refund',
  requirePermission(PERMISSIONS.PAYMENT_REFUND),
  defineHandler({ params: idParamSchema, body: reasonBodySchema }, ({ auth, params, body }) =>
    refundPayment(auth, params.id, body.reason),
  ),
);
