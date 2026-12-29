import { Button, Group, Paper, Stack } from '@mantine/core';
import { ANOMALY_KIND_LABELS } from '@restaurant/shared';
import Link from 'next/link';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useAnomalies } from '../hooks/use-insights';
import { AnomalySeverityBadge } from './insight-badges';

export function AnomalyPanel({ branchId }: { branchId: number }) {
  const query = useAnomalies(branchId);
  return (
    <QueryState query={query}>
      {(anomalies) =>
        anomalies.length === 0 ? (
          <EmptyState
            title="Không có gì bất thường"
            description="Hệ thống so 7 ngày gần nhất với trước đó về doanh thu, kho, hủy đơn, hoàn tiền, quỹ, pha chế, chấm công và đánh giá."
          />
        ) : (
          <Stack>
            {anomalies.map(({ kind, severity, detail, link }) => (
              <Paper key={`${kind}-${detail}`} p="md">
                <Group justify="space-between">
                  <Stack gap={6} flex={1} miw={220}>
                    <Group gap="xs">
                      <AnomalySeverityBadge status={severity} />
                    </Group>
                    <TwoLineText title={ANOMALY_KIND_LABELS[kind]} description={detail} />
                  </Stack>
                  <Button component={Link} href={link} variant="default" size="xs">
                    Xem chi tiết
                  </Button>
                </Group>
              </Paper>
            ))}
          </Stack>
        )
      }
    </QueryState>
  );
}
