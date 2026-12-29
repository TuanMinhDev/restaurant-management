import { Router } from 'express';
import { normalizeIp } from '../../lib/network';
import { defineHandler } from '../../lib/define-handler';
import { getSyncState } from './sync.service';

export const syncRouter = Router();

syncRouter.get(
  '/ip',
  defineHandler({}, ({ req }) => ({ address: req.ip ? normalizeIp(req.ip) : null })),
);

syncRouter.get(
  '/',
  defineHandler({}, ({ req }) => getSyncState(req.auth)),
);
