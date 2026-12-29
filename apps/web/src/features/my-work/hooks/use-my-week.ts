import { useQuery } from '@tanstack/react-query';
import { myWeekKeys } from '@/features/workforce/api/workforce.keys';
import { myWorkApi } from '../api/my-work.api';

export const useMyWeek = (weekStart: string) =>
  useQuery({ queryKey: myWeekKeys.list({ weekStart }), queryFn: () => myWorkApi.getWeek(weekStart) });
