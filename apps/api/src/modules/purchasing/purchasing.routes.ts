import {
  PERMISSIONS,
  documentQuerySchema,
  idParamSchema,
  idSchema,
  invoiceQuerySchema,
  purchaseOrderActionSchema,
  purchaseOrderQuerySchema,
  purchaseOrderSchema,
  purchaseRequestSchema,
  reviewSchema,
  supplierItemSchema,
  supplierPaymentSchema,
  supplierSchema,
  warehouseQuerySchema,
} from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requirePermission } from '../../middlewares/authenticate';
import * as orderService from './order.service';
import * as payableService from './payable.service';
import * as requestService from './request.service';
import { listSuggestions } from './suggestion.service';
import * as supplierService from './supplier.service';

export const purchasingRouter = Router();
const canView = requirePermission(PERMISSIONS.PURCHASE_MANAGE, PERMISSIONS.PURCHASE_APPROVE);
const canManage = requirePermission(PERMISSIONS.PURCHASE_MANAGE);
const canPay = requirePermission(PERMISSIONS.PAYABLE_MANAGE);
const params = idParamSchema;

purchasingRouter.get(
  '/suppliers',
  requirePermission(PERMISSIONS.PURCHASE_MANAGE, PERMISSIONS.INVENTORY_VIEW, PERMISSIONS.PAYABLE_MANAGE),
  defineHandler({}, () => supplierService.listSuppliers()),
);
purchasingRouter.get(
  '/suppliers/:id',
  canView,
  defineHandler({ params }, (context) => supplierService.getSupplier(context.params.id)),
);
purchasingRouter.post(
  '/suppliers',
  canManage,
  defineHandler({ body: supplierSchema, status: 201 }, ({ auth, body }) => supplierService.saveSupplier(auth, body)),
);
purchasingRouter.put(
  '/suppliers/:id',
  canManage,
  defineHandler({ params, body: supplierSchema }, (context) =>
    supplierService.saveSupplier(context.auth, context.body, context.params.id),
  ),
);
purchasingRouter.put(
  '/suppliers/:id/prices',
  canManage,
  defineHandler({ params, body: supplierItemSchema }, (context) =>
    supplierService.saveSupplierPrice(context.auth, context.params.id, context.body),
  ),
);
purchasingRouter.delete(
  '/suppliers/:id/prices/:itemId',
  canManage,
  defineHandler({ params: params.extend({ itemId: idSchema }) }, (context) =>
    supplierService.removeSupplierPrice(context.params.id, context.params.itemId),
  ),
);
purchasingRouter.get(
  '/items/:id/prices',
  canView,
  defineHandler({ params }, (context) => supplierService.getItemPrices(context.params.id)),
);
purchasingRouter.get(
  '/suggestions',
  canView,
  defineHandler({ query: warehouseQuerySchema }, ({ auth, query }) => listSuggestions(auth, query.warehouseId)),
);

purchasingRouter.get(
  '/requests',
  canView,
  defineHandler({ query: documentQuerySchema }, ({ auth, query }) => requestService.listPurchaseRequests(auth, query)),
);
purchasingRouter.post(
  '/requests',
  canManage,
  defineHandler({ body: purchaseRequestSchema, status: 201 }, ({ auth, body }) =>
    requestService.createPurchaseRequest(auth, body),
  ),
);
purchasingRouter.post(
  '/requests/:id/review',
  requirePermission(PERMISSIONS.PURCHASE_APPROVE),
  defineHandler({ params, body: reviewSchema }, (context) =>
    requestService.reviewPurchaseRequest(context.auth, context.params.id, context.body),
  ),
);

purchasingRouter.get(
  '/orders',
  requirePermission(PERMISSIONS.PURCHASE_MANAGE, PERMISSIONS.INVENTORY_MANAGE),
  defineHandler({ query: purchaseOrderQuerySchema }, ({ auth, query }) => orderService.listPurchaseOrders(auth, query)),
);
purchasingRouter.post(
  '/orders',
  canManage,
  defineHandler({ body: purchaseOrderSchema, status: 201 }, ({ auth, body }) =>
    orderService.createPurchaseOrder(auth, body),
  ),
);
purchasingRouter.post(
  '/orders/:id/action',
  canManage,
  defineHandler({ params, body: purchaseOrderActionSchema }, (context) =>
    orderService.runPurchaseOrderAction(context.auth, context.params.id, context.body),
  ),
);

purchasingRouter.get(
  '/invoices',
  canPay,
  defineHandler({ query: invoiceQuerySchema }, ({ auth, query }) => payableService.listInvoices(auth, query)),
);
purchasingRouter.get(
  '/invoices/summary',
  canPay,
  defineHandler({}, ({ auth }) => payableService.getPayableSummary(auth)),
);
purchasingRouter.post(
  '/invoices/:id/payments',
  canPay,
  defineHandler({ params, body: supplierPaymentSchema }, (context) =>
    payableService.payInvoice(context.auth, context.params.id, context.body),
  ),
);
