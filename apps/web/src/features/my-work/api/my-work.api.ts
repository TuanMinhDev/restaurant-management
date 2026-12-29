import type { MyWeek } from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const myWorkApi = {
  getWeek: (weekStart: string) => http.get<MyWeek>('/my-work/week', { weekStart }),
  acknowledge: (weekStart: string) => http.post('/my-work/acknowledge', { weekStart }),
  register: (shiftId: number, note: string | null) => http.post('/my-work/registrations', { shiftId, note }),
  cancelRegistration: (shiftId: number) => http.delete(`/my-work/registrations/${shiftId}`),
  setUnavailability: (date: string, isUnavailable: boolean) =>
    http.put('/my-work/unavailability', { date, isUnavailable, note: null }),
};
