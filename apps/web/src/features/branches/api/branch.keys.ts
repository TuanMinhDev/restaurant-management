import { createQueryKeys } from '@/lib/create-query-keys';

const keys = createQueryKeys('branches');

export const branchKeys = { ...keys, public: () => [...keys.all, 'public'] as const };
