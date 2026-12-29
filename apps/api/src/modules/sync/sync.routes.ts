import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { getSyncState } from './sync.service';

export const syncRouter = Router();

syncRouter.get(
  '/',
  defineHandler({}, ({ req }) => getSyncState(req.auth)),
);
