import type {
  CustomerReservationInput,
  DiningAreaInput,
  DiningTableInput,
  FloorArea,
  OpenTableInput,
  PayTableInput,
  Reservation,
  ReservationQuery,
  StaffReservationInput,
  TableOrderInput,
  TableSession,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

const save = <Input>(path: string, input: Input, id?: number) =>
  id ? http.put(`${path}/${id}`, input) : http.post(path, input);

export const diningApi = {
  getFloor: (branchId: number) => http.get<FloorArea[]>('/dining/floor', { branchId }),
  saveArea: (input: DiningAreaInput, id?: number) => save('/dining/areas', input, id),
  removeArea: (id: number) => http.delete(`/dining/areas/${id}`),
  saveTable: (input: DiningTableInput, id?: number) => save('/dining/tables', input, id),
  openTable: (input: OpenTableInput) => http.post<{ id: number }>('/dining/sessions', input),
  getSession: (id: number) => http.get<TableSession>(`/dining/sessions/${id}`),
  createOrder: (id: number, input: TableOrderInput) =>
    http.post<{ id: number; code: string }>(`/dining/sessions/${id}/orders`, input),
  moveTable: (id: number, tableId: number) => http.post(`/dining/sessions/${id}/move`, { tableId }),
  mergeTable: (id: number, targetSessionId: number) => http.post(`/dining/sessions/${id}/merge`, { targetSessionId }),
  pay: (id: number, input: PayTableInput) => http.post(`/dining/sessions/${id}/pay`, input),
  closeTable: (id: number) => http.post(`/dining/sessions/${id}/close`),
  listReservations: (query: ReservationQuery) => http.get<Reservation[]>('/dining/reservations', query),
  listMyReservations: () => http.get<Reservation[]>('/dining/reservations/mine'),
  requestReservation: (input: CustomerReservationInput) => http.post<unknown>('/dining/reservations/mine', input),
  createReservation: (input: StaffReservationInput) => http.post<unknown>('/dining/reservations', input),
  confirmReservation: (id: number, tableId: number) => http.post(`/dining/reservations/${id}/confirm`, { tableId }),
  seatReservation: (id: number, tableId: number) =>
    http.post<{ id: number }>(`/dining/reservations/${id}/seat`, { tableId }),
  markNoShow: (id: number) => http.post(`/dining/reservations/${id}/no-show`),
  cancelReservation: (id: number, reason: string) => http.post(`/dining/reservations/${id}/cancel`, { reason }),
};
