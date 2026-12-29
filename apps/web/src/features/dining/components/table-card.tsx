import { Group, Text, UnstyledButton } from '@mantine/core';
import { type FloorTable, diffMinutes, formatCurrency, formatMinutes } from '@restaurant/shared';
import { formatTime } from '@/lib/format-date';
import classes from './table-card.module.css';

interface TableCardProps {
  table: FloorTable;
  now: number;
  onSelect: (table: FloorTable) => void;
}

export function TableCard({ table, now, onSelect }: TableCardProps) {
  const { name, seats, visit, nextReservation } = table;
  const state = visit ? 'occupied' : nextReservation ? 'reserved' : 'free';
  return (
    <UnstyledButton className={classes.card} data-state={state} onClick={() => onSelect(table)}>
      <Group justify="space-between" wrap="nowrap">
        <Text fw={800} fz={18}>
          {name}
        </Text>
        <Text size="xs" c="dimmed">
          {visit ? `${visit.guests}/${seats}` : seats} ghế
        </Text>
      </Group>
      {visit ? (
        <>
          <Text size="sm" fw={600}>
            {formatCurrency(visit.unpaidAmount || visit.total)}
          </Text>
          <Text size="xs">
            {visit.orderCount === 0
              ? 'Chưa gọi món'
              : visit.unpaidAmount > 0
                ? visit.cookingCount > 0
                  ? `Đang pha ${visit.cookingCount} lượt`
                  : 'Chờ thanh toán'
                : 'Đã thanh toán'}
          </Text>
          <Text size="xs" c="dimmed">
            Ngồi {formatMinutes(Math.max(diffMinutes(new Date(visit.openedAt), new Date(now)), 0))}
            {visit.customerName && `, ${visit.customerName}`}
          </Text>
        </>
      ) : (
        <Text size="sm" c={nextReservation ? 'orange.9' : 'dimmed'}>
          {nextReservation ? `${formatTime(nextReservation.startsAt)}, ${nextReservation.customerName}` : 'Bàn trống'}
        </Text>
      )}
    </UnstyledButton>
  );
}
