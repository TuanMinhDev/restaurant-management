import { Badge, Button, Paper, Switch } from '@mantine/core';
import { type BranchProduct, PERMISSIONS, formatCurrency } from '@restaurant/shared';
import { useState } from 'react';
import { type Column, DataRows } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { FilterBar } from '@/components/ui/filter-bar';
import { useBranchProducts, useSetAvailability } from '../hooks/use-menu';
import { BranchPriceModal } from './branch-price-modal';

function BranchProductTable({ branchId }: { branchId: number }) {
  const { can } = usePermissions();
  const query = useBranchProducts(branchId);
  const setAvailability = useSetAvailability(branchId);
  const [pricing, setPricing] = useState<BranchProduct | null>(null);

  const columns: Column<BranchProduct>[] = [
    { header: 'Món', render: ({ name }) => name },
    { header: 'Danh mục', render: ({ categoryName }) => categoryName },
    {
      header: 'Giá đang bán',
      align: 'right',
      render: ({ basePrice, branchPrice }) => formatCurrency(branchPrice ?? basePrice),
    },
    {
      header: 'Loại giá',
      render: ({ branchPrice }) =>
        branchPrice === null ? (
          'Giá chung'
        ) : (
          <Badge color="turmeric" c="turmeric.9">
            Giá riêng
          </Badge>
        ),
    },
    {
      header: 'Tình trạng',
      render: ({ productId, name, isAvailable }) => (
        <Switch
          checked={isAvailable}
          disabled={!can(PERMISSIONS.MENU_AVAILABILITY) || setAvailability.isPending}
          label={isAvailable ? 'Còn món' : 'Hết món'}
          aria-label={`Tình trạng ${name}`}
          onChange={(event) => setAvailability.mutate({ productId, isAvailable: event.currentTarget.checked })}
        />
      ),
    },
    {
      header: '',
      align: 'right',
      render: (product) =>
        can(PERMISSIONS.MENU_BRANCH_PRICE) && (
          <Button size="compact-sm" variant="subtle" onClick={() => setPricing(product)}>
            Đổi giá
          </Button>
        ),
    },
  ];

  return (
    <Paper>
      <QueryState query={query}>
        {(products) => (
          <DataRows
            rows={products}
            columns={columns}
            getRowId={({ productId }) => productId}
            emptyText="Chưa có món đang bán"
          />
        )}
      </QueryState>
      {pricing && <BranchPriceModal branchId={branchId} product={pricing} onClose={() => setPricing(null)} />}
    </Paper>
  );
}

export function BranchProductPanel() {
  const { requiredBranch } = useWorkBranch();
  return (
    <>
      <FilterBar>
        <WorkBranchSelect />
      </FilterBar>
      {requiredBranch ? (
        <BranchProductTable branchId={requiredBranch.id} />
      ) : (
        <EmptyState title="Bạn chưa được gán chi nhánh" />
      )}
    </>
  );
}
