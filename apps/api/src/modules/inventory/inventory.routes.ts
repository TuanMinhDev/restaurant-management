import {
  PERMISSIONS,
  documentQuerySchema,
  idParamSchema,
  idSchema,
  inventoryCategorySchema,
  inventoryItemQuerySchema,
  inventoryItemSchema,
  reasonBodySchema,
  reviewSchema,
  stockIssueSchema,
  stockLevelSchema,
  stockQuerySchema,
  stockReceiptSchema,
  stockReportQuerySchema,
  stockTransactionQuerySchema,
  stockTransferSchema,
  stocktakeCountSchema,
  stocktakeQuerySchema,
  stocktakeSchema,
  transferLinesSchema,
  transferQuerySchema,
  warehouseQuerySchema,
  warehouseSchema,
} from '@restaurant/shared';
import { Router } from 'express';
import { z } from 'zod';
import { defineHandler } from '../../lib/define-handler';
import { requirePermission } from '../../middlewares/authenticate';
import * as issueService from './issue.service';
import * as itemService from './item.service';
import * as receiptService from './receipt.service';
import * as stockReportService from './stock-report.service';
import * as stockService from './stock.service';
import * as stocktakeService from './stocktake.service';
import * as transferService from './transfer.service';
import * as warehouseService from './warehouse.service';

export const inventoryRouter = Router();
const canManage = requirePermission(PERMISSIONS.INVENTORY_MANAGE);
const canApprove = requirePermission(PERMISSIONS.INVENTORY_APPROVE);
const canEditCatalog = requirePermission(PERMISSIONS.INVENTORY_CATALOG);
const stockParamsSchema = z.object({ warehouseId: idSchema, itemId: idSchema });
const params = idParamSchema;

inventoryRouter.use(
  requirePermission(PERMISSIONS.INVENTORY_VIEW, PERMISSIONS.INVENTORY_CATALOG, PERMISSIONS.PURCHASE_MANAGE),
);

inventoryRouter.get(
  '/categories',
  defineHandler({}, () => itemService.listInventoryCategories()),
);
inventoryRouter.post(
  '/categories',
  canEditCatalog,
  defineHandler({ body: inventoryCategorySchema, status: 201 }, ({ auth, body }) =>
    itemService.saveInventoryCategory(auth, body),
  ),
);
inventoryRouter.put(
  '/categories/:id',
  canEditCatalog,
  defineHandler({ params, body: inventoryCategorySchema }, (context) =>
    itemService.saveInventoryCategory(context.auth, context.body, context.params.id),
  ),
);
inventoryRouter.get(
  '/items',
  defineHandler({ query: inventoryItemQuerySchema }, ({ query }) => itemService.listInventoryItems(query)),
);
inventoryRouter.get(
  '/items/options',
  defineHandler({}, () => itemService.listItemOptions()),
);
inventoryRouter.post(
  '/items',
  canEditCatalog,
  defineHandler({ body: inventoryItemSchema, status: 201 }, ({ auth, body }) =>
    itemService.saveInventoryItem(auth, body),
  ),
);
inventoryRouter.put(
  '/items/:id',
  canEditCatalog,
  defineHandler({ params, body: inventoryItemSchema }, (context) =>
    itemService.saveInventoryItem(context.auth, context.body, context.params.id),
  ),
);

inventoryRouter.get(
  '/warehouses',
  defineHandler({ query: z.object({ isAll: z.stringbool().default(false) }) }, ({ auth, query }) =>
    warehouseService.listWarehouses(auth, query.isAll),
  ),
);
inventoryRouter.get(
  '/warehouses/:id/people',
  canManage,
  defineHandler({ params }, (context) => warehouseService.listWarehousePeople(context.auth, context.params.id)),
);
inventoryRouter.post(
  '/warehouses',
  canEditCatalog,
  defineHandler({ body: warehouseSchema, status: 201 }, ({ auth, body }) => warehouseService.saveWarehouse(auth, body)),
);
inventoryRouter.put(
  '/warehouses/:id',
  canEditCatalog,
  defineHandler({ params, body: warehouseSchema }, (context) =>
    warehouseService.saveWarehouse(context.auth, context.body, context.params.id),
  ),
);

inventoryRouter.get(
  '/stock',
  defineHandler({ query: stockQuerySchema }, ({ auth, query }) => stockService.listStock(auth, query)),
);
inventoryRouter.get(
  '/stock/summary',
  defineHandler({ query: warehouseQuerySchema }, ({ auth, query }) =>
    stockService.getStockSummary(auth, query.warehouseId),
  ),
);
inventoryRouter.get(
  '/stock/transactions',
  defineHandler({ query: stockTransactionQuerySchema }, ({ auth, query }) =>
    stockService.listStockTransactions(auth, query),
  ),
);
inventoryRouter.get(
  '/stock/report',
  defineHandler({ query: stockReportQuerySchema }, ({ auth, query }) => stockReportService.getStockReport(auth, query)),
);
inventoryRouter.get(
  '/stock/:warehouseId/:itemId/lots',
  defineHandler({ params: stockParamsSchema }, (context) =>
    stockService.listLots(context.auth, context.params.warehouseId, context.params.itemId),
  ),
);
inventoryRouter.put(
  '/stock/:warehouseId/:itemId',
  canManage,
  defineHandler({ params: stockParamsSchema, body: stockLevelSchema }, (context) =>
    stockService.updateStockLevel(context.auth, context.params.warehouseId, context.params.itemId, context.body),
  ),
);

inventoryRouter.get(
  '/receipts',
  defineHandler({ query: documentQuerySchema }, ({ auth, query }) => receiptService.listReceipts(auth, query)),
);
inventoryRouter.post(
  '/receipts',
  canManage,
  defineHandler({ body: stockReceiptSchema, status: 201 }, ({ auth, body }) =>
    receiptService.createReceipt(auth, body),
  ),
);
inventoryRouter.post(
  '/receipts/:id/review',
  canApprove,
  defineHandler({ params, body: reviewSchema }, (context) =>
    receiptService.reviewReceipt(context.auth, context.params.id, context.body),
  ),
);
inventoryRouter.get(
  '/issues',
  defineHandler({ query: documentQuerySchema }, ({ auth, query }) => issueService.listIssues(auth, query)),
);
inventoryRouter.post(
  '/issues',
  canManage,
  defineHandler({ body: stockIssueSchema, status: 201 }, ({ auth, body }) => issueService.createIssue(auth, body)),
);
inventoryRouter.post(
  '/issues/:id/review',
  canApprove,
  defineHandler({ params, body: reviewSchema }, (context) =>
    issueService.reviewIssue(context.auth, context.params.id, context.body),
  ),
);

inventoryRouter.get(
  '/transfers',
  defineHandler({ query: transferQuerySchema }, ({ auth, query }) => transferService.listTransfers(auth, query)),
);
inventoryRouter.post(
  '/transfers',
  canManage,
  defineHandler({ body: stockTransferSchema, status: 201 }, ({ auth, body }) =>
    transferService.createTransfer(auth, body),
  ),
);
inventoryRouter.post(
  '/transfers/:id/ship',
  canApprove,
  defineHandler({ params, body: transferLinesSchema }, (context) =>
    transferService.shipTransfer(context.auth, context.params.id, context.body),
  ),
);
inventoryRouter.post(
  '/transfers/:id/receive',
  canManage,
  defineHandler({ params, body: transferLinesSchema }, (context) =>
    transferService.receiveTransfer(context.auth, context.params.id, context.body),
  ),
);
inventoryRouter.post(
  '/transfers/:id/close',
  canManage,
  defineHandler({ params, body: reasonBodySchema }, (context) =>
    transferService.closeTransfer(context.auth, context.params.id, context.body.reason),
  ),
);

inventoryRouter.get(
  '/stocktakes',
  defineHandler({ query: stocktakeQuerySchema }, ({ auth, query }) => stocktakeService.listStocktakes(auth, query)),
);
inventoryRouter.get(
  '/stocktakes/:id',
  defineHandler({ params }, (context) => stocktakeService.getStocktake(context.auth, context.params.id)),
);
inventoryRouter.post(
  '/stocktakes',
  canManage,
  defineHandler({ body: stocktakeSchema, status: 201 }, ({ auth, body }) =>
    stocktakeService.createStocktake(auth, body),
  ),
);
inventoryRouter.put(
  '/stocktakes/:id/counts',
  canManage,
  defineHandler({ params, body: stocktakeCountSchema }, (context) =>
    stocktakeService.saveCounts(context.auth, context.params.id, context.body),
  ),
);
inventoryRouter.post(
  '/stocktakes/:id/submit',
  canManage,
  defineHandler({ params }, (context) => stocktakeService.submitStocktake(context.auth, context.params.id)),
);
inventoryRouter.post(
  '/stocktakes/:id/review',
  canApprove,
  defineHandler({ params, body: reviewSchema }, (context) =>
    stocktakeService.reviewStocktake(context.auth, context.params.id, context.body),
  ),
);
inventoryRouter.post(
  '/stocktakes/:id/cancel',
  canApprove,
  defineHandler({ params, body: reasonBodySchema }, (context) =>
    stocktakeService.cancelStocktake(context.auth, context.params.id, context.body.reason),
  ),
);
