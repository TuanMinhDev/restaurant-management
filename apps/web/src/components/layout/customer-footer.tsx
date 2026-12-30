'use client';

import { Container, Text } from '@mantine/core';
import Link from 'next/link';
import { BRAND } from '@/config/brand';
import { ROUTES } from '@/config/routes';
import { BrandLink } from './brand-link';
import classes from './customer-shell.module.css';

const COLUMNS = [
  {
    title: 'Khám phá',
    links: [
      { href: ROUTES.home, label: 'Thực đơn' },
      { href: ROUTES.stores, label: 'Hệ thống cửa hàng' },
      { href: ROUTES.rewards, label: 'Điểm và ưu đãi' },
      { href: ROUTES.about, label: 'Về Tiệm Trà' },
    ],
  },
  {
    title: 'Hỗ trợ',
    links: [
      { href: ROUTES.help, label: 'Câu hỏi thường gặp' },
      { href: ROUTES.policies, label: 'Chính sách và điều khoản' },
      { href: ROUTES.photoCredits, label: 'Nguồn ảnh' },
    ],
  },
  {
    title: 'Tài khoản',
    links: [
      { href: ROUTES.orders, label: 'Đơn của tôi' },
      { href: ROUTES.favorites, label: 'Món yêu thích' },
      { href: ROUTES.account, label: 'Thông tin cá nhân' },
    ],
  },
];

export function CustomerFooter() {
  return (
    <footer className={classes.footer}>
      <Container size="xl">
        <div className={classes.footerGrid}>
          <div className={classes.footerBrand}>
            <BrandLink href={ROUTES.home} />
            <Text size="sm" c="dimmed" mt="sm" maw={320}>
              {BRAND.tagline}. Mỗi cốc đều pha mới khi bạn đặt, giao tận nơi qua Grab và Xanh SM hoặc đến lấy tại quầy.
            </Text>
          </div>
          {COLUMNS.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <Text fw={700} mb={6}>
                {title}
              </Text>
              {links.map(({ href, label }) => (
                <Link key={href} href={href} className={classes.footerLink}>
                  {label}
                </Link>
              ))}
            </nav>
          ))}
        </div>
        <Text size="xs" c="dimmed" className={classes.footerNote}>
          © {BRAND.name}. Giá trên thực đơn đã gồm thuế.
        </Text>
      </Container>
    </footer>
  );
}
