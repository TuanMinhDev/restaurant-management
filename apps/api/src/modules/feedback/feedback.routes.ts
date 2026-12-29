import {
  PERMISSIONS,
  branchQuerySchema,
  complaintAssignSchema,
  complaintQuerySchema,
  complaintResolveSchema,
  customerComplaintSchema,
  idParamSchema,
  orderReviewSchema,
  reviewQuerySchema,
  reviewReplySchema,
  reviewVisibilitySchema,
  staffComplaintSchema,
} from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth, requirePermission } from '../../middlewares/authenticate';
import * as complaintService from './complaint.service';
import * as reviewService from './review.service';

export const feedbackRouter = Router();
const params = idParamSchema;
const canManage = requirePermission(PERMISSIONS.FEEDBACK_MANAGE);

feedbackRouter.use(requireAuth);
feedbackRouter.post(
  '/reviews',
  defineHandler({ body: orderReviewSchema }, ({ auth, body }) => reviewService.createReview(auth, body)),
);
feedbackRouter.get(
  '/reviews/orders/:id',
  defineHandler({ params }, (context) => reviewService.getMyReview(context.auth, context.params.id)),
);
feedbackRouter.get(
  '/complaints/mine',
  defineHandler({}, ({ auth }) => complaintService.listMyComplaints(auth)),
);
feedbackRouter.post(
  '/complaints/mine',
  defineHandler({ body: customerComplaintSchema, status: 201 }, ({ auth, body }) =>
    complaintService.submitComplaint(auth, body),
  ),
);
feedbackRouter.post(
  '/complaints',
  requirePermission(PERMISSIONS.FEEDBACK_MANAGE, PERMISSIONS.ORDER_CREATE),
  defineHandler({ body: staffComplaintSchema, status: 201 }, ({ auth, body }) =>
    complaintService.recordComplaint(auth, body),
  ),
);

feedbackRouter.use(canManage);
feedbackRouter.get(
  '/reviews',
  defineHandler({ query: reviewQuerySchema }, ({ auth, query }) => reviewService.listReviews(auth, query)),
);
feedbackRouter.get(
  '/reviews/summary',
  defineHandler({ query: branchQuerySchema.partial() }, ({ auth, query }) =>
    reviewService.getReviewSummary(auth, query.branchId),
  ),
);
feedbackRouter.post(
  '/reviews/:id/reply',
  defineHandler({ params, body: reviewReplySchema }, (context) =>
    reviewService.replyToReview(context.auth, context.params.id, context.body.reply),
  ),
);
feedbackRouter.post(
  '/reviews/:id/visibility',
  defineHandler({ params, body: reviewVisibilitySchema }, (context) =>
    reviewService.setReviewVisibility(context.auth, context.params.id, context.body.isHidden),
  ),
);
feedbackRouter.get(
  '/complaints',
  defineHandler({ query: complaintQuerySchema }, ({ auth, query }) => complaintService.listComplaints(auth, query)),
);
feedbackRouter.post(
  '/complaints/:id/assign',
  defineHandler({ params, body: complaintAssignSchema }, (context) =>
    complaintService.assignComplaint(context.auth, context.params.id, context.body.assigneeId),
  ),
);
feedbackRouter.post(
  '/complaints/:id/resolve',
  defineHandler({ params, body: complaintResolveSchema }, (context) =>
    complaintService.resolveComplaint(context.auth, context.params.id, context.body),
  ),
);
