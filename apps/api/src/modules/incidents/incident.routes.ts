import {
  PERMISSIONS,
  idParamSchema,
  incidentAssignSchema,
  incidentQuerySchema,
  incidentResolveSchema,
  incidentSchema,
} from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth, requirePermission } from '../../middlewares/authenticate';
import * as incidentService from './incident.service';

export const incidentRouter = Router();
const params = idParamSchema;

incidentRouter.use(requireAuth);
incidentRouter.get(
  '/',
  defineHandler({ query: incidentQuerySchema }, ({ auth, query }) => incidentService.listIncidents(auth, query)),
);
incidentRouter.post(
  '/',
  defineHandler({ body: incidentSchema, status: 201 }, ({ auth, body }) => incidentService.reportIncident(auth, body)),
);
incidentRouter.post(
  '/:id/assign',
  requirePermission(PERMISSIONS.INCIDENT_MANAGE),
  defineHandler({ params, body: incidentAssignSchema }, (context) =>
    incidentService.assignIncident(context.auth, context.params.id, context.body.assigneeId),
  ),
);
incidentRouter.post(
  '/:id/resolve',
  defineHandler({ params, body: incidentResolveSchema }, (context) =>
    incidentService.resolveIncident(context.auth, context.params.id, context.body.resolution),
  ),
);
