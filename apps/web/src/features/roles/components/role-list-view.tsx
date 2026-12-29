'use client';

import { ActionIcon, Button, Paper } from '@mantine/core';
import { ROLES, type RoleDetail } from '@restaurant/shared';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { openConfirmModal } from '@/components/ui/confirm-modal';
import { type Column, DataRows } from '@/components/ui/data-table';
import { QueryState } from '@/components/ui/query-state';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { roleApi } from '../api/role.api';
import { roleKeys } from '../api/role.keys';
import { useRoles } from '../hooks/use-roles';
import { RoleFormModal } from './role-form-modal';

const FIXED_ROLES: string[] = [ROLES.ADMIN, ROLES.CUSTOMER];

export function RoleListView() {
  const query = useRoles();
  const [editing, setEditing] = useState<RoleDetail | 'new' | null>(null);
  const remove = useApiMutation({
    mutationFn: roleApi.remove,
    invalidateKeys: [roleKeys.all],
    successMessage: 'Đã xóa vai trò',
  });

  const columns: Column<RoleDetail>[] = [
    { header: 'Vai trò', render: ({ name }) => name },
    { header: 'Mô tả', render: ({ description }) => description },
    { header: 'Số quyền', align: 'right', render: ({ permissions }) => permissions.length },
    { header: 'Số người', align: 'right', render: ({ userCount }) => userCount },
    {
      header: '',
      align: 'right',
      render: (role) => (
        <>
          {!FIXED_ROLES.includes(role.code) && (
            <Button size="compact-sm" variant="subtle" onClick={() => setEditing(role)}>
              Sửa quyền
            </Button>
          )}
          {!role.isSystem && role.userCount === 0 && (
            <ActionIcon
              variant="subtle"
              color="red"
              aria-label={`Xóa vai trò ${role.name}`}
              onClick={() =>
                openConfirmModal({
                  title: 'Xóa vai trò',
                  message: `Xóa vai trò "${role.name}"?`,
                  confirmLabel: 'Xóa',
                  isDanger: true,
                  onConfirm: () => remove.mutate(role.id),
                })
              }
            >
              <IconTrash size={16} />
            </ActionIcon>
          )}
        </>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Vai trò và quyền"
        description="Thay đổi quyền có hiệu lực ngay với những người đang đăng nhập."
        actions={
          <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
            Thêm vai trò
          </Button>
        }
      />
      <Paper>
        <QueryState query={query}>
          {(roles) => <DataRows rows={roles} columns={columns} getRowId={({ id }) => id} emptyText="Chưa có vai trò" />}
        </QueryState>
      </Paper>
      {editing && <RoleFormModal role={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}
