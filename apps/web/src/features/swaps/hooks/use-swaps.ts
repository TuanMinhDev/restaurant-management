import type { RequestQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { swapCandidateKeys, swapKeys } from '@/features/workforce/api/workforce.keys';
import { swapApi } from '../api/swap.api';

export const useSwaps = (query: RequestQuery) =>
  useQuery({ queryKey: swapKeys.list(query), queryFn: () => swapApi.list(query), placeholderData: keepPreviousData });

export const useSwapCandidates = (assignmentId: number) =>
  useQuery({ queryKey: swapCandidateKeys.detail(assignmentId), queryFn: () => swapApi.listCandidates(assignmentId) });
