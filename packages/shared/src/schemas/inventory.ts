import { z } from 'zod';
import {
  INVENTORY_KINDS,
  STOCKTAKE_STATUSES,
  STOCK_ALERTS,
  STOCK_ISSUE_KINDS,
  STOCK_MOVEMENTS,
  TRANSFER_STATUSES,
} from '../constants/inventory';
import {
  dateSchema,
  idSchema,
  moneySchema,
  nameSchema,
  optionalDateSchema,
  optionalIdSchema,
  optionalText,
  paginationSchema,
  reasonSchema,
} from './common';

const MAX_QUANTITY = 99_999_999;
const MAX_LINES = 100;

export const countSchema = z
  .number('Nhập số lượng')
  .min(0, 'Số lượng không được âm')
  .max(MAX_QUANTITY, 'Số lượng quá lớn')
  .refine((value) => Math.abs(value * 1000 - Math.round(value * 1000)) < 1e-4, 'Tối đa 3 số lẻ');
export const quantitySchema = countSchema.refine((value) => value > 0, 'Số lượng phải lớn hơn 0');

export const codeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9-]{2,20}$/, 'Mã gồm 2 đến 20 chữ, số hoặc dấu gạch ngang');
const unitNameSchema = z.string().trim().min(1, 'Nhập đơn vị').max(20, 'Tối đa 20 ký tự');

export const linesOf = <T extends z.ZodType<{ itemId: number }>>(line: T) =>
  z
    .array(line)
    .min(1, 'Thêm ít nhất một mặt hàng')
    .max(MAX_LINES)
    .superRefine((lines, context) => {
      const seen = new Set<number>();
      lines.forEach(({ itemId }, index) => {
        if (seen.has(itemId))
          context.addIssue({ code: 'custom', path: [index, 'itemId'], message: 'Mặt hàng bị trùng' });
        seen.add(itemId);
      });
    });

export const inventoryCategorySchema = z.object({ name: nameSchema.max(80) });

export const inventoryItemSchema = z
  .object({
    code: codeSchema,
    name: nameSchema,
    categoryId: idSchema,
    kind: z.enum(INVENTORY_KINDS),
    unit: unitNameSchema,
    referenceCost: z.number('Nhập giá').min(0).max(100_000_000),
    tracksExpiry: z.boolean(),
    defaultSupplierId: optionalIdSchema,
    isActive: z.boolean(),
    units: z.array(z.object({ name: unitNameSchema, factor: quantitySchema })).max(10),
  })
  .superRefine(({ unit, units }, context) => {
    const names = new Set([unit.toLowerCase()]);
    units.forEach(({ name }, index) => {
      const key = name.toLowerCase();
      if (names.has(key))
        context.addIssue({ code: 'custom', path: ['units', index, 'name'], message: 'Đơn vị bị trùng' });
      names.add(key);
    });
  });

export const inventoryItemQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(100).optional(),
  categoryId: idSchema.optional(),
  kind: z.enum(INVENTORY_KINDS).optional(),
  isActive: z.stringbool().optional(),
});

export const warehouseSchema = z.object({
  code: codeSchema,
  name: nameSchema,
  branchId: optionalIdSchema,
  isSalesDefault: z.boolean(),
  isActive: z.boolean(),
  keeperIds: z.array(idSchema).max(50),
});

export const stockQuerySchema = paginationSchema.extend({
  warehouseId: idSchema,
  search: z.string().trim().max(100).optional(),
  categoryId: idSchema.optional(),
  alert: z.enum(STOCK_ALERTS).optional(),
});

export const stockLevelSchema = z
  .object({ minQuantity: countSchema, maxQuantity: countSchema, location: optionalText(80) })
  .refine(({ minQuantity, maxQuantity }) => maxQuantity === 0 || maxQuantity >= minQuantity, {
    path: ['maxQuantity'],
    message: 'Mức tối đa phải từ mức tối thiểu trở lên',
  });

export const stockTransactionQuerySchema = paginationSchema.extend({
  warehouseId: idSchema,
  itemId: idSchema.optional(),
  movement: z.enum(STOCK_MOVEMENTS).optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
});

export const documentQuerySchema = paginationSchema.extend({
  warehouseId: idSchema.optional(),
  isPending: z.stringbool().optional(),
});

export const stockReceiptSchema = z.object({
  warehouseId: idSchema,
  supplierId: optionalIdSchema,
  purchaseOrderId: optionalIdSchema,
  documentNo: optionalText(60),
  extraCost: moneySchema,
  note: optionalText(255),
  items: z
    .array(
      z
        .object({
          itemId: idSchema,
          unitName: unitNameSchema,
          receivedQuantity: quantitySchema,
          acceptedQuantity: countSchema,
          unitPrice: moneySchema,
          lotCode: optionalText(40),
          expiresOn: optionalDateSchema,
          note: optionalText(255),
        })
        .refine((line) => line.acceptedQuantity <= line.receivedQuantity, {
          path: ['acceptedQuantity'],
          message: 'Không được lớn hơn số lượng nhận',
        })
        .refine((line) => line.acceptedQuantity === line.receivedQuantity || line.note, {
          path: ['note'],
          message: 'Ghi lý do hàng không đạt',
        }),
    )
    .min(1, 'Thêm ít nhất một mặt hàng')
    .max(MAX_LINES),
});

export const stockIssueSchema = z
  .object({
    warehouseId: idSchema,
    kind: z.enum(STOCK_ISSUE_KINDS),
    supplierId: optionalIdSchema,
    recipient: optionalText(120),
    reason: reasonSchema,
    items: linesOf(z.object({ itemId: idSchema, lotId: optionalIdSchema, quantity: quantitySchema })),
  })
  .refine(({ kind, supplierId }) => kind !== 'SUPPLIER_RETURN' || supplierId, {
    path: ['supplierId'],
    message: 'Chọn nhà cung cấp nhận lại hàng',
  });

export const stockTransferSchema = z
  .object({
    fromWarehouseId: idSchema,
    toWarehouseId: idSchema,
    reason: reasonSchema,
    items: linesOf(z.object({ itemId: idSchema, quantity: quantitySchema })),
  })
  .refine(({ fromWarehouseId, toWarehouseId }) => fromWarehouseId !== toWarehouseId, {
    path: ['toWarehouseId'],
    message: 'Chọn hai kho khác nhau',
  });

export const transferLinesSchema = z.object({
  note: optionalText(255),
  items: linesOf(z.object({ itemId: idSchema, quantity: countSchema })),
});

export const transferQuerySchema = paginationSchema.extend({
  warehouseId: idSchema.optional(),
  status: z.enum(TRANSFER_STATUSES).optional(),
});

export const stocktakeSchema = z.object({
  warehouseId: idSchema,
  categoryId: optionalIdSchema,
  assigneeId: idSchema,
  note: optionalText(255),
});

export const stocktakeCountSchema = z.object({
  items: linesOf(z.object({ itemId: idSchema, countedQuantity: countSchema.nullable(), reason: optionalText(255) })),
});

export const stocktakeQuerySchema = paginationSchema.extend({
  warehouseId: idSchema.optional(),
  status: z.enum(STOCKTAKE_STATUSES).optional(),
});

export const recipeSchema = z.object({
  note: optionalText(255),
  items: z
    .array(
      z.object({
        itemId: idSchema,
        optionName: optionalText(80),
        quantity: quantitySchema,
        wastePercent: z.number('Nhập tỷ lệ').min(0).max(90, 'Tối đa 90%'),
      }),
    )
    .min(1, 'Thêm ít nhất một nguyên liệu')
    .max(60)
    .superRefine((items, context) => {
      const seen = new Set<string>();
      items.forEach(({ itemId, optionName }, index) => {
        const key = `${itemId}:${optionName ?? ''}`;
        if (seen.has(key))
          context.addIssue({ code: 'custom', path: [index, 'itemId'], message: 'Nguyên liệu bị trùng' });
        seen.add(key);
      });
    }),
});

export const stockReportQuerySchema = z
  .object({ warehouseId: idSchema, from: dateSchema, to: dateSchema })
  .refine((query) => query.from <= query.to, { path: ['to'], message: 'Khoảng ngày không hợp lệ' });

export type InventoryCategoryInput = z.input<typeof inventoryCategorySchema>;
export type InventoryItemInput = z.input<typeof inventoryItemSchema>;
export type InventoryItemQuery = Omit<z.input<typeof inventoryItemQuerySchema>, 'isActive'> & { isActive?: boolean };
export type WarehouseInput = z.input<typeof warehouseSchema>;
export type StockQuery = z.input<typeof stockQuerySchema>;
export type StockLevelInput = z.input<typeof stockLevelSchema>;
export type StockTransactionQuery = z.input<typeof stockTransactionQuerySchema>;
export type DocumentQuery = Omit<z.input<typeof documentQuerySchema>, 'isPending'> & { isPending?: boolean };
export type StockReceiptInput = z.input<typeof stockReceiptSchema>;
export type StockIssueInput = z.input<typeof stockIssueSchema>;
export type StockTransferInput = z.input<typeof stockTransferSchema>;
export type TransferLinesInput = z.input<typeof transferLinesSchema>;
export type TransferQuery = z.input<typeof transferQuerySchema>;
export type StocktakeInput = z.input<typeof stocktakeSchema>;
export type StocktakeCountInput = z.input<typeof stocktakeCountSchema>;
export type StocktakeQuery = z.input<typeof stocktakeQuerySchema>;
export type RecipeInput = z.input<typeof recipeSchema>;
export type StockReportQuery = z.input<typeof stockReportQuerySchema>;
