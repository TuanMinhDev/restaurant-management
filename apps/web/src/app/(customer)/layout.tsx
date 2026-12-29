import type { ReactNode } from 'react';
import { CustomerFooter } from '@/components/layout/customer-footer';
import { CustomerHeader } from '@/components/layout/customer-header';

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <CustomerHeader />
      <main style={{ minHeight: '70dvh' }}>{children}</main>
      <CustomerFooter />
    </>
  );
}
