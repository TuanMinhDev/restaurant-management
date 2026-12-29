import { Badge, Button, Group, Select } from '@mantine/core';
import {
  INVENTORY_KIND_LABELS,
  type InventoryItem,
  type InventoryKind,
  PERMISSIONS,
  formatCurrency,
  formatQuantity,
} from '@restaurant/shared';
import { useState } from 'react';
import { AddButton } from '@/components/ui/add-button';
import { type Column, DataTable } from '@/components/ui/data-table';
import { FilterSelect } from '@/components/ui/filter-select';
import { SearchInput } from '@/components/ui/search-input';
import { TwoLineText } from '@/components/ui/two-line-text';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { useListParams } from '@/hooks/use-list-params';
import { toOptions } from '@/lib/to-options';
import { FilterBar } from '@/components/ui/filter-bar';
import { useInventoryCategories, useInventoryItems } from '../hooks/use-inventory';
import { CategoryListModal } from './category-list-modal';
import { ItemFormModal } from './item-form-modal';

interface ItemFilters {
  search?: string;
  categoryId?: number;
  kind?: InventoryKind;
}

const INITIAL_FILTERS: ItemFilters = {};

const columns: Column<InventoryItem>[] = [
  { header: 'Mặt hàng', render: ({ name, code }) => <TwoLineText title={name} description={code} /> },
  { header: 'Nhóm', render: ({ category }) => category.name },
  { header: 'Loại', render: ({ kind }) => INVENTORY_KIND_LABELS[kind] },
  {
    header: 'Đơn vị',
    render: ({ unit, units }) => (
      <TwoLineText
        title={unit}
        description={units.map(({ name, factor }) => `1 ${name} = ${formatQuantity(factor, unit)}`).join(', ')}
      />
    ),
  },
  {
    header: 'Giá tham khảo',
    align: 'right',
    render: ({ referenceCost, unit }) => `${formatCurrency(referenceCost)}/${unit}`,
  },
  { header: 'Nhà cung cấp', render: ({ defaultSupplier }) => defaultSupplier?.name ?? '-' },
  {
    header: 'Trạng thái',
    render: ({ isActive }) => (isActive ? <Badge>Đang dùng</Badge> : <Badge color="gray">Ngừng dùng</Badge>),
  },
];

export function ItemPanel() {
  const canEdit = usePermissions().can(PERMISSIONS.INVENTORY_CATALOG);
  const { params, filters, updateFilters, setPage } = useListParams(INITIAL_FILTERS);
  const query = useInventoryItems(params);
  const { data: categories = [] } = useInventoryCategories();
  const [editing, setEditing] = useState<InventoryItem | 'new' | null>(null);
  const [isEditingCategories, setIsEditingCategories] = useState(false);
  return (
    <>
      <FilterBar>
        <SearchInput placeholder="Tên hoặc mã hàng" onSearch={(search) => updateFilters({ search })} />
        <Select
          aria-label="Nhóm hàng"
          placeholder="Mọi nhóm hàng"
          clearable
          data={toOptions(categories)}
          value={filters.categoryId ? String(filters.categoryId) : null}
          onChange={(value) => updateFilters({ categoryId: value ? Number(value) : undefined })}
        />
        <FilterSelect
          label="Mọi loại"
          labels={INVENTORY_KIND_LABELS}
          value={filters.kind}
          onChange={(kind) => updateFilters({ kind })}
        />
        {canEdit && (
          <Group ml="auto">
            <Button variant="default" onClick={() => setIsEditingCategories(true)}>
              Nhóm hàng
            </Button>
            <AddButton onClick={() => setEditing('new')}>Thêm mặt hàng</AddButton>
          </Group>
        )}
      </FilterBar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Không có mặt hàng phù hợp"
        minWidth={940}
        onRowClick={canEdit ? setEditing : undefined}
        onPageChange={setPage}
      />
      {editing && <ItemFormModal item={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      {isEditingCategories && <CategoryListModal onClose={() => setIsEditingCategories(false)} />}
    </>
  );
}
