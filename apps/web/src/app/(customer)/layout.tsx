import type { ReactNode } from 'react';
import { CustomerFooter } from '@/components/layout/customer-footer';
import { CustomerHeader } from '@/components/layout/customer-header';
import classes from '@/components/layout/customer-shell.module.css';
import { CustomerTabBar } from '@/components/layout/customer-tab-bar';

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <div className={classes.shell}>
      <CustomerHeader />
      <main className={classes.main}>{children}</main>
      <CustomerFooter />
      <CustomerTabBar />
    </div>
  );
}
