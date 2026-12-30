import { acceptingOrdersSchema, branchOfferSchema, branchSchema, idParamSchema } from '@restaurant/shared';
import { defineHandler } from '../../lib/define-handler';
import { listBranchOffers } from '../orders/branch-offer.service';
import * as branchService from './branch.service';

export const listPublicBranches = defineHandler({}, () => branchService.listPublicBranches());

export const listOffers = defineHandler({ body: branchOfferSchema }, ({ body }) => listBranchOffers(body.items));

export const listBranches = defineHandler({}, ({ auth }) => branchService.listBranches(auth));

export const createBranch = defineHandler({ body: branchSchema, status: 201 }, ({ auth, body }) =>
  branchService.createBranch(auth, body),
);

export const updateBranch = defineHandler({ params: idParamSchema, body: branchSchema }, ({ auth, params, body }) =>
  branchService.updateBranch(auth, params.id, body),
);

export const setAcceptingOrders = defineHandler(
  { params: idParamSchema, body: acceptingOrdersSchema },
  ({ auth, params, body }) => branchService.setAcceptingOrders(auth, params.id, body.isAcceptingOrders),
);
