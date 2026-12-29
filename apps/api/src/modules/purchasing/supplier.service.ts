import {
  type ItemPrices,
  type Supplier,
  type SupplierDetail,
  type SupplierPerformance,
  type SupplierPrice,
  getStoreDate,
  type supplierItemSchema,
  type supplierSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Prisma, Supplier as SupplierRecord } from '../../generated/prisma/client';
import { invalidField, notFound } from '../../lib/app-error';
import type { AuthContext } from '../../lib/auth-context';
import { isUniqueViolation } from '../../lib/prisma-error';
import { recordAudit } from '../audit/audit.service';
import { itemReferenceSelect, referenceSelect } from '../inventory/inventory.mapper';
import { getItemUnits } from '../inventory/item.service';
import { recordSupplierPrice } from './supplier-price.service';

const PRICE_HISTORY_LIMIT = 30;

const toSupplier = (supplier: SupplierRecord): Supplier => ({
  id: supplier.id,
  code: supplier.code,
  name: supplier.name,
  contactName: supplier.contactName,
  phone: supplier.phone,
  email: supplier.email,
  address: supplier.address,
  taxCode: supplier.taxCode,
  paymentTermDays: supplier.paymentTermDays,
  note: supplier.note,
  isActive: supplier.isActive,
});

const priceInclude = { supplier: referenceSelect, item: itemReferenceSelect } satisfies Prisma.SupplierItemInclude;

const toPrice = (price: Prisma.SupplierItemGetPayload<{ include: typeof priceInclude }>): SupplierPrice => ({
  supplier: price.supplier,
  item: price.item,
  unitName: price.unitName,
  factor: Number(price.factor),
  price: price.price,
  unitCost: price.price / Number(price.factor),
  updatedAt: price.updatedAt.toISOString(),
});

export async function listSuppliers() {
  const suppliers = await prisma.supplier.findMany({ orderBy: [{ isActive: 'desc' }, { name: 'asc' }] });
  return suppliers.map(toSupplier);
}

export async function saveSupplier(auth: AuthContext, input: z.output<typeof supplierSchema>, id?: number) {
  try {
    const before = id ? await prisma.supplier.findUnique({ where: { id } }) : null;
    if (id && !before) throw notFound('Không tìm thấy nhà cung cấp');
    const supplier = before
      ? await prisma.supplier.update({ where: { id: before.id }, data: input })
      : await prisma.supplier.create({ data: input });
    await recordAudit(prisma, auth, {
      action: before ? 'supplier.update' : 'supplier.create',
      entity: 'supplier',
      entityId: supplier.id,
      before: before ? toSupplier(before) : undefined,
      after: toSupplier(supplier),
    });
    return toSupplier(supplier);
  } catch (error) {
    if (isUniqueViolation(error)) throw invalidField('code', 'Mã nhà cung cấp đã tồn tại');
    throw error;
  }
}

async function getPerformance(supplierId: number): Promise<SupplierPerformance> {
  const [receipts, orders, invoices] = await Promise.all([
    prisma.stockReceipt.findMany({ where: { supplierId, status: 'APPROVED' }, include: { items: true } }),
    prisma.purchaseOrder.findMany({
      where: { supplierId, status: 'RECEIVED', expectedOn: { not: null }, receivedAt: { not: null } },
      select: { expectedOn: true, receivedAt: true },
    }),
    prisma.supplierInvoice.aggregate({ where: { supplierId }, _sum: { amount: true, paidAmount: true } }),
  ]);
  const lines = receipts.flatMap(({ items }) => items);
  const ratios = lines.map((line) => Number(line.acceptedQuantity) / Number(line.receivedQuantity));
  const onTime = orders.filter(({ expectedOn, receivedAt }) => getStoreDate(receivedAt!) <= expectedOn!);
  return {
    receiptCount: receipts.length,
    acceptedPercent: ratios.length ? (ratios.reduce((sum, ratio) => sum + ratio, 0) / ratios.length) * 100 : null,
    onTimePercent: orders.length ? (onTime.length / orders.length) * 100 : null,
    purchasedValue: receipts.reduce((sum, { total }) => sum + total, 0),
    outstandingAmount: (invoices._sum.amount ?? 0) - (invoices._sum.paidAmount ?? 0),
  };
}

export async function getSupplier(id: number): Promise<SupplierDetail> {
  const supplier = await prisma.supplier.findUnique({
    where: { id },
    include: { items: { include: priceInclude, orderBy: { item: { name: 'asc' } } } },
  });
  if (!supplier) throw notFound('Không tìm thấy nhà cung cấp');
  return { ...toSupplier(supplier), performance: await getPerformance(id), prices: supplier.items.map(toPrice) };
}

export async function saveSupplierPrice(
  auth: AuthContext,
  supplierId: number,
  { itemId, unitName, price }: z.output<typeof supplierItemSchema>,
) {
  await getSupplier(supplierId);
  const [factor] = await getItemUnits(prisma, [{ itemId, unitName }]);
  await prisma.$transaction(async (tx) => {
    await recordSupplierPrice(tx, supplierId, { itemId, unitName, factor: factor!, unitPrice: price }, null);
    await recordAudit(tx, auth, {
      action: 'supplier.price',
      entity: 'supplier',
      entityId: supplierId,
      after: { itemId, unitName, price },
    });
  });
}

export const removeSupplierPrice = async (supplierId: number, itemId: number) => {
  await prisma.supplierItem.deleteMany({ where: { supplierId, itemId } });
};

export async function getItemPrices(itemId: number): Promise<ItemPrices> {
  const [current, history] = await Promise.all([
    prisma.supplierItem.findMany({ where: { itemId }, include: priceInclude }),
    prisma.supplierPriceHistory.findMany({
      where: { itemId },
      include: { supplier: referenceSelect },
      orderBy: { id: 'desc' },
      take: PRICE_HISTORY_LIMIT,
    }),
  ]);
  return {
    current: current.map(toPrice).sort((first, second) => first.unitCost - second.unitCost),
    history: history.map(({ id, supplier, unitName, factor, price, reference, createdAt }) => ({
      id,
      supplierName: supplier.name,
      unitName,
      price,
      unitCost: price / Number(factor),
      reference,
      createdAt: createdAt.toISOString(),
    })),
  };
}
