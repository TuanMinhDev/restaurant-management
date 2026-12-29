import { ActionIcon, Badge, Button, Group, Paper } from '@mantine/core';
import type { Category } from '@restaurant/shared';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import { useState } from 'react';
import { openConfirmModal } from '@/components/ui/confirm-modal';
import { type Column, DataRows } from '@/components/ui/data-table';
import { QueryState } from '@/components/ui/query-state';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { menuApi } from '../api/menu.api';
import { menuKeys } from '../api/menu.keys';
import { useCategories } from '../hooks/use-menu';
import { CategoryFormModal } from './category-form-modal';

export function CategoryPanel({ canManage }: { canManage: boolean }) {
  const query = useCategories();
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const remove = useApiMutation({
    mutationFn: menuApi.deleteCategory,
    invalidateKeys: [menuKeys.all],
    successMessage: 'Đã xóa danh mục',
  });

  const columns: Column<Category>[] = [
    { header: 'Tên', render: ({ name }) => name },
    { header: 'Thứ tự', render: ({ sortOrder }) => sortOrder },
    { header: 'Số món', render: ({ productCount }) => productCount },
    {
      header: 'Trạng thái',
      render: ({ isActive }) => <Badge color={isActive ? 'leaf' : 'gray'}>{isActive ? 'Đang hiện' : 'Đang ẩn'}</Badge>,
    },
    {
      header: '',
      align: 'right',
      render: ({ id, name, productCount }) =>
        canManage &&
        productCount === 0 && (
          <ActionIcon
            variant="subtle"
            color="red"
            aria-label={`Xóa danh mục ${name}`}
            onClick={(event) => {
              event.stopPropagation();
              openConfirmModal({
                title: 'Xóa danh mục',
                message: `Xóa danh mục "${name}"?`,
                confirmLabel: 'Xóa',
                isDanger: true,
                onConfirm: () => remove.mutate(id),
              });
            }}
          >
            <IconTrash size={16} />
          </ActionIcon>
        ),
    },
  ];

  return (
    <>
      {canManage && (
        <Group justify="flex-end" mb="md">
          <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
            Thêm danh mục
          </Button>
        </Group>
      )}
      <Paper>
        <QueryState query={query}>
          {(categories) => (
            <DataRows
              rows={categories}
              columns={columns}
              getRowId={({ id }) => id}
              emptyText="Chưa có danh mục"
              onRowClick={canManage ? setEditing : undefined}
            />
          )}
        </QueryState>
      </Paper>
      {editing && <CategoryFormModal category={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}
