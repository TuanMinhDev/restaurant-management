import { useQuery } from '@tanstack/react-query';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { notificationApi } from '../api/notification.api';
import { notificationKeys } from '../api/notification.keys';

const invalidateKeys = [notificationKeys.all];

export const useNotifications = () => useQuery({ queryKey: notificationKeys.lists(), queryFn: notificationApi.list });

export const useMarkAsRead = () => useApiMutation({ mutationFn: notificationApi.markAsRead, invalidateKeys });

export const useMarkAllAsRead = () => useApiMutation({ mutationFn: notificationApi.markAllAsRead, invalidateKeys });
