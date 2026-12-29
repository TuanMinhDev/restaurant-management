import type { ReactNode } from 'react';
import { CustomerHeader } from '@/components/layout/customer-header';

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <CustomerHeader />
      <main>{children}</main>
    </>
  );
}
