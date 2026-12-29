import type {
  Asset,
  AssetDetail,
  AssetInput,
  AssetQuery,
  MaintenanceInput,
  Paginated,
  Reference,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const assetApi = {
  listOptions: (branchId: number) => http.get<Reference[]>('/assets/options', { branchId }),
  list: (query: AssetQuery) => http.get<Paginated<Asset>>('/assets', query),
  get: (id: number) => http.get<AssetDetail>(`/assets/${id}`),
  save: (input: AssetInput, id?: number) =>
    id ? http.put<unknown>(`/assets/${id}`, input) : http.post<unknown>('/assets', input),
  recordMaintenance: (id: number, input: MaintenanceInput) => http.post<unknown>(`/assets/${id}/maintenances`, input),
};
