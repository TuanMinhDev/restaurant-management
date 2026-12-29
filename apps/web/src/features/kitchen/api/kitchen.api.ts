import type { KitchenTicket } from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const kitchenApi = {
  listTickets: (branchId: number) => http.get<KitchenTicket[]>('/kitchen/tickets', { branchId }),
  updateItemStatus: (itemId: number, status: 'COOKING' | 'DONE') =>
    http.put(`/kitchen/items/${itemId}/status`, { status }),
  updateTicketStatus: (orderId: number, status: 'COOKING' | 'DONE') =>
    http.put(`/kitchen/orders/${orderId}/status`, { status }),
  remakeItem: (itemId: number, reason: string) => http.post(`/kitchen/items/${itemId}/remake`, { reason }),
};
