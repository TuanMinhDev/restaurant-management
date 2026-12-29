import { notifications } from '@mantine/notifications';

export const notifySuccess = (message: string) => notifications.show({ message, color: 'leaf' });

export const notifyError = (error: unknown) =>
  notifications.show({ message: error instanceof Error ? error.message : 'Có lỗi xảy ra, hãy thử lại', color: 'red' });
