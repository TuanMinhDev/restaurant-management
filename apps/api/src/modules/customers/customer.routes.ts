import {
  PERMISSIONS,
  customerLookupSchema,
  customerNoteSchema,
  customerQuerySchema,
  idParamSchema,
  personalVoucherSchema,
  pointAdjustmentSchema,
} from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requirePermission } from '../../middlewares/authenticate';
import { lookupCustomer } from './customer.lookup';
import * as customerService from './customer.service';

export const customerRouter = Router();
const params = idParamSchema;
const canView = requirePermission(PERMISSIONS.CUSTOMER_VIEW);
const canManage = requirePermission(PERMISSIONS.CUSTOMER_MANAGE);

customerRouter.get(
  '/lookup',
  requirePermission(PERMISSIONS.ORDER_CREATE),
  defineHandler({ query: customerLookupSchema }, ({ query }) => lookupCustomer(query.phone)),
);
customerRouter.get(
  '/',
  canView,
  defineHandler({ query: customerQuerySchema }, ({ query }) => customerService.listCustomers(query)),
);
customerRouter.get(
  '/:id',
  canView,
  defineHandler({ params }, (context) => customerService.getCustomer(context.auth, context.params.id)),
);
customerRouter.put(
  '/:id/note',
  canManage,
  defineHandler({ params, body: customerNoteSchema }, (context) =>
    customerService.saveCustomerNote(context.params.id, context.body.note),
  ),
);
customerRouter.post(
  '/:id/points',
  canManage,
  defineHandler({ params, body: pointAdjustmentSchema }, (context) =>
    customerService.adjustPoints(context.auth, context.params.id, context.body),
  ),
);
customerRouter.post(
  '/:id/vouchers',
  canManage,
  defineHandler({ params, body: personalVoucherSchema }, (context) =>
    customerService.giveVoucher(context.auth, context.params.id, context.body),
  ),
);
