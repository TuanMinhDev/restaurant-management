import {
  availabilitySchema,
  branchPriceSchema,
  categorySchema,
  idParamSchema,
  idSchema,
  optionAvailabilitySchema,
  productQuerySchema,
  productSchema,
} from '@restaurant/shared';
import { z } from 'zod';
import { defineHandler } from '../../lib/define-handler';
import * as branchMenuService from './branch-menu.service';
import * as categoryService from './category.service';
import * as optionService from './option.service';
import * as productService from './product.service';

const branchParamSchema = z.object({ branchId: idSchema });
const branchProductParamSchema = branchParamSchema.extend({ productId: idSchema });

export const getMenu = defineHandler({ params: branchParamSchema }, ({ params }) =>
  branchMenuService.getMenu(params.branchId),
);

export const listBranchProducts = defineHandler({ params: branchParamSchema }, ({ auth, params }) =>
  branchMenuService.listBranchProducts(auth, params.branchId),
);

export const setBranchPrice = defineHandler(
  { params: branchProductParamSchema, body: branchPriceSchema },
  ({ auth, params, body }) => branchMenuService.setBranchPrice(auth, params.branchId, params.productId, body.price),
);

export const setAvailability = defineHandler(
  { params: branchProductParamSchema, body: availabilitySchema },
  ({ auth, params, body }) =>
    branchMenuService.setAvailability(auth, params.branchId, params.productId, body.isAvailable),
);

export const listBranchOptions = defineHandler({ params: branchParamSchema }, ({ auth, params }) =>
  optionService.listBranchOptions(auth, params.branchId),
);

export const setOptionAvailability = defineHandler(
  { params: branchParamSchema, body: optionAvailabilitySchema },
  ({ auth, params, body }) => optionService.setOptionAvailability(auth, params.branchId, body),
);

export const listCategories = defineHandler({}, () => categoryService.listCategories());

export const createCategory = defineHandler({ body: categorySchema, status: 201 }, ({ auth, body }) =>
  categoryService.createCategory(auth, body),
);

export const updateCategory = defineHandler({ params: idParamSchema, body: categorySchema }, ({ auth, params, body }) =>
  categoryService.updateCategory(auth, params.id, body),
);

export const deleteCategory = defineHandler({ params: idParamSchema }, ({ auth, params }) =>
  categoryService.deleteCategory(auth, params.id),
);

export const listProducts = defineHandler({ query: productQuerySchema }, ({ query }) =>
  productService.listProducts(query),
);

export const createProduct = defineHandler({ body: productSchema, status: 201 }, ({ auth, body }) =>
  productService.createProduct(auth, body),
);

export const updateProduct = defineHandler({ params: idParamSchema, body: productSchema }, ({ auth, params, body }) =>
  productService.updateProduct(auth, params.id, body),
);

export const deleteProduct = defineHandler({ params: idParamSchema }, ({ auth, params }) =>
  productService.deleteProduct(auth, params.id),
);

export const listPriceChanges = defineHandler({ params: idParamSchema }, ({ auth, params }) =>
  productService.listPriceChanges(auth, params.id),
);
