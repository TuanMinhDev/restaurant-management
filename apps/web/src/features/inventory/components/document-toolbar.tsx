import { Group } from '@mantine/core';
import { PERMISSIONS } from '@restaurant/shared';
import type { ReactNode } from 'react';
import { AddButton } from '@/components/ui/add-button';
import { usePermissions } from '@/features/auth/hooks/use-auth';

interface DocumentToolbarProps {
  children: ReactNode;
  addLabel: string;
  onAdd: () => void;
}

export function DocumentToolbar({ children, addLabel, onAdd }: DocumentToolbarProps) {
  const canManage = usePermissions().can(PERMISSIONS.INVENTORY_MANAGE);
  return (
    <Group mb="md">
      {children}
      {canManage && (
        <AddButton ml="auto" onClick={onAdd}>
          {addLabel}
        </AddButton>
      )}
    </Group>
  );
}
