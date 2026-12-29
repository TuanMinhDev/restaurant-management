import type { Metadata } from 'next';
import { AssetView } from '@/features/assets/components/asset-view';

export const metadata: Metadata = { title: 'Thiết bị' };

export default function AssetsPage() {
  return <AssetView />;
}
