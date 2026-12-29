import type { Metadata } from 'next';
import { NetworkAddressView } from '@/features/attendance/components/network-address-view';

export const metadata: Metadata = { title: 'Địa chỉ IP của mạng' };

export default function NetworkAddressPage() {
  return <NetworkAddressView />;
}
