import type {
  Paginated,
  ProductQuery,
  RecipeDetail,
  RecipeInput,
  RecipeSummary,
  RecipeSupply,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const recipeApi = {
  list: (query: ProductQuery) => http.get<Paginated<RecipeSummary>>('/recipes', query),
  get: (productId: number) => http.get<RecipeDetail>(`/recipes/${productId}`),
  listSupplies: (productId: number, warehouseId: number) =>
    http.get<RecipeSupply[]>(`/recipes/${productId}/supplies`, { warehouseId }),
  save: (productId: number, input: RecipeInput) => http.put<RecipeDetail>(`/recipes/${productId}`, input),
};
