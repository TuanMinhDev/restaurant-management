import type { Metadata } from 'next';
import { InventoryView } from '@/features/inventory/components/inventory-view';

export const metadata: Metadata = { title: 'Kho' };

export default function InventoryPage() {
  return <InventoryView />;
}
