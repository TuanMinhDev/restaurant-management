import { Checkbox, Paper, SimpleGrid } from '@mantine/core';
import { type TransferPayment, formatCurrency, getStoreDate } from '@restaurant/shared';
import { useState } from 'react';
import { type Column, DataRows } from '@/components/ui/data-table';
import { DateInput } from '@/components/ui/date-input';
import { QueryState } from '@/components/ui/query-state';
import { StatCard } from '@/components/ui/stat-card';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useServiceMutation } from '@/features/service/hooks/use-service-mutation';
import { formatTime } from '@/lib/format-date';
import { FilterBar } from '@/components/ui/filter-bar';
import { cashierApi } from '../api/cashier.api';
import { useTransfers } from '../hooks/use-cashier';

const getSignedAmount = ({ kind, amount }: TransferPayment) => (kind === 'REFUND' ? -amount : amount);
const sum = (rows: TransferPayment[]) => rows.reduce((total, row) => total + getSignedAmount(row), 0);

export function TransferReconcilePanel({ branchId }: { branchId: number }) {
  const [date, setDate] = useState(getStoreDate);
  const query = useTransfers({ branchId, date });
  const reconcile = useServiceMutation({
    mutationFn: ({ id, isReconciled }: { id: number; isReconciled: boolean }) => cashierApi.reconcile(id, isReconciled),
  });
  const columns: Column<TransferPayment>[] = [
    {
      header: 'Đơn',
      render: ({ orderCode, customerName }) => <TwoLineText title={orderCode} description={customerName} />,
    },
    {
      header: 'Nhận lúc',
      render: ({ createdAt, receivedBy }) => (
        <TwoLineText title={formatTime(createdAt)} description={`${receivedBy} ghi`} />
      ),
    },
    { header: 'Mã giao dịch', render: ({ reference }) => reference ?? 'Không có' },
    { header: 'Số tiền', align: 'right', render: (row) => formatCurrency(getSignedAmount(row)) },
    {
      header: 'Đã thấy trong sao kê',
      render: ({ id, reconciledAt, reconciledBy }) => (
        <Checkbox
          label={reconciledBy ?? 'Chưa đối soát'}
          checked={reconciledAt !== null}
          disabled={reconcile.isPending}
          onChange={(event) => reconcile.mutate({ id, isReconciled: event.currentTarget.checked })}
        />
      ),
    },
  ];
  return (
    <>
      <FilterBar>
        <DateInput
          aria-label="Ngày"
          value={date}
          maxDate={getStoreDate()}
          onChange={(value) => value && setDate(value)}
        />
      </FilterBar>
      <QueryState query={query}>
        {(transfers) => {
          const waiting = transfers.filter(({ reconciledAt }) => !reconciledAt);
          return (
            <>
              <SimpleGrid cols={{ base: 1, xs: 3 }} mb="md">
                <StatCard label="Tổng chuyển khoản" value={formatCurrency(sum(transfers))} />
                <StatCard label="Đã khớp sao kê" value={formatCurrency(sum(transfers) - sum(waiting))} />
                <StatCard label="Chưa khớp" value={`${formatCurrency(sum(waiting))} (${waiting.length})`} />
              </SimpleGrid>
              <Paper>
                <DataRows
                  rows={transfers}
                  columns={columns}
                  getRowId={({ id }) => id}
                  emptyText="Ngày này không có chuyển khoản"
                />
              </Paper>
            </>
          );
        }}
      </QueryState>
    </>
  );
}
