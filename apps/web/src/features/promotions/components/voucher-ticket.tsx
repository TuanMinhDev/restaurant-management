import { Text } from '@mantine/core';
import type { Voucher } from '@restaurant/shared';
import { IconCake, IconCup, IconTicket } from '@tabler/icons-react';
import type { ReactNode } from 'react';
import { formatDay } from '@/lib/format-date';
import { getVoucherSummary } from '../lib';
import classes from './voucher-ticket.module.css';

const GIFT_ICONS = [
  { prefix: 'SN', icon: IconCake },
  { prefix: 'COC', icon: IconCup },
];

export function VoucherTicket({ voucher, action }: { voucher: Voucher; action?: ReactNode }) {
  const Icon = GIFT_ICONS.find(({ prefix }) => voucher.code.startsWith(prefix))?.icon ?? IconTicket;
  return (
    <div className={classes.ticket}>
      <span className={classes.stub}>
        <Icon size={24} stroke={1.75} />
      </span>
      <div className={classes.info}>
        <Text fw={600} size="sm" lh={1.35}>
          {getVoucherSummary(voucher)}
        </Text>
        <Text size="xs" c="dimmed">
          {voucher.name}
        </Text>
        <Text size="xs" c="dimmed">
          Mã {voucher.code}, hạn {formatDay(voucher.endsOn)}
        </Text>
      </div>
      {action}
    </div>
  );
}
