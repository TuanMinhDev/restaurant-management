import type { InventoryItemQuery, StockQuery, StockReportQuery, StockTransactionQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useWorkWarehouseStore } from '@/stores/work-warehouse.store';
import { inventoryApi, stockApi } from '../api/inventory.api';
import {
  inventoryCategoryKeys,
  inventoryItemKeys,
  itemOptionKeys,
  stockKeys,
  stockLotKeys,
  stockReportKeys,
  stockSummaryKeys,
  stockTransactionKeys,
  warehouseKeys,
  warehousePeopleKeys,
} from '../api/inventory.keys';

export const useInventoryCategories = () =>
  useQuery({ queryKey: inventoryCategoryKeys.lists(), queryFn: inventoryApi.listCategories });

export const useInventoryItems = (query: InventoryItemQuery) =>
  useQuery({
    queryKey: inventoryItemKeys.list(query),
    queryFn: () => inventoryApi.listItems(query),
    placeholderData: keepPreviousData,
  });

export const useItemOptions = () =>
  useQuery({ queryKey: itemOptionKeys.lists(), queryFn: inventoryApi.listItemOptions });

export const useWarehouses = (isAll = false) =>
  useQuery({ queryKey: warehouseKeys.list({ isAll }), queryFn: () => inventoryApi.listWarehouses(isAll) });

export const useWarehousePeople = (warehouseId: number) =>
  useQuery({
    queryKey: warehousePeopleKeys.detail(warehouseId),
    queryFn: () => inventoryApi.listWarehousePeople(warehouseId),
  });

export function useWorkWarehouse() {
  const { data = [], isSuccess } = useWarehouses();
  const { warehouseId, setWarehouseId } = useWorkWarehouseStore();
  const warehouses = data.filter(({ isActive }) => isActive);
  const warehouse =
    warehouses.find(({ id }) => id === warehouseId) ?? warehouses.find(({ branch }) => branch) ?? warehouses[0] ?? null;
  return { warehouses, warehouse, isReady: isSuccess, setWarehouseId };
}

export const useStock = (query: StockQuery) =>
  useQuery({ queryKey: stockKeys.list(query), queryFn: () => stockApi.list(query), placeholderData: keepPreviousData });

export const useStockSummary = (warehouseId: number) =>
  useQuery({ queryKey: stockSummaryKeys.detail(warehouseId), queryFn: () => stockApi.getSummary(warehouseId) });

export const useStockLots = (warehouseId: number, itemId: number) =>
  useQuery({
    queryKey: stockLotKeys.list({ warehouseId, itemId }),
    queryFn: () => stockApi.listLots(warehouseId, itemId),
  });

export const useStockTransactions = (query: StockTransactionQuery) =>
  useQuery({
    queryKey: stockTransactionKeys.list(query),
    queryFn: () => stockApi.listTransactions(query),
    placeholderData: keepPreviousData,
  });

export const useStockReport = (query: StockReportQuery) =>
  useQuery({
    queryKey: stockReportKeys.list(query),
    queryFn: () => stockApi.getReport(query),
    placeholderData: keepPreviousData,
  });
