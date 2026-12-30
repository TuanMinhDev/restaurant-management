import { PERMISSIONS } from '@restaurant/shared';
import { Router } from 'express';
import { requireAuth, requirePermission } from '../../middlewares/authenticate';
import * as controller from './branch.controller';

export const branchRouter = Router();

branchRouter.get('/public', controller.listPublicBranches);
branchRouter.post('/offers', controller.listOffers);
branchRouter.get('/', requireAuth, controller.listBranches);
branchRouter.post('/', requirePermission(PERMISSIONS.BRANCH_MANAGE), controller.createBranch);
branchRouter.put('/:id', requirePermission(PERMISSIONS.BRANCH_MANAGE), controller.updateBranch);
branchRouter.put(
  '/:id/accepting-orders',
  requirePermission(PERMISSIONS.BRANCH_TOGGLE_ORDERS),
  controller.setAcceptingOrders,
);
