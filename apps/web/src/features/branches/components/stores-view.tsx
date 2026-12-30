'use client';

import { Badge, Button, Container, Group, Text, Title } from '@mantine/core';
import { type PublicBranch, formatCurrency } from '@restaurant/shared';
import { IconClock, IconMapPin, IconMotorbike, IconPhone } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';
import { Mascot } from '@/components/brand/mascot';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { ROUTES } from '@/config/routes';
import { useCartStore } from '@/stores/cart.store';
import { usePublicBranches } from '../hooks/use-branches';
import classes from './stores-view.module.css';

const ICON = { size: 18, stroke: 1.8 };

const getMapUrl = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

function getStatus({ isOpen, isAcceptingOrders }: PublicBranch) {
  if (!isOpen) return { label: 'Đã đóng cửa', color: 'gray' };
  return isAcceptingOrders ? { label: 'Đang mở cửa', color: 'leaf' } : { label: 'Tạm ngừng nhận đơn', color: 'guava' };
}

function getDeliveryTerms({ deliveryFee, freeDeliverySubtotal, deliveryArea }: PublicBranch) {
  return [
    `Phí giao ${formatCurrency(deliveryFee)}`,
    freeDeliverySubtotal !== null && `miễn phí cho đơn từ ${formatCurrency(freeDeliverySubtotal)}`,
    deliveryArea && `giao tới ${deliveryArea}`,
  ]
    .filter(Boolean)
    .join(', ');
}

function StoreCard({ branch, onOrder }: { branch: PublicBranch; onOrder: () => void }) {
  const status = getStatus(branch);
  return (
    <article className={classes.card}>
      <Group justify="space-between" wrap="nowrap" align="flex-start">
        <Title order={2} fz={22} lh={1.25}>
          {branch.name}
        </Title>
        <Badge color={status.color} style={{ flex: 'none' }}>
          {status.label}
        </Badge>
      </Group>
      <ul className={classes.facts}>
        <li>
          <IconMapPin {...ICON} />
          <span>{branch.address}</span>
        </li>
        <li>
          <IconClock {...ICON} />
          <span>
            Mở cửa {branch.openTime} đến {branch.closeTime} mỗi ngày
          </span>
        </li>
        <li>
          <IconPhone {...ICON} />
          <a href={`tel:${branch.phone}`}>{branch.phone}</a>
        </li>
        <li>
          <IconMotorbike {...ICON} />
          <span>{getDeliveryTerms(branch)}</span>
        </li>
      </ul>
      <Group gap="sm" mt="auto">
        <Button flex={1} onClick={onOrder}>
          Đặt nước ở đây
        </Button>
        <Button
          component="a"
          href={getMapUrl(branch.address)}
          target="_blank"
          rel="noreferrer"
          variant="light"
          flex={1}
        >
          Chỉ đường
        </Button>
      </Group>
    </article>
  );
}

export function StoresView() {
  const router = useRouter();
  const query = usePublicBranches();
  const selectBranch = useCartStore((state) => state.selectBranch);

  const order = (branchId: number) => {
    selectBranch(branchId);
    router.push(ROUTES.home);
  };

  return (
    <>
      <section className={classes.hero}>
        <Container size="xl" className={classes.heroContent}>
          <div>
            <Title order={1} fz={{ base: 30, sm: 42 }} lh={1.15}>
              Hệ thống cửa hàng
            </Title>
            <Text fz={17} mt={8} maw={520}>
              Ghé quầy lấy nước hoặc chọn chi nhánh gần bạn nhất để được giao nhanh qua Grab và Xanh SM.
            </Text>
          </div>
          <Mascot size={150} />
        </Container>
      </section>
      <Container size="xl" py="xl">
        <QueryState query={query}>
          {(branches) =>
            branches.length === 0 ? (
              <EmptyState title="Cửa hàng chưa mở chi nhánh nào" />
            ) : (
              <div className={classes.grid}>
                {branches.map((branch) => (
                  <StoreCard key={branch.id} branch={branch} onOrder={() => order(branch.id)} />
                ))}
              </div>
            )
          }
        </QueryState>
      </Container>
    </>
  );
}
