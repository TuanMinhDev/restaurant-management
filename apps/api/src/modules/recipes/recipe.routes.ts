import { PERMISSIONS, idParamSchema, productQuerySchema, recipeSchema, warehouseQuerySchema } from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requirePermission } from '../../middlewares/authenticate';
import * as recipeService from './recipe.service';

export const recipeRouter = Router();
const canView = requirePermission(PERMISSIONS.INVENTORY_VIEW, PERMISSIONS.RECIPE_MANAGE);

recipeRouter.get(
  '/',
  canView,
  defineHandler({ query: productQuerySchema }, ({ query }) => recipeService.listRecipes(query)),
);
recipeRouter.get(
  '/:id',
  canView,
  defineHandler({ params: idParamSchema }, ({ params }) => recipeService.getRecipe(params.id)),
);
recipeRouter.get(
  '/:id/supplies',
  requirePermission(PERMISSIONS.INVENTORY_VIEW),
  defineHandler({ params: idParamSchema, query: warehouseQuerySchema }, ({ auth, params, query }) =>
    recipeService.listSupplies(auth, params.id, query.warehouseId),
  ),
);
recipeRouter.put(
  '/:id',
  requirePermission(PERMISSIONS.RECIPE_MANAGE),
  defineHandler({ params: idParamSchema, body: recipeSchema }, ({ auth, params, body }) =>
    recipeService.saveRecipe(auth, params.id, body),
  ),
);
