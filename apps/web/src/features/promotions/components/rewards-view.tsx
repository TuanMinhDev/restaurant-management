'use client';

import { Alert, Anchor, Container, Group, Progress, Stack, Text } from '@mantine/core';
import { IconCake } from '@tabler/icons-react';
import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import {
  BIRTHDAY_GIFT,
  type LoyaltySummary,
  POINT_VALUE,
  SPEND_PER_POINT,
  TIER_RULES,
  formatCurrency,
} from '@restaurant/shared';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { Section } from '@/components/ui/section';
import { TierBadge } from '@/features/customers/components/tier-badge';
import { useMyLoyalty, useMyVouchers } from '../hooks/use-promotions';
import { LoyaltyHistory } from './loyalty-history';
import { StampCard } from './stamp-card';
import { VoucherTicket } from './voucher-ticket';

function TierProgress({ tier, nextTier, yearlySpend, amountToNextTier }: LoyaltySummary) {
  if (!nextTier) return <Text size="sm">Bạn đang ở hạng cao nhất.</Text>;
  const start = TIER_RULES[tier].minSpend;
  const range = TIER_RULES[nextTier].minSpend - start;
  return (
    <Stack gap={6}>
      <Progress
        value={Math.min(Math.max(((yearlySpend - start) / range) * 100, 0), 100)}
        aria-label={`Tiến độ lên hạng ${TIER_RULES[nextTier].label}`}
      />
      <Text size="sm" c="dimmed">
        Mua thêm {formatCurrency(amountToNextTier)} để lên hạng {TIER_RULES[nextTier].label}. Tính theo chi tiêu trong
        một năm gần nhất.
      </Text>
    </Stack>
  );
}

export function RewardsView() {
  const loyalty = useMyLoyalty();
  const vouchers = useMyVouchers();
  const { data: user } = useCurrentUser();
  return (
    <Container size="sm" py="xl">
      <PageHeader title="Điểm và ưu đãi" />
      <QueryState query={loyalty}>
        {(summary) => (
          <Stack>
            <StampCard stamps={summary.stamps} />
            {user && !user.birthday && (
              <Alert icon={<IconCake size={20} />} title="Nhận quà sinh nhật">
                Thêm ngày sinh trong mục{' '}
                <Anchor component={Link} href={ROUTES.account} inherit fw={600}>
                  Tài khoản
                </Anchor>{' '}
                để mỗi năm nhận mã giảm {BIRTHDAY_GIFT.percent}%, tối đa {formatCurrency(BIRTHDAY_GIFT.maxDiscount)},
                dùng trong tháng sinh nhật.
              </Alert>
            )}
            <Section title="Điểm của bạn" actions={<TierBadge status={summary.tier} />}>
              <Stack gap="sm">
                <Group align="baseline" gap={6}>
                  <Text fz={32} fw={800} lh={1}>
                    {summary.points}
                  </Text>
                  <Text size="sm">điểm, trừ được {formatCurrency(summary.points * POINT_VALUE)}</Text>
                </Group>
                <TierProgress {...summary} />
                <Text size="sm" c="dimmed">
                  Mỗi {formatCurrency(SPEND_PER_POINT)} tiền món được 1 điểm, hạng {TIER_RULES[summary.tier].label} nhân{' '}
                  {String(TIER_RULES[summary.tier].pointRate).replace('.', ',')}. Dùng điểm khi đặt món.
                </Text>
              </Stack>
            </Section>
            <Section title="Mã giảm giá của bạn">
              <QueryState query={vouchers}>
                {(items) =>
                  items.length === 0 ? (
                    <EmptyState title="Chưa có mã giảm giá" />
                  ) : (
                    <Stack gap="sm">
                      {items.map((voucher) => (
                        <VoucherTicket key={voucher.id} voucher={voucher} />
                      ))}
                    </Stack>
                  )
                }
              </QueryState>
            </Section>
            <Section title="Lịch sử điểm">
              <LoyaltyHistory entries={summary.history} />
            </Section>
          </Stack>
        )}
      </QueryState>
    </Container>
  );
}
