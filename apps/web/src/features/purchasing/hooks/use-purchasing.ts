import type { DocumentQuery, InvoiceQuery, PurchaseOrderQuery } from '@restaurant/shared';
import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query';
import {
  invoiceKeys,
  itemPriceKeys,
  payableSummaryKeys,
  purchaseOrderKeys,
  purchaseRequestKeys,
  suggestionKeys,
  supplierKeys,
} from '@/features/inventory/api/inventory.keys';
import { payableApi, purchaseApi, supplierApi } from '../api/purchasing.api';

const placeholderData = keepPreviousData;

export const useSuppliers = () => useQuery({ queryKey: supplierKeys.lists(), queryFn: supplierApi.list });

export const useSupplier = (id: number | null) =>
  useQuery({ queryKey: supplierKeys.detail(id ?? 0), queryFn: id ? () => supplierApi.get(id) : skipToken });

export const useItemPrices = (itemId: number) =>
  useQuery({ queryKey: itemPriceKeys.detail(itemId), queryFn: () => supplierApi.getItemPrices(itemId) });

export const useSuggestions = (warehouseId: number) =>
  useQuery({ queryKey: suggestionKeys.detail(warehouseId), queryFn: () => purchaseApi.listSuggestions(warehouseId) });

export const usePurchaseRequests = (query: DocumentQuery) =>
  useQuery({
    queryKey: purchaseRequestKeys.list(query),
    queryFn: () => purchaseApi.listRequests(query),
    placeholderData,
  });

export const usePurchaseOrders = (query: PurchaseOrderQuery) =>
  useQuery({ queryKey: purchaseOrderKeys.list(query), queryFn: () => purchaseApi.listOrders(query), placeholderData });

export const useInvoices = (query: InvoiceQuery) =>
  useQuery({ queryKey: invoiceKeys.list(query), queryFn: () => payableApi.list(query), placeholderData });

export const usePayableSummary = () => useQuery({ queryKey: payableSummaryKeys.all, queryFn: payableApi.getSummary });
