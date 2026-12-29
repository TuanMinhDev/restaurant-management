import type { Paginated, Task, TaskInput, TaskQuery, TaskStatusInput } from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const taskApi = {
  list: (query: TaskQuery) => http.get<Paginated<Task>>('/tasks', query),
  save: (input: TaskInput, id?: number) =>
    id ? http.put<unknown>(`/tasks/${id}`, input) : http.post<unknown>('/tasks', input),
  setStatus: (id: number, input: TaskStatusInput) => http.post(`/tasks/${id}/status`, input),
};
