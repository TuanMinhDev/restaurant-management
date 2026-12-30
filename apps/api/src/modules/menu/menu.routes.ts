import { PERMISSIONS } from '@restaurant/shared';
import { Router } from 'express';
import { requirePermission } from '../../middlewares/authenticate';
import * as controller from './menu.controller';

export const menuRouter = Router();
const canView = requirePermission(PERMISSIONS.MENU_VIEW);
const canManage = requirePermission(PERMISSIONS.MENU_MANAGE);

menuRouter.get('/categories', canView, controller.listCategories);
menuRouter.post('/categories', canManage, controller.createCategory);
menuRouter.put('/categories/:id', canManage, controller.updateCategory);
menuRouter.delete('/categories/:id', canManage, controller.deleteCategory);

menuRouter.get('/products', canView, controller.listProducts);
menuRouter.post('/products', canManage, controller.createProduct);
menuRouter.put('/products/:id', canManage, controller.updateProduct);
menuRouter.delete('/products/:id', canManage, controller.deleteProduct);
menuRouter.get('/products/:id/price-history', canView, controller.listPriceChanges);

menuRouter.get('/branches/:branchId', controller.getMenu);
menuRouter.get('/branches/:branchId/products', canView, controller.listBranchProducts);
menuRouter.put(
  '/branches/:branchId/products/:productId/price',
  requirePermission(PERMISSIONS.MENU_BRANCH_PRICE),
  controller.setBranchPrice,
);
menuRouter.put(
  '/branches/:branchId/products/:productId/availability',
  requirePermission(PERMISSIONS.MENU_AVAILABILITY),
  controller.setAvailability,
);
const canToggle = requirePermission(PERMISSIONS.MENU_AVAILABILITY);
menuRouter.get('/branches/:branchId/options', canToggle, controller.listBranchOptions);
menuRouter.put('/branches/:branchId/options/availability', canToggle, controller.setOptionAvailability);
