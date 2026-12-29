'use client';

import { Badge, Button, Paper, Stack, Switch, Text } from '@mantine/core';
import { type Branch, PERMISSIONS, formatCurrency } from '@restaurant/shared';
import { IconPlus } from '@tabler/icons-react';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { type Column, DataRows } from '@/components/ui/data-table';
import { QueryState } from '@/components/ui/query-state';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { branchApi } from '../api/branch.api';
import { branchKeys } from '../api/branch.keys';
import { useBranches } from '../hooks/use-branches';
import { BranchFormModal } from './branch-form-modal';

export function BranchListView() {
  const query = useBranches();
  const { can } = usePermissions();
  const [editing, setEditing] = useState<Branch | 'new' | null>(null);
  const canManage = can(PERMISSIONS.BRANCH_MANAGE);
  const toggle = useApiMutation({
    mutationFn: ({ id, isAcceptingOrders }: Pick<Branch, 'id' | 'isAcceptingOrders'>) =>
      branchApi.setAcceptingOrders(id, isAcceptingOrders),
    invalidateKeys: [branchKeys.all],
  });

  const columns: Column<Branch>[] = [
    {
      header: 'Chi nhánh',
      render: ({ name, address }) => (
        <Stack gap={0}>
          <Text size="sm" fw={600}>
            {name}
          </Text>
          <Text size="xs" c="dimmed">
            {address}
          </Text>
        </Stack>
      ),
    },
    { header: 'Mã', render: ({ code }) => code },
    { header: 'Điện thoại', render: ({ phone }) => phone },
    { header: 'Giờ mở cửa', render: ({ openTime, closeTime }) => `${openTime} - ${closeTime}` },
    { header: 'Phí giao', align: 'right', render: ({ deliveryFee }) => formatCurrency(deliveryFee) },
    {
      header: 'Nhận đơn',
      render: ({ id, name, status, isAcceptingOrders }) =>
        status === 'INACTIVE' ? (
          <Badge color="gray">Ngừng hoạt động</Badge>
        ) : (
          <Switch
            checked={isAcceptingOrders}
            disabled={!can(PERMISSIONS.BRANCH_TOGGLE_ORDERS) || toggle.isPending}
            label={isAcceptingOrders ? 'Đang nhận' : 'Tạm ngừng'}
            aria-label={`Nhận đơn tại ${name}`}
            onClick={(event) => event.stopPropagation()}
            onChange={(event) => toggle.mutate({ id, isAcceptingOrders: event.currentTarget.checked })}
          />
        ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Chi nhánh"
        actions={
          canManage && (
            <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
              Thêm chi nhánh
            </Button>
          )
        }
      />
      <Paper>
        <QueryState query={query}>
          {(branches) => (
            <DataRows
              rows={branches}
              columns={columns}
              getRowId={({ id }) => id}
              emptyText="Chưa có chi nhánh"
              onRowClick={canManage ? setEditing : undefined}
            />
          )}
        </QueryState>
      </Paper>
      {editing && <BranchFormModal branch={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}
