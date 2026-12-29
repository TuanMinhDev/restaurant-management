import type {
  Announcement,
  AnnouncementInput,
  AnnouncementQuery,
  AnnouncementReaders,
  Paginated,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const announcementApi = {
  list: (query: AnnouncementQuery) => http.get<Paginated<Announcement>>('/announcements', query),
  create: (input: AnnouncementInput) => http.post('/announcements', input),
  remove: (id: number) => http.delete(`/announcements/${id}`),
  confirmRead: (id: number) => http.post(`/announcements/${id}/read`),
  listReaders: (id: number) => http.get<AnnouncementReaders>(`/announcements/${id}/readers`),
};
