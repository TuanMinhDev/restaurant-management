import type { UserQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { userApi } from '../api/user.api';
import { userKeys } from '../api/user.keys';

export const useUsers = (query: UserQuery) =>
  useQuery({ queryKey: userKeys.list(query), queryFn: () => userApi.list(query), placeholderData: keepPreviousData });
