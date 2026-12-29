import type { InventoryKind } from '@restaurant/shared';

export interface SeedItem {
  code: string;
  name: string;
  category: string;
  unit: string;
  packs: [name: string, factor: number][];
  packPrice: number;
  openingPacks: number;
  minPacks: number;
  kind?: InventoryKind;
  shelfDays?: number;
  supplier: string;
}
