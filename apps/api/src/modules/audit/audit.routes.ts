import { PERMISSIONS, auditQuerySchema } from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requirePermission } from '../../middlewares/authenticate';
import { listAuditLogs } from './audit.service';

export const auditRouter = Router();

auditRouter.get(
  '/',
  requirePermission(PERMISSIONS.AUDIT_VIEW),
  defineHandler({ query: auditQuerySchema }, ({ auth, query }) => listAuditLogs(auth, query)),
);
