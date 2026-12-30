import type {
  BranchOption,
  BranchProduct,
  Category,
  CategoryInput,
  MenuCategory,
  OptionAvailabilityInput,
  Paginated,
  PriceChange,
  Product,
  ProductInput,
  ProductQuery,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const menuApi = {
  getBranchMenu: (branchId: number) => http.get<MenuCategory[]>(`/menu/branches/${branchId}`),
  listBranchProducts: (branchId: number) => http.get<BranchProduct[]>(`/menu/branches/${branchId}/products`),
  setBranchPrice: (branchId: number, productId: number, price: number | null) =>
    http.put(`/menu/branches/${branchId}/products/${productId}/price`, { price }),
  setAvailability: (branchId: number, productId: number, isAvailable: boolean) =>
    http.put(`/menu/branches/${branchId}/products/${productId}/availability`, { isAvailable }),
  listBranchOptions: (branchId: number) => http.get<BranchOption[]>(`/menu/branches/${branchId}/options`),
  setOptionAvailability: (branchId: number, input: OptionAvailabilityInput) =>
    http.put(`/menu/branches/${branchId}/options/availability`, input),
  listCategories: () => http.get<Category[]>('/menu/categories'),
  createCategory: (input: CategoryInput) => http.post<{ id: number }>('/menu/categories', input),
  updateCategory: (id: number, input: CategoryInput) => http.put(`/menu/categories/${id}`, input),
  deleteCategory: (id: number) => http.delete(`/menu/categories/${id}`),
  listProducts: (query: ProductQuery) => http.get<Paginated<Product>>('/menu/products', query),
  createProduct: (input: ProductInput) => http.post<Product>('/menu/products', input),
  updateProduct: (id: number, input: ProductInput) => http.put<Product>(`/menu/products/${id}`, input),
  deleteProduct: (id: number) => http.delete(`/menu/products/${id}`),
  listPriceHistory: (id: number) => http.get<PriceChange[]>(`/menu/products/${id}/price-history`),
  uploadImage: (file: File) => {
    const body = new FormData();
    body.append('file', file);
    return http.post<{ url: string }>('/uploads/images', body);
  },
  releaseImage: (url: string) => http.post('/uploads/images/release', { url }),
};
