'use client';

import { ActionIcon } from '@mantine/core';
import { IconHeart, IconHeartFilled } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import { getLoginUrl } from '@/features/auth/lib';
import { useCurrentPath } from '@/hooks/use-route';
import { useFavoriteIds, useSetFavorite } from '../hooks/use-favorites';
import classes from './favorite-button.module.css';

interface FavoriteButtonProps {
  productId: number;
  productName: string;
  size?: number;
}

export function FavoriteButton({ productId, productName, size = 36 }: FavoriteButtonProps) {
  const router = useRouter();
  const pathname = useCurrentPath();
  const { data: user } = useCurrentUser();
  const { data: favoriteIds = [] } = useFavoriteIds();
  const setFavorite = useSetFavorite();
  const isSaved = favoriteIds.includes(productId);
  const isFavorite = setFavorite.isPending ? setFavorite.variables.isFavorite : isSaved;
  const Icon = isFavorite ? IconHeartFilled : IconHeart;

  const toggle = () => {
    if (!user) return router.push(getLoginUrl(pathname));
    setFavorite.mutate({ productId, isFavorite: !isFavorite });
  };

  return (
    <ActionIcon
      className={classes.button}
      variant="white"
      radius="xl"
      size={size}
      aria-pressed={isFavorite}
      aria-label={`${productName}: ${isFavorite ? 'bỏ yêu thích' : 'lưu yêu thích'}`}
      data-active={isFavorite || undefined}
      onClick={toggle}
    >
      <Icon key={String(isFavorite)} size={size * 0.52} className={classes.icon} />
    </ActionIcon>
  );
}
