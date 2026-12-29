import type { ChecklistQuery, ChecklistTemplate, ChecklistTemplateInput, DailyChecklist } from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const checklistApi = {
  listDaily: (query: ChecklistQuery) => http.get<DailyChecklist[]>('/checklists', query),
  setCheck: (itemId: number, isChecked: boolean) =>
    http.put(`/checklists/items/${itemId}/check`, { isChecked, note: null }),
  listTemplates: (branchId: number) => http.get<ChecklistTemplate[]>('/checklists/templates', { branchId }),
  createTemplate: (branchId: number, input: ChecklistTemplateInput) =>
    http.post<ChecklistTemplate>(`/checklists/templates?branchId=${branchId}`, input),
  updateTemplate: (id: number, input: ChecklistTemplateInput) =>
    http.put<ChecklistTemplate>(`/checklists/templates/${id}`, input),
};
