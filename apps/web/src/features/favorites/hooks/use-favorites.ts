import { skipToken, useQuery } from '@tanstack/react-query';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { favoriteApi } from '../api/favorite.api';
import { favoriteKeys } from '../api/favorite.keys';

interface FavoriteChange {
  productId: number;
  isFavorite: boolean;
}

export function useFavoriteIds() {
  const { data: user } = useCurrentUser();
  return useQuery({ queryKey: favoriteKeys.lists(), queryFn: user ? favoriteApi.list : skipToken });
}

export const useSetFavorite = () =>
  useApiMutation({
    mutationFn: ({ productId, isFavorite }: FavoriteChange) =>
      isFavorite ? favoriteApi.add(productId) : favoriteApi.remove(productId),
    invalidateKeys: [favoriteKeys.all],
  });
