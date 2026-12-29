import type { DocumentQuery, StocktakeQuery, TransferQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { stockDocumentApi } from '../api/inventory.api';
import { issueKeys, receiptKeys, stocktakeKeys, transferKeys } from '../api/inventory.keys';

const placeholderData = keepPreviousData;

export const useReceipts = (query: DocumentQuery) =>
  useQuery({ queryKey: receiptKeys.list(query), queryFn: () => stockDocumentApi.listReceipts(query), placeholderData });

export const useIssues = (query: DocumentQuery) =>
  useQuery({ queryKey: issueKeys.list(query), queryFn: () => stockDocumentApi.listIssues(query), placeholderData });

export const useTransfers = (query: TransferQuery) =>
  useQuery({
    queryKey: transferKeys.list(query),
    queryFn: () => stockDocumentApi.listTransfers(query),
    placeholderData,
  });

export const useStocktakes = (query: StocktakeQuery) =>
  useQuery({
    queryKey: stocktakeKeys.list(query),
    queryFn: () => stockDocumentApi.listStocktakes(query),
    placeholderData,
  });

export const useStocktake = (id: number) =>
  useQuery({ queryKey: stocktakeKeys.detail(id), queryFn: () => stockDocumentApi.getStocktake(id) });
