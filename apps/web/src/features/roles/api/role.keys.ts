import { createQueryKeys } from '@/lib/create-query-keys';

const keys = createQueryKeys('roles');

export const roleKeys = { ...keys, options: () => [...keys.all, 'options'] as const };
