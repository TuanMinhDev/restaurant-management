import {
  PERMISSIONS,
  assignTableSchema,
  branchQuerySchema,
  customerReservationSchema,
  diningAreaSchema,
  diningTableSchema,
  idParamSchema,
  mergeTableSchema,
  moveTableSchema,
  openTableSchema,
  payTableSchema,
  reasonBodySchema,
  reservationQuerySchema,
  staffReservationSchema,
  tableOrderSchema,
} from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth, requirePermission } from '../../middlewares/authenticate';
import { createTableOrder } from '../orders/create-order.service';
import * as sessionService from './dining-session.service';
import * as floorService from './floor.service';
import * as reservationService from './reservation.service';

export const diningRouter = Router();
const params = idParamSchema;
const canServe = requirePermission(PERMISSIONS.ORDER_CREATE);
const canCollect = requirePermission(PERMISSIONS.PAYMENT_CONFIRM);
const canConfigure = requirePermission(PERMISSIONS.DINING_CONFIG);

diningRouter.use(requireAuth);
diningRouter.get(
  '/reservations/mine',
  defineHandler({}, ({ auth }) => reservationService.listMyReservations(auth)),
);
diningRouter.post(
  '/reservations/mine',
  defineHandler({ body: customerReservationSchema, status: 201 }, ({ auth, body }) =>
    reservationService.requestReservation(auth, body),
  ),
);
diningRouter.post(
  '/reservations/:id/cancel',
  defineHandler({ params, body: reasonBodySchema }, (context) =>
    reservationService.cancelReservation(context.auth, context.params.id, context.body.reason),
  ),
);
diningRouter.get(
  '/floor',
  requirePermission(PERMISSIONS.ORDER_CREATE, PERMISSIONS.DINING_CONFIG),
  defineHandler({ query: branchQuerySchema }, ({ auth, query }) => floorService.getFloor(auth, query.branchId)),
);
diningRouter.post(
  '/areas',
  canConfigure,
  defineHandler({ body: diningAreaSchema }, ({ auth, body }) => floorService.saveArea(auth, body)),
);
diningRouter.put(
  '/areas/:id',
  canConfigure,
  defineHandler({ params, body: diningAreaSchema }, (context) =>
    floorService.saveArea(context.auth, context.body, context.params.id),
  ),
);
diningRouter.delete(
  '/areas/:id',
  canConfigure,
  defineHandler({ params }, (context) => floorService.deleteArea(context.auth, context.params.id)),
);
diningRouter.post(
  '/tables',
  canConfigure,
  defineHandler({ body: diningTableSchema }, ({ auth, body }) => floorService.saveTable(auth, body)),
);
diningRouter.put(
  '/tables/:id',
  canConfigure,
  defineHandler({ params, body: diningTableSchema }, (context) =>
    floorService.saveTable(context.auth, context.body, context.params.id),
  ),
);

diningRouter.use(canServe);
diningRouter.post(
  '/sessions',
  defineHandler({ body: openTableSchema, status: 201 }, ({ auth, body }) => sessionService.openTable(auth, body)),
);
diningRouter.get(
  '/sessions/:id',
  defineHandler({ params }, (context) => sessionService.getTableSession(context.auth, context.params.id)),
);
diningRouter.post(
  '/sessions/:id/orders',
  defineHandler({ params, body: tableOrderSchema, status: 201 }, (context) =>
    createTableOrder(context.auth, context.params.id, context.body),
  ),
);
diningRouter.post(
  '/sessions/:id/move',
  defineHandler({ params, body: moveTableSchema }, (context) =>
    sessionService.moveTable(context.auth, context.params.id, context.body.tableId),
  ),
);
diningRouter.post(
  '/sessions/:id/merge',
  defineHandler({ params, body: mergeTableSchema }, (context) =>
    sessionService.mergeTables(context.auth, context.params.id, context.body.targetSessionId),
  ),
);
diningRouter.post(
  '/sessions/:id/pay',
  canCollect,
  defineHandler({ params, body: payTableSchema }, (context) =>
    sessionService.payTable(context.auth, context.params.id, context.body),
  ),
);
diningRouter.post(
  '/sessions/:id/close',
  defineHandler({ params }, (context) => sessionService.closeTable(context.auth, context.params.id)),
);
diningRouter.get(
  '/reservations',
  defineHandler({ query: reservationQuerySchema }, ({ auth, query }) =>
    reservationService.listReservations(auth, query),
  ),
);
diningRouter.post(
  '/reservations',
  defineHandler({ body: staffReservationSchema, status: 201 }, ({ auth, body }) =>
    reservationService.createReservation(auth, body),
  ),
);
diningRouter.post(
  '/reservations/:id/confirm',
  defineHandler({ params, body: assignTableSchema }, (context) =>
    reservationService.confirmReservation(context.auth, context.params.id, context.body.tableId),
  ),
);
diningRouter.post(
  '/reservations/:id/seat',
  defineHandler({ params, body: assignTableSchema }, (context) =>
    reservationService.seatReservation(context.auth, context.params.id, context.body.tableId),
  ),
);
diningRouter.post(
  '/reservations/:id/no-show',
  defineHandler({ params }, (context) => reservationService.markNoShow(context.auth, context.params.id)),
);
