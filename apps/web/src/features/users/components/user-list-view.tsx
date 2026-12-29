'use client';

import { Badge, Button, Select } from '@mantine/core';
import { PERMISSIONS, type UserSummary } from '@restaurant/shared';
import { IconPlus } from '@tabler/icons-react';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { type Column, DataTable } from '@/components/ui/data-table';
import { SearchInput } from '@/components/ui/search-input';
import { useCurrentUser, usePermissions } from '@/features/auth/hooks/use-auth';
import { useRoleOptions } from '@/features/roles/hooks/use-roles';
import { useListParams } from '@/hooks/use-list-params';
import { FilterBar } from '@/components/ui/filter-bar';
import { useUsers } from '../hooks/use-users';
import { ResetPasswordModal } from './reset-password-modal';
import { UserFormModal } from './user-form-modal';
import { UserRowMenu } from './user-row-menu';

interface UserFilters {
  search?: string;
  roleId?: number;
}

const INITIAL_FILTERS: UserFilters = {};

const joinNames = (items: { name: string }[]) => items.map(({ name }) => name).join(', ');

export function UserListView() {
  const { can } = usePermissions();
  const { data: currentUser } = useCurrentUser();
  const { data: roles = [] } = useRoleOptions();
  const { params, filters, updateFilters, setPage } = useListParams(INITIAL_FILTERS);
  const query = useUsers(params);
  const [editing, setEditing] = useState<UserSummary | 'new' | null>(null);
  const [resetting, setResetting] = useState<UserSummary | null>(null);
  const canManage = can(PERMISSIONS.USER_MANAGE);

  const columns: Column<UserSummary>[] = [
    { header: 'Họ tên', render: ({ fullName }) => fullName },
    { header: 'Số điện thoại', render: ({ phone }) => phone },
    { header: 'Vai trò', render: (user) => joinNames(user.roles) },
    { header: 'Chi nhánh', render: (user) => joinNames(user.branches) },
    {
      header: 'Trạng thái',
      render: ({ status }) =>
        status === 'ACTIVE' ? <Badge>Đang hoạt động</Badge> : <Badge color="red">Đã khóa</Badge>,
    },
    {
      header: '',
      align: 'right',
      render: (user) =>
        canManage && (
          <UserRowMenu
            user={user}
            isSelf={user.id === currentUser?.id}
            onEdit={() => setEditing(user)}
            onResetPassword={() => setResetting(user)}
          />
        ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Tài khoản"
        actions={
          canManage && (
            <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
              Thêm tài khoản
            </Button>
          )
        }
      />
      <FilterBar>
        <SearchInput placeholder="Tên hoặc số điện thoại" onSearch={(search) => updateFilters({ search })} />
        <Select
          aria-label="Vai trò"
          placeholder="Mọi vai trò"
          clearable
          data={roles.map(({ id, name }) => ({ value: String(id), label: name }))}
          value={filters.roleId ? String(filters.roleId) : null}
          onChange={(value) => updateFilters({ roleId: value ? Number(value) : undefined })}
        />
      </FilterBar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Không có tài khoản phù hợp"
        onPageChange={setPage}
      />
      {editing && <UserFormModal user={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      {resetting && <ResetPasswordModal user={resetting} onClose={() => setResetting(null)} />}
    </>
  );
}
