import { Box, Container, Group, Paper, SegmentedControl, Select, Text, Title } from '@mantine/core';
import { type PublicBranch, formatCurrency } from '@restaurant/shared';
import { IconMapPin } from '@tabler/icons-react';
import { type Fulfilment, useCartStore } from '@/stores/cart.store';
import classes from './branch-banner.module.css';
import { DrinkIllustration } from './drink-illustration';

const SHOWCASE = ['Trà sữa matcha', 'Trà đào cam sả', 'Trà sữa trân châu'];

interface BranchBannerProps {
  branch: PublicBranch;
  branches: PublicBranch[];
}

function getStatus({ isOpen, isAcceptingOrders, openTime }: PublicBranch) {
  if (!isOpen) return { label: `Mở cửa lúc ${openTime}`, isActive: false };
  return isAcceptingOrders
    ? { label: 'Đang nhận đơn', isActive: true }
    : { label: 'Tạm ngừng nhận đơn', isActive: false };
}

function getDeliveryTerms({ deliveryFee, minDeliverySubtotal, freeDeliverySubtotal, deliveryArea }: PublicBranch) {
  return [
    `Phí giao ${formatCurrency(deliveryFee)}`,
    minDeliverySubtotal > 0 && `đơn từ ${formatCurrency(minDeliverySubtotal)}`,
    freeDeliverySubtotal !== null && `miễn phí từ ${formatCurrency(freeDeliverySubtotal)}`,
    deliveryArea && `giao tới ${deliveryArea}`,
  ]
    .filter(Boolean)
    .join(', ');
}

export function BranchBanner({ branch, branches }: BranchBannerProps) {
  const { selectBranch, setFulfilment } = useCartStore.getState();
  const fulfilment = useCartStore((state) => state.fulfilment);
  const status = getStatus(branch);
  return (
    <Box className={classes.banner}>
      <Container size="xl" className={classes.content}>
        <Box className={classes.intro}>
          <Title order={1} className={classes.title}>
            Hôm nay bạn uống gì?
          </Title>
          <Paper withBorder={false} className={classes.panel}>
            <Group gap="sm" align="stretch">
              <SegmentedControl
                aria-label="Hình thức nhận nước"
                size="md"
                className={classes.fulfilment}
                value={fulfilment}
                onChange={(value) => setFulfilment(value as Fulfilment)}
                data={[
                  { value: 'DELIVERY', label: 'Giao tận nơi' },
                  { value: 'PICKUP', label: 'Đến lấy' },
                ]}
              />
              <Select
                aria-label="Chi nhánh"
                size="md"
                className={classes.branch}
                leftSection={<IconMapPin size={18} />}
                data={branches.map(({ id, name }) => ({ value: String(id), label: name }))}
                value={String(branch.id)}
                onChange={(value) => value && selectBranch(Number(value))}
                allowDeselect={false}
              />
            </Group>
            <Text size="sm" mt="sm">
              <Text span inherit fw={700} c={status.isActive ? 'leaf.7' : 'guava.7'}>
                {status.label}.
              </Text>{' '}
              {fulfilment === 'DELIVERY' ? getDeliveryTerms(branch) : `${branch.address}, mở đến ${branch.closeTime}`}
            </Text>
          </Paper>
        </Box>
        <Box className={classes.showcase} aria-hidden>
          {SHOWCASE.map((name) => (
            <div key={name} className={classes.drink}>
              <DrinkIllustration name={name} hasBackground={false} />
            </div>
          ))}
        </Box>
      </Container>
    </Box>
  );
}
