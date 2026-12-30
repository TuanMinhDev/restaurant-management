import { Box, Container, Paper, SegmentedControl, Text, Title } from '@mantine/core';
import type { PublicBranch } from '@restaurant/shared';
import { BRAND } from '@/config/brand';
import { SelectedBranch } from '@/features/branches/components/selected-branch';
import { getDeliveryTerms } from '@/features/branches/lib/branch-status';
import { type Fulfilment, useCartStore } from '@/stores/cart.store';
import classes from './branch-banner.module.css';

interface BranchBannerProps {
  branch: PublicBranch;
}

export function BranchBanner({ branch }: BranchBannerProps) {
  const { setFulfilment } = useCartStore.getState();
  const fulfilment = useCartStore((state) => state.fulfilment);
  return (
    <Box className={classes.banner}>
      <Container size="xl" className={classes.content}>
        <Box className={classes.intro}>
          <Title order={1} className={classes.title}>
            Hôm nay bạn uống gì?
          </Title>
          <Text className={classes.tagline}>{BRAND.tagline}</Text>
          <Paper withBorder={false} className={classes.panel}>
            <SegmentedControl
              fullWidth
              aria-label="Hình thức nhận nước"
              size="md"
              value={fulfilment}
              onChange={(value) => setFulfilment(value as Fulfilment)}
              data={[
                { value: 'DELIVERY', label: 'Giao tận nơi' },
                { value: 'PICKUP', label: 'Đến lấy' },
              ]}
            />
            <Box mt="sm">
              <SelectedBranch branch={branch} canBrowseClosed />
            </Box>
            {fulfilment === 'DELIVERY' && (
              <Text size="sm" mt="sm" c="gray.7">
                {getDeliveryTerms(branch)}
              </Text>
            )}
          </Paper>
        </Box>
      </Container>
    </Box>
  );
}
