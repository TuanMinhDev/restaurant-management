import type { AnnouncementQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { announcementKeys } from '@/features/workforce/api/workforce.keys';
import { announcementApi } from '../api/announcement.api';

const REFRESH_MS = 30_000;

export const useAnnouncements = (query: AnnouncementQuery) =>
  useQuery({
    queryKey: announcementKeys.list(query),
    queryFn: () => announcementApi.list(query),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  });

export const useAnnouncementReaders = (id: number) =>
  useQuery({ queryKey: announcementKeys.detail(id), queryFn: () => announcementApi.listReaders(id) });
