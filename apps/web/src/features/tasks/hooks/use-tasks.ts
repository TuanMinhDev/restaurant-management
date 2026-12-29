import type { TaskQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { taskKeys } from '@/features/service/api/service.keys';
import { taskApi } from '../api/task.api';

export const useTasks = (query: TaskQuery) =>
  useQuery({
    queryKey: taskKeys.list(query),
    queryFn: () => taskApi.list(query),
    placeholderData: keepPreviousData,
  });
