import { idParamSchema } from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth } from '../../middlewares/authenticate';
import * as favoriteService from './favorite.service';

export const favoriteRouter = Router();

favoriteRouter.use(requireAuth);
favoriteRouter.get(
  '/',
  defineHandler({}, ({ auth }) => favoriteService.listFavoriteIds(auth.userId)),
);
favoriteRouter.put(
  '/:id',
  defineHandler({ params: idParamSchema }, ({ auth, params }) => favoriteService.addFavorite(auth.userId, params.id)),
);
favoriteRouter.delete(
  '/:id',
  defineHandler({ params: idParamSchema }, ({ auth, params }) =>
    favoriteService.removeFavorite(auth.userId, params.id),
  ),
);
