import {
  checkoutSchema,
  counterOrderSchema,
  deliveryPartnerSchema,
  idParamSchema,
  orderQuerySchema,
  orderQueueSchema,
  reasonBodySchema,
  updateOrderStatusSchema,
} from '@restaurant/shared';
import { defineHandler } from '../../lib/define-handler';
import * as createOrderService from './create-order.service';
import * as orderService from './order.service';
import { getOrderQueue } from './queue.service';

export const checkout = defineHandler({ body: checkoutSchema, status: 201 }, ({ auth, body }) =>
  createOrderService.checkout(auth, body),
);

export const createCounterOrder = defineHandler({ body: counterOrderSchema, status: 201 }, ({ auth, body }) =>
  createOrderService.createCounterOrder(auth, body),
);

export const listOrders = defineHandler({ query: orderQuerySchema }, ({ auth, query }) =>
  orderService.listOrders(auth, query),
);

export const listMyOrders = defineHandler({ query: orderQuerySchema }, ({ auth, query }) =>
  orderService.listMyOrders(auth, query),
);

export const getQueue = defineHandler({ query: orderQueueSchema }, ({ auth, query }) =>
  getOrderQueue(auth, query.branchId),
);

export const getOrder = defineHandler({ params: idParamSchema }, ({ auth, params }) =>
  orderService.getOrder(auth, params.id),
);

export const updateOrderStatus = defineHandler(
  { params: idParamSchema, body: updateOrderStatusSchema },
  ({ auth, params, body }) => orderService.updateOrderStatus(auth, params.id, body.status),
);

export const setDeliveryPartner = defineHandler(
  { params: idParamSchema, body: deliveryPartnerSchema },
  ({ auth, params, body }) => orderService.setDeliveryPartner(auth, params.id, body.partner),
);

export const cancelOrder = defineHandler({ params: idParamSchema, body: reasonBodySchema }, ({ auth, params, body }) =>
  orderService.cancelOrder(auth, params.id, body.reason),
);
