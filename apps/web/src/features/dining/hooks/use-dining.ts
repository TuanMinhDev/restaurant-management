import type { ReservationQuery } from '@restaurant/shared';
import { useQuery } from '@tanstack/react-query';
import { floorKeys, myReservationKeys, reservationKeys, tableSessionKeys } from '@/features/service/api/service.keys';
import { diningApi } from '../api/dining.api';

const REFRESH_MS = 20_000;

export const useFloor = (branchId: number) =>
  useQuery({
    queryKey: floorKeys.list({ branchId }),
    queryFn: () => diningApi.getFloor(branchId),
    refetchInterval: REFRESH_MS,
  });

export const useTableSession = (id: number) =>
  useQuery({ queryKey: tableSessionKeys.detail(id), queryFn: () => diningApi.getSession(id) });

export const useReservations = (query: ReservationQuery) =>
  useQuery({
    queryKey: reservationKeys.list(query),
    queryFn: () => diningApi.listReservations(query),
    refetchInterval: REFRESH_MS,
  });

export const useMyReservations = () =>
  useQuery({ queryKey: myReservationKeys.lists(), queryFn: diningApi.listMyReservations });
