import { Group, Text } from '@mantine/core';
import { FREE_CUP_VALUE, STAMPS_PER_FREE_CUP, formatCurrency } from '@restaurant/shared';
import { IconCup, IconGift } from '@tabler/icons-react';
import type { CSSProperties } from 'react';
import classes from './stamp-card.module.css';

const STAGGER_MS = 55;

export function StampCard({ stamps }: { stamps: number }) {
  return (
    <div className={classes.card}>
      <Group justify="space-between" align="flex-start" wrap="nowrap">
        <div>
          <Text ff="heading" fw={700} fz={20} lh={1.2}>
            Thẻ tích cốc
          </Text>
          <Text size="sm" mt={4}>
            Mua đủ {STAMPS_PER_FREE_CUP} cốc, tặng 1 cốc đến {formatCurrency(FREE_CUP_VALUE)}
          </Text>
        </div>
        <Text ff="heading" fw={700} fz={28} lh={1}>
          {stamps}/{STAMPS_PER_FREE_CUP}
        </Text>
      </Group>
      <div className={classes.slots} role="img" aria-label={`Đã tích ${stamps} trên ${STAMPS_PER_FREE_CUP} cốc`}>
        {Array.from({ length: STAMPS_PER_FREE_CUP }, (_, index) => (
          <span
            key={index}
            className={classes.slot}
            data-filled={index < stamps || undefined}
            style={{ '--delay': `${index * STAGGER_MS}ms` } as CSSProperties}
          >
            {index === STAMPS_PER_FREE_CUP - 1 ? <IconGift size={20} /> : <IconCup size={20} />}
          </span>
        ))}
      </div>
      <Text size="sm">
        Còn {STAMPS_PER_FREE_CUP - stamps} cốc nữa là có quà. Cốc được tính khi đơn hoàn thành, bánh không tính.
      </Text>
    </div>
  );
}
