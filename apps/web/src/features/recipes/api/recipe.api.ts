import type { Paginated, ProductQuery, RecipeDetail, RecipeInput, RecipeSummary } from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const recipeApi = {
  list: (query: ProductQuery) => http.get<Paginated<RecipeSummary>>('/recipes', query),
  get: (productId: number) => http.get<RecipeDetail>(`/recipes/${productId}`),
  save: (productId: number, input: RecipeInput) => http.put<RecipeDetail>(`/recipes/${productId}`, input),
};
