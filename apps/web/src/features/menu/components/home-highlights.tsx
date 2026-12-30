'use client';

import { Container, Text, Title } from '@mantine/core';
import {
  BIRTHDAY_GIFT,
  FREE_CUP_VALUE,
  type MenuCategory,
  type PublicBranch,
  STAMPS_PER_FREE_CUP,
  formatCurrency,
} from '@restaurant/shared';
import { IconCreditCard, IconCup, IconMotorbike, IconStars } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { FavoriteButton } from '@/features/favorites/components/favorite-button';
import classes from './home-highlights.module.css';
import { ProductCard } from './product-card';
import { PromoCarousel, type PromoSlide } from './promo-carousel';

const FEATURED_LIMIT = 8;

const PERKS = [
  { icon: IconCup, title: 'Pha mới từng cốc', text: 'Chỉ pha khi bạn đặt' },
  { icon: IconMotorbike, title: 'Giao tận nơi', text: 'Qua Grab và Xanh SM' },
  { icon: IconStars, title: 'Tích cốc đổi quà', text: `Đủ ${STAMPS_PER_FREE_CUP} cốc tặng 1 cốc` },
  { icon: IconCreditCard, title: 'Thanh toán tiện', text: 'Tiền mặt hoặc chuyển khoản' },
];

interface HomeHighlightsProps {
  menu: MenuCategory[];
  branch: PublicBranch;
  quantities: Record<number, number>;
}

function buildSlides({ deliveryFee, freeDeliverySubtotal }: PublicBranch, imageUrls: (string | null)[]): PromoSlide[] {
  return [
    {
      tone: 'sea',
      eyebrow: 'Thẻ tích cốc',
      title: `Mua ${STAMPS_PER_FREE_CUP} cốc, tặng 1 cốc`,
      text: `Mỗi cốc bạn mua được một dấu. Đủ ${STAMPS_PER_FREE_CUP} dấu nhận ngay một cốc đến ${formatCurrency(FREE_CUP_VALUE)}.`,
      action: 'Xem thẻ của tôi',
      href: ROUTES.rewards,
      imageUrl: imageUrls[0] ?? null,
    },
    {
      tone: 'sun',
      eyebrow: 'Quà sinh nhật',
      title: `Giảm ${BIRTHDAY_GIFT.percent}% trong tháng sinh nhật`,
      text: `Thêm ngày sinh vào tài khoản để mỗi năm nhận mã giảm đến ${formatCurrency(BIRTHDAY_GIFT.maxDiscount)}.`,
      action: 'Thêm ngày sinh',
      href: ROUTES.account,
      imageUrl: imageUrls[1] ?? null,
    },
    {
      tone: 'night',
      eyebrow: 'Giao tận nơi',
      title:
        freeDeliverySubtotal === null
          ? `Giao tận nơi chỉ ${formatCurrency(deliveryFee)}`
          : `Miễn phí giao cho đơn từ ${formatCurrency(freeDeliverySubtotal)}`,
      text: 'Tài xế Grab và Xanh SM nhận nước ngay khi quầy pha xong.',
      action: 'Xem cửa hàng',
      href: ROUTES.stores,
      imageUrl: imageUrls[2] ?? null,
    },
  ];
}

export function HomeHighlights({ menu, branch, quantities }: HomeHighlightsProps) {
  const router = useRouter();
  const products = menu.flatMap(({ products: items }) => items);
  const featured = products.filter(({ label, isAvailable }) => label && isAvailable).slice(0, FEATURED_LIMIT);
  const pictured = (featured.length >= 3 ? featured : products).map(({ imageUrl }) => imageUrl);
  return (
    <Container size="xl" className={classes.highlights}>
      <PromoCarousel slides={buildSlides(branch, pictured)} />
      <ul className={classes.perks}>
        {PERKS.map(({ icon: Icon, title, text }) => (
          <li key={title} className={classes.perk}>
            <span className={classes.perkIcon}>
              <Icon size={22} stroke={1.8} />
            </span>
            <span>
              <Text component="span" fw={700} display="block" lh={1.3}>
                {title}
              </Text>
              <Text component="span" size="sm" c="dimmed" className={classes.perkText}>
                {text}
              </Text>
            </span>
          </li>
        ))}
      </ul>
      {featured.length > 0 && (
        <section>
          <Title order={2} fz={26} mb="sm">
            Được chọn nhiều
          </Title>
          <div className={classes.rail}>
            {featured.map((product, index) => (
              <div key={product.id} className={classes.railItem}>
                <ProductCard
                  product={product}
                  index={index}
                  quantity={quantities[product.id] ?? 0}
                  href={ROUTES.product(product.id)}
                  action={<FavoriteButton productId={product.id} productName={product.name} />}
                  onOpen={() => undefined}
                  onQuickAdd={({ id }) => router.push(ROUTES.product(id))}
                />
              </div>
            ))}
          </div>
        </section>
      )}
    </Container>
  );
}
