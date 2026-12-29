import {
  PERMISSIONS,
  assetQuerySchema,
  assetSchema,
  branchQuerySchema,
  idParamSchema,
  maintenanceSchema,
} from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth, requirePermission } from '../../middlewares/authenticate';
import * as assetService from './asset.service';

export const assetRouter = Router();
const params = idParamSchema;

assetRouter.use(requireAuth);
assetRouter.get(
  '/options',
  defineHandler({ query: branchQuerySchema }, ({ auth, query }) => assetService.listAssetOptions(auth, query.branchId)),
);

assetRouter.use(requirePermission(PERMISSIONS.ASSET_MANAGE));
assetRouter.get(
  '/',
  defineHandler({ query: assetQuerySchema }, ({ auth, query }) => assetService.listAssets(auth, query)),
);
assetRouter.post(
  '/',
  defineHandler({ body: assetSchema }, ({ auth, body }) => assetService.saveAsset(auth, body)),
);
assetRouter.get(
  '/:id',
  defineHandler({ params }, (context) => assetService.getAsset(context.auth, context.params.id)),
);
assetRouter.put(
  '/:id',
  defineHandler({ params, body: assetSchema }, (context) =>
    assetService.saveAsset(context.auth, context.body, context.params.id),
  ),
);
assetRouter.post(
  '/:id/maintenances',
  defineHandler({ params, body: maintenanceSchema }, (context) =>
    assetService.recordMaintenance(context.auth, context.params.id, context.body),
  ),
);
