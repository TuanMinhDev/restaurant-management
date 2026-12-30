import { http } from '@/lib/http-client';

export const favoriteApi = {
  list: () => http.get<number[]>('/favorites'),
  add: (productId: number) => http.put(`/favorites/${productId}`),
  remove: (productId: number) => http.delete(`/favorites/${productId}`),
};
