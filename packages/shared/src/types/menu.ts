import type { ProductLabel, ProductStatus } from '../constants/menu';

export interface PublicBranch {
  id: number;
  name: string;
  address: string;
  phone: string;
  openTime: string;
  closeTime: string;
  deliveryFee: number;
  deliveryArea: string | null;
  minDeliverySubtotal: number;
  freeDeliverySubtotal: number | null;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankAccountName: string | null;
  isAcceptingOrders: boolean;
  isOpen: boolean;
}

export interface BranchOffer {
  branchId: number;
  subtotal: number;
  missingIndexes: number[];
}

export interface Branch extends Omit<PublicBranch, 'isOpen'> {
  code: string;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface Category {
  id: number;
  name: string;
  sortOrder: number;
  isActive: boolean;
  isDrink: boolean;
  productCount: number;
}

export interface ProductOption {
  id: number;
  name: string;
  extraPrice: number;
  isAvailable: boolean;
}

export interface OptionGroup {
  id: number;
  name: string;
  minSelect: number;
  maxSelect: number;
  options: ProductOption[];
}

export interface MenuItem {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  price: number;
  label: ProductLabel | null;
  isAvailable: boolean;
  availableFrom: string | null;
  availableTo: string | null;
  optionGroups: OptionGroup[];
}

export interface MenuCategory {
  id: number;
  name: string;
  products: MenuItem[];
}

export interface Product extends Omit<MenuItem, 'price' | 'isAvailable'> {
  categoryId: number;
  categoryName: string;
  basePrice: number;
  status: ProductStatus;
  sortOrder: number;
}

export interface BranchProduct {
  productId: number;
  name: string;
  categoryName: string;
  basePrice: number;
  branchPrice: number | null;
  isAvailable: boolean;
}

export interface BranchOption {
  name: string;
  groupName: string;
  productCount: number;
  isAvailable: boolean;
}

export interface PriceChange {
  id: number;
  branchName: string | null;
  oldPrice: number | null;
  newPrice: number | null;
  changedBy: string;
  createdAt: string;
}
