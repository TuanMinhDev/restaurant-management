import type { NotificationInput } from '../notifications/notification.service';

export interface Reminder extends NotificationInput {
  key: string;
}
