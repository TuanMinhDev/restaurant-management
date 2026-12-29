import type { Metadata } from 'next';
import { AnnouncementView } from '@/features/announcements/components/announcement-view';

export const metadata: Metadata = { title: 'Thông báo nội bộ' };

export default function AnnouncementsPage() {
  return <AnnouncementView />;
}
