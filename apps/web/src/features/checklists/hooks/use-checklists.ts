import type { ChecklistQuery } from '@restaurant/shared';
import { useQuery } from '@tanstack/react-query';
import { checklistKeys, checklistTemplateKeys } from '@/features/workforce/api/workforce.keys';
import { checklistApi } from '../api/checklist.api';

const REFRESH_MS = 30_000;

export const useDailyChecklists = (query: ChecklistQuery) =>
  useQuery({
    queryKey: checklistKeys.list(query),
    queryFn: () => checklistApi.listDaily(query),
    refetchInterval: REFRESH_MS,
  });

export const useChecklistTemplates = (branchId: number) =>
  useQuery({ queryKey: checklistTemplateKeys.list({ branchId }), queryFn: () => checklistApi.listTemplates(branchId) });
