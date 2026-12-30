import { ActionIcon, Badge, Box, Button, Group, Select } from '@mantine/core';
import { PRODUCT_LABEL_NAMES, type Product, formatCurrency } from '@restaurant/shared';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import { useState } from 'react';
import { openConfirmModal } from '@/components/ui/confirm-modal';
import { type Column, DataTable } from '@/components/ui/data-table';
import { SearchInput } from '@/components/ui/search-input';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { useListParams } from '@/hooks/use-list-params';
import { FilterBar } from '@/components/ui/filter-bar';
import { menuApi } from '../api/menu.api';
import { menuKeys } from '../api/menu.keys';
import { useCategories, useProducts } from '../hooks/use-menu';
import { PriceHistoryModal } from './price-history-modal';
import { ProductFormModal } from './product-form-modal';
import { ProductImage } from './product-image';
import classes from './product-panel.module.css';

interface ProductFilters {
  search?: string;
  categoryId?: number;
}

const INITIAL_FILTERS: ProductFilters = {};

export function ProductPanel({ canManage }: { canManage: boolean }) {
  const { params, filters, updateFilters, setPage } = useListParams(INITIAL_FILTERS);
  const query = useProducts(params);
  const { data: categories = [] } = useCategories();
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [historyOf, setHistoryOf] = useState<Product | null>(null);
  const remove = useApiMutation({
    mutationFn: menuApi.deleteProduct,
    invalidateKeys: [menuKeys.all],
    successMessage: 'Đã xóa món và ảnh của món',
  });

  const columns: Column<Product>[] = [
    {
      header: 'Món',
      render: ({ name, imageUrl }) => (
        <Group gap="sm" wrap="nowrap">
          <Box w={44} h={44} className={classes.thumbnail}>
            <ProductImage imageUrl={imageUrl} />
          </Box>
          {name}
        </Group>
      ),
    },
    { header: 'Danh mục', render: ({ categoryName }) => categoryName },
    { header: 'Giá chung', align: 'right', render: ({ basePrice }) => formatCurrency(basePrice) },
    {
      header: 'Nhãn',
      render: ({ label }) =>
        label && (
          <Badge color="turmeric" c="turmeric.9">
            {PRODUCT_LABEL_NAMES[label]}
          </Badge>
        ),
    },
    {
      header: 'Trạng thái',
      render: ({ status }) => (status === 'ACTIVE' ? <Badge>Đang bán</Badge> : <Badge color="gray">Đang ẩn</Badge>),
    },
    {
      header: '',
      align: 'right',
      render: (product) => (
        <Group gap={4} justify="flex-end" wrap="nowrap">
          <Button
            size="compact-sm"
            variant="subtle"
            onClick={(event) => {
              event.stopPropagation();
              setHistoryOf(product);
            }}
          >
            Lịch sử giá
          </Button>
          {canManage && (
            <ActionIcon
              variant="subtle"
              color="red"
              aria-label={`Xóa món ${product.name}`}
              onClick={(event) => {
                event.stopPropagation();
                openConfirmModal({
                  title: 'Xóa món',
                  message: `Xóa món "${product.name}"? Ảnh của món trong kho ảnh cũng bị xóa. Món đã có đơn hoặc công thức thì không xóa được.`,
                  confirmLabel: 'Xóa',
                  isDanger: true,
                  onConfirm: () => remove.mutate(product.id),
                });
              }}
            >
              <IconTrash size={16} />
            </ActionIcon>
          )}
        </Group>
      ),
    },
  ];

  return (
    <>
      <FilterBar>
        <SearchInput placeholder="Tìm món" onSearch={(search) => updateFilters({ search })} />
        <Select
          aria-label="Danh mục"
          placeholder="Tất cả danh mục"
          clearable
          data={categories.map(({ id, name }) => ({ value: String(id), label: name }))}
          value={filters.categoryId ? String(filters.categoryId) : null}
          onChange={(value) => updateFilters({ categoryId: value ? Number(value) : undefined })}
        />
        {canManage && (
          <Button ml="auto" leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
            Thêm món
          </Button>
        )}
      </FilterBar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Không có món phù hợp"
        onRowClick={canManage ? setEditing : undefined}
        onPageChange={setPage}
      />
      {editing && <ProductFormModal product={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      {historyOf && <PriceHistoryModal product={historyOf} onClose={() => setHistoryOf(null)} />}
    </>
  );
}
