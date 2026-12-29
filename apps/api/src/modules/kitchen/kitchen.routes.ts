import { PERMISSIONS, idParamSchema, idSchema, kitchenItemStatusSchema, kitchenRemakeSchema } from '@restaurant/shared';
import { Router } from 'express';
import { z } from 'zod';
import { defineHandler } from '../../lib/define-handler';
import { requirePermission } from '../../middlewares/authenticate';
import { listTickets, remakeItem, updateItemStatus, updateTicketStatus } from './kitchen.service';

export const kitchenRouter = Router();
const canUpdate = requirePermission(PERMISSIONS.KITCHEN_UPDATE);

kitchenRouter.get(
  '/tickets',
  requirePermission(PERMISSIONS.KITCHEN_VIEW),
  defineHandler({ query: z.object({ branchId: idSchema }) }, ({ auth, query }) => listTickets(auth, query.branchId)),
);
kitchenRouter.put(
  '/items/:id/status',
  canUpdate,
  defineHandler({ params: idParamSchema, body: kitchenItemStatusSchema }, ({ auth, params, body }) =>
    updateItemStatus(auth, params.id, body.status),
  ),
);
kitchenRouter.put(
  '/orders/:id/status',
  canUpdate,
  defineHandler({ params: idParamSchema, body: kitchenItemStatusSchema }, ({ auth, params, body }) =>
    updateTicketStatus(auth, params.id, body.status),
  ),
);
kitchenRouter.post(
  '/items/:id/remake',
  canUpdate,
  defineHandler({ params: idParamSchema, body: kitchenRemakeSchema }, ({ auth, params, body }) =>
    remakeItem(auth, params.id, body.reason),
  ),
);
