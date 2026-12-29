import type { ChecklistMoment } from '../constants/operations';
import type { Reference } from './api';

export interface Announcement {
  id: number;
  branch: Reference | null;
  title: string;
  body: string;
  isPinned: boolean;
  author: string;
  isRead: boolean;
  readCount: number;
  createdAt: string;
}

export interface AnnouncementReaders {
  read: (Reference & { readAt: string })[];
  unread: Reference[];
}

export interface ChecklistTemplate {
  id: number;
  name: string;
  moment: ChecklistMoment;
  dueTime: string | null;
  isActive: boolean;
  items: { id: number; label: string }[];
}

export interface DailyChecklistItem {
  id: number;
  label: string;
  check: { userId: number; fullName: string; checkedAt: string; note: string | null } | null;
}

export interface DailyChecklist {
  id: number;
  name: string;
  moment: ChecklistMoment;
  dueTime: string | null;
  isOverdue: boolean;
  items: DailyChecklistItem[];
}
