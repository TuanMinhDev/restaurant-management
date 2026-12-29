import {
  PERMISSIONS,
  idParamSchema,
  kpiAppealReviewSchema,
  kpiAppealSchema,
  kpiPeriodSchema,
  kpiReplySchema,
  kpiReviewSchema,
  kpiTemplateSchema,
} from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth, requirePermission } from '../../middlewares/authenticate';
import * as myKpiService from './my-kpi.service';
import * as reviewService from './review.service';
import * as templateService from './template.service';

export const kpiRouter = Router();
const canReview = requirePermission(PERMISSIONS.KPI_REVIEW);
const params = idParamSchema;

kpiRouter.use(requireAuth);
kpiRouter.get(
  '/templates',
  requirePermission(PERMISSIONS.KPI_REVIEW, PERMISSIONS.KPI_TEMPLATE),
  defineHandler({}, () => templateService.listKpiTemplates()),
);
kpiRouter.put(
  '/templates/:id',
  requirePermission(PERMISSIONS.KPI_TEMPLATE),
  defineHandler({ params, body: kpiTemplateSchema }, (context) =>
    templateService.saveKpiTemplate(context.auth, context.params.id, context.body),
  ),
);
kpiRouter.get(
  '/mine',
  defineHandler({}, ({ auth }) => myKpiService.listMyReviews(auth)),
);
kpiRouter.post(
  '/mine/:id/acknowledge',
  defineHandler({ params, body: kpiReplySchema }, (context) =>
    myKpiService.acknowledgeReview(context.auth, context.params.id, context.body.reply),
  ),
);
kpiRouter.post(
  '/mine/:id/appeal',
  defineHandler({ params, body: kpiAppealSchema }, (context) =>
    myKpiService.appealReview(context.auth, context.params.id, context.body.reason),
  ),
);
kpiRouter.get(
  '/reviews',
  canReview,
  defineHandler({ query: kpiPeriodSchema }, ({ auth, query }) => reviewService.listReviews(auth, query)),
);
kpiRouter.post(
  '/reviews/generate',
  canReview,
  defineHandler({ body: kpiPeriodSchema }, ({ auth, body }) => reviewService.generateReviews(auth, body)),
);
kpiRouter.post(
  '/reviews/publish',
  canReview,
  defineHandler({ body: kpiPeriodSchema }, ({ auth, body }) => reviewService.publishReviews(auth, body)),
);
kpiRouter.post(
  '/reviews/lock',
  canReview,
  defineHandler({ body: kpiPeriodSchema }, ({ auth, body }) => reviewService.lockReviews(auth, body)),
);
kpiRouter.get(
  '/reviews/:id',
  canReview,
  defineHandler({ params }, (context) => reviewService.getReview(context.auth, context.params.id)),
);
kpiRouter.put(
  '/reviews/:id',
  canReview,
  defineHandler({ params, body: kpiReviewSchema }, (context) =>
    reviewService.updateReview(context.auth, context.params.id, context.body),
  ),
);
kpiRouter.post(
  '/reviews/:id/publish',
  canReview,
  defineHandler({ params }, (context) => reviewService.publishReview(context.auth, context.params.id)),
);
kpiRouter.post(
  '/reviews/:id/appeal',
  canReview,
  defineHandler({ params, body: kpiAppealReviewSchema }, (context) =>
    reviewService.respondAppeal(context.auth, context.params.id, context.body),
  ),
);
