import { idParamSchema, shiftRegistrationSchema, unavailabilitySchema, weekQuerySchema } from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth } from '../../middlewares/authenticate';
import * as myWorkService from './my-work.service';

export const myWorkRouter = Router();

myWorkRouter.use(requireAuth);
myWorkRouter.get(
  '/week',
  defineHandler({ query: weekQuerySchema }, ({ auth, query }) => myWorkService.getMyWeek(auth, query.weekStart)),
);
myWorkRouter.post(
  '/acknowledge',
  defineHandler({ body: weekQuerySchema }, ({ auth, body }) => myWorkService.acknowledgeWeek(auth, body.weekStart)),
);
myWorkRouter.post(
  '/registrations',
  defineHandler({ body: shiftRegistrationSchema }, ({ auth, body }) => myWorkService.registerShift(auth, body)),
);
myWorkRouter.delete(
  '/registrations/:id',
  defineHandler({ params: idParamSchema }, ({ auth, params }) => myWorkService.cancelRegistration(auth, params.id)),
);
myWorkRouter.put(
  '/unavailability',
  defineHandler({ body: unavailabilitySchema }, ({ auth, body }) => myWorkService.setUnavailability(auth, body)),
);
