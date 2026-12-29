import { Badge, Box, Container, Group, SegmentedControl, Select, Text, Title } from '@mantine/core';
import { type PublicBranch, formatCurrency } from '@restaurant/shared';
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
      <Container size="lg" className={classes.content}>
        <Box>
          <Title order={1} className={classes.title}>
            Hôm nay bạn uống gì?
          </Title>
          <Group align="flex-end" gap="md" mt="lg">
            <SegmentedControl
              aria-label="Hình thức nhận nước"
              size="md"
              value={fulfilment}
              onChange={(value) => setFulfilment(value as Fulfilment)}
              data={[
                { value: 'DELIVERY', label: 'Giao tận nơi' },
                { value: 'PICKUP', label: 'Đến lấy' },
              ]}
            />
            <Select
              label="Đặt từ"
              data={branches.map(({ id, name }) => ({ value: String(id), label: name }))}
              value={String(branch.id)}
              onChange={(value) => value && selectBranch(Number(value))}
              allowDeselect={false}
              w={{ base: '100%', xs: 240 }}
            />
          </Group>
          <Group gap="xs" mt="md" className={classes.details}>
            <Badge variant="filled" color={status.isActive ? 'turmeric.4' : 'gray.3'} c="leaf.9">
              {status.label}
            </Badge>
            <Text size="sm">
              {fulfilment === 'DELIVERY' ? getDeliveryTerms(branch) : `${branch.address}, mở đến ${branch.closeTime}`}
            </Text>
          </Group>
        </Box>
        <Box className={classes.showcase} aria-hidden>
          {SHOWCASE.map((name) => (
            <div key={name} className={classes.drink}>
              <DrinkIllustration name={name} />
            </div>
          ))}
        </Box>
      </Container>
    </Box>
  );
}
