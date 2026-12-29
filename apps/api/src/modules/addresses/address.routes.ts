import { customerAddressSchema, idParamSchema } from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth } from '../../middlewares/authenticate';
import * as addressService from './address.service';

export const addressRouter = Router();

addressRouter.use(requireAuth);
addressRouter.get(
  '/',
  defineHandler({}, ({ auth }) => addressService.listAddresses(auth.userId)),
);
addressRouter.post(
  '/',
  defineHandler({ body: customerAddressSchema, status: 201 }, ({ auth, body }) =>
    addressService.createAddress(auth.userId, body),
  ),
);
addressRouter.put(
  '/:id',
  defineHandler({ params: idParamSchema, body: customerAddressSchema }, ({ auth, params, body }) =>
    addressService.updateAddress(auth.userId, params.id, body),
  ),
);
addressRouter.delete(
  '/:id',
  defineHandler({ params: idParamSchema }, ({ auth, params }) => addressService.deleteAddress(auth.userId, params.id)),
);
