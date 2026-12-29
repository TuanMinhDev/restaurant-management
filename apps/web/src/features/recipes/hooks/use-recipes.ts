import type { ProductQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { recipeKeys } from '@/features/inventory/api/inventory.keys';
import { recipeApi } from '../api/recipe.api';

export const useRecipes = (query: ProductQuery) =>
  useQuery({
    queryKey: recipeKeys.list(query),
    queryFn: () => recipeApi.list(query),
    placeholderData: keepPreviousData,
  });

export const useRecipe = (productId: number) =>
  useQuery({ queryKey: recipeKeys.detail(productId), queryFn: () => recipeApi.get(productId) });
