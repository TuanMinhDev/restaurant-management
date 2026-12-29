import type { Metadata } from 'next';
import { InventoryDocumentView } from '@/features/inventory/components/inventory-document-view';

export const metadata: Metadata = { title: 'Phiếu kho' };

export default function InventoryDocumentsPage() {
  return <InventoryDocumentView />;
}
