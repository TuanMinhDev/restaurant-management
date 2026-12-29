import { PERMISSIONS } from '@restaurant/shared';
import { Router } from 'express';
import { requireAuth, requirePermission } from '../../middlewares/authenticate';
import * as controller from './order.controller';

export const orderRouter = Router();

orderRouter.use(requireAuth);
orderRouter.get('/', requirePermission(PERMISSIONS.ORDER_VIEW), controller.listOrders);
orderRouter.post('/', controller.checkout);
orderRouter.get('/mine', controller.listMyOrders);
orderRouter.post('/counter', requirePermission(PERMISSIONS.ORDER_CREATE), controller.createCounterOrder);
orderRouter.get('/queue', requirePermission(PERMISSIONS.ORDER_VIEW), controller.getQueue);
orderRouter.get('/:id', controller.getOrder);
orderRouter.put('/:id/status', requirePermission(PERMISSIONS.ORDER_UPDATE), controller.updateOrderStatus);
orderRouter.put('/:id/delivery-partner', requirePermission(PERMISSIONS.ORDER_UPDATE), controller.setDeliveryPartner);
orderRouter.post('/:id/cancel', controller.cancelOrder);
