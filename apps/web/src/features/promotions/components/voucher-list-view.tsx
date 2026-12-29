'use client';

import { Badge } from '@mantine/core';
import { type ManagedVoucher, formatCurrency, getStoreDate } from '@restaurant/shared';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { AddButton } from '@/components/ui/add-button';
import { type Column, DataTable } from '@/components/ui/data-table';
import { SearchInput } from '@/components/ui/search-input';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useListParams } from '@/hooks/use-list-params';
import { formatDay } from '@/lib/format-date';
import { FilterBar } from '@/components/ui/filter-bar';
import { useVouchers } from '../hooks/use-promotions';
import { getVoucherSummary } from '../lib';
import { VoucherFormModal } from './voucher-form-modal';

function VoucherStateBadge({ isActive, startsOn, endsOn, usageLimit, usedCount }: ManagedVoucher) {
  const today = getStoreDate();
  if (!isActive) return <Badge color="gray">Đã tắt</Badge>;
  if (endsOn < today) return <Badge color="gray">Hết hạn</Badge>;
  if (usageLimit !== null && usedCount >= usageLimit) return <Badge color="gray">Hết lượt</Badge>;
  if (startsOn > today) return <Badge color="turmeric">Sắp chạy</Badge>;
  return <Badge>Đang chạy</Badge>;
}

const columns: Column<ManagedVoucher>[] = [
  { header: 'Mã', render: ({ code, name }) => <TwoLineText title={code} description={name} /> },
  {
    header: 'Ưu đãi',
    render: (voucher) => (
      <TwoLineText
        title={getVoucherSummary(voucher)}
        description={voucher.customer ? `Tặng riêng ${voucher.customer.name}` : voucher.branch?.name}
      />
    ),
  },
  {
    header: 'Thời gian',
    render: ({ startsOn, endsOn }) => `${formatDay(startsOn)} đến ${formatDay(endsOn)}`,
  },
  {
    header: 'Đã dùng',
    align: 'right',
    render: ({ usedCount, usageLimit, discountTotal }) => (
      <TwoLineText
        title={usageLimit ? `${usedCount}/${usageLimit}` : usedCount}
        description={discountTotal > 0 && `Đã giảm ${formatCurrency(discountTotal)}`}
      />
    ),
  },
  { header: 'Trạng thái', render: (voucher) => <VoucherStateBadge {...voucher} /> },
];

export function VoucherListView() {
  const { params, updateFilters, setPage } = useListParams<{ search?: string }>({});
  const query = useVouchers(params);
  const [editing, setEditing] = useState<ManagedVoucher | 'new' | null>(null);
  return (
    <>
      <PageHeader
        title="Khuyến mãi"
        actions={<AddButton onClick={() => setEditing('new')}>Thêm mã giảm giá</AddButton>}
      />
      <FilterBar>
        <SearchInput placeholder="Mã, tên chương trình" w={260} onSearch={(search) => updateFilters({ search })} />
      </FilterBar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Chưa có mã giảm giá"
        minWidth={860}
        onRowClick={setEditing}
        onPageChange={setPage}
      />
      {editing && <VoucherFormModal voucher={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}
