'use client';

import Link from 'next/link';
import { useCurrentPath } from '@/hooks/use-route';
import { TAB_LINKS, hasTabBar, isActivePath } from './customer-navigation';
import classes from './customer-shell.module.css';

export function CustomerTabBar() {
  const pathname = useCurrentPath();
  if (!hasTabBar(pathname)) return null;
  return (
    <nav className={classes.tabBar} aria-label="Điều hướng chính">
      {TAB_LINKS.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} className={classes.tab} data-active={isActivePath(pathname, href) || undefined}>
          <span className={classes.tabIcon}>
            <Icon size={21} stroke={1.8} />
          </span>
          {label}
        </Link>
      ))}
    </nav>
  );
}
