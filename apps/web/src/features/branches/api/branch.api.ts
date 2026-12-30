import type { Branch, BranchInput, BranchOffer, OrderItemInput, PublicBranch } from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const branchApi = {
  listPublic: () => http.get<PublicBranch[]>('/branches/public'),
  listOffers: (items: OrderItemInput[]) => http.post<BranchOffer[]>('/branches/offers', { items }),
  list: () => http.get<Branch[]>('/branches'),
  create: (input: BranchInput) => http.post<Branch>('/branches', input),
  update: (id: number, input: BranchInput) => http.put<Branch>(`/branches/${id}`, input),
  setAcceptingOrders: (id: number, isAcceptingOrders: boolean) =>
    http.put<Branch>(`/branches/${id}/accepting-orders`, { isAcceptingOrders }),
};
