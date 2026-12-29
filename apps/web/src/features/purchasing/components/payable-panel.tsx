import { Badge, Group, SegmentedControl, SimpleGrid } from '@mantine/core';
import { type SupplierInvoice, formatCurrency } from '@restaurant/shared';
import { useState } from 'react';
import { type Column, DataTable } from '@/components/ui/data-table';
import { TwoLineText } from '@/components/ui/two-line-text';
import { StatCard } from '@/components/ui/stat-card';
import { useListParams } from '@/hooks/use-list-params';
import { formatDay } from '@/lib/format-date';
import { useInvoices, usePayableSummary } from '../hooks/use-purchasing';
import { InvoicePaymentModal } from './invoice-payment-modal';
import { SupplierSelect } from './supplier-select';

const columns: Column<SupplierInvoice>[] = [
  {
    header: 'Nhà cung cấp',
    render: ({ supplier, invoiceNo, receiptCode }) => (
      <TwoLineText title={supplier.name} description={invoiceNo ? `${invoiceNo}, ${receiptCode}` : receiptCode} />
    ),
  },
  { header: 'Ngày nhận', render: ({ issuedOn }) => formatDay(issuedOn) },
  {
    header: 'Hạn trả',
    render: ({ dueOn, isOverdue }) => (
      <Group gap="xs">
        {formatDay(dueOn)}
        {isOverdue && <Badge color="red">Quá hạn</Badge>}
      </Group>
    ),
  },
  { header: 'Phải trả', align: 'right', render: ({ amount }) => formatCurrency(amount) },
  { header: 'Đã trả', align: 'right', render: ({ paidAmount }) => formatCurrency(paidAmount) },
  { header: 'Còn nợ', align: 'right', render: ({ amount, paidAmount }) => formatCurrency(amount - paidAmount) },
];

interface PayableFilters {
  supplierId?: number;
  isUnpaid?: boolean;
}

export function PayablePanel() {
  const { params, filters, updateFilters, setPage } = useListParams<PayableFilters>({ isUnpaid: true });
  const query = useInvoices(params);
  const { data: summary } = usePayableSummary();
  const [selected, setSelected] = useState<SupplierInvoice | null>(null);
  return (
    <>
      {summary && (
        <SimpleGrid cols={{ base: 1, sm: 3 }} mb="md">
          <StatCard label="Tổng công nợ" value={formatCurrency(summary.outstandingAmount)} />
          <StatCard label="Đã quá hạn" value={formatCurrency(summary.overdueAmount)} />
          <StatCard label="Đến hạn trong 7 ngày" value={formatCurrency(summary.dueSoonAmount)} />
        </SimpleGrid>
      )}
      <Group mb="md">
        <SegmentedControl
          aria-label="Lọc công nợ"
          value={filters.isUnpaid ? 'unpaid' : 'all'}
          onChange={(value) => updateFilters({ isUnpaid: value === 'unpaid' || undefined })}
          data={[
            { value: 'unpaid', label: 'Còn nợ' },
            { value: 'all', label: 'Tất cả' },
          ]}
        />
        <SupplierSelect
          aria-label="Nhà cung cấp"
          placeholder="Mọi nhà cung cấp"
          clearable
          value={filters.supplierId ? String(filters.supplierId) : null}
          onChange={(value) => updateFilters({ supplierId: value ? Number(value) : undefined })}
        />
      </Group>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Không có công nợ"
        minWidth={860}
        onRowClick={setSelected}
        onPageChange={setPage}
      />
      {selected && <InvoicePaymentModal invoice={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
