import type { SyncState } from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const syncApi = { getState: () => http.get<SyncState>('/sync') };
