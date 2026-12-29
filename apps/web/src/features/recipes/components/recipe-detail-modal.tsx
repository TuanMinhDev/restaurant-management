import { Button, Group, Modal, Select, Stack, Tabs, Text } from '@mantine/core';
import {
  PERMISSIONS,
  type RecipeDetail,
  type RecipeLine,
  formatCurrency,
  formatPercent,
  formatQuantity,
} from '@restaurant/shared';
import { useState } from 'react';
import { type Column, DataRows } from '@/components/ui/data-table';
import { QueryState } from '@/components/ui/query-state';
import { TwoLineText } from '@/components/ui/two-line-text';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { formatDateTime } from '@/lib/format-date';
import { useRecipe } from '../hooks/use-recipes';
import { RecipeFormModal } from './recipe-form-modal';
import { ServingCalculator } from './serving-calculator';

type RecipeRow = RecipeLine & { id: number };

const columns: Column<RecipeRow>[] = [
  {
    header: 'Nguyên liệu',
    render: ({ item, optionName }) => (
      <TwoLineText title={item.name} description={optionName && `Khi khách chọn ${optionName}`} />
    ),
  },
  { header: 'Định lượng', align: 'right', render: ({ item, quantity }) => formatQuantity(quantity, item.unit) },
  { header: 'Hao hụt', align: 'right', render: ({ wastePercent }) => formatPercent(wastePercent) },
  { header: 'Giá vốn', align: 'right', render: ({ cost }) => formatCurrency(cost) },
];

function RecipeSource({ recipe, onEdit }: { recipe: RecipeDetail; onEdit: () => void }) {
  const canEdit = usePermissions().can(PERMISSIONS.RECIPE_MANAGE);
  const [version, setVersion] = useState<number | null>(null);
  const shown = recipe.versions.find((item) => (version ? item.version === version : item.isCurrent));
  return (
    <Stack>
      {shown && (
        <>
          <Group justify="space-between" align="flex-end">
            <Text size="sm" c="dimmed">
              {shown.createdBy} lưu lúc {formatDateTime(shown.createdAt)}
              {shown.note && `, ${shown.note}`}
            </Text>
            <Select
              aria-label="Phiên bản"
              allowDeselect={false}
              data={recipe.versions.map((item) => ({
                value: String(item.version),
                label: item.isCurrent ? `Phiên bản ${item.version}, đang dùng` : `Phiên bản ${item.version}`,
              }))}
              value={String(shown.version)}
              onChange={(value) => setVersion(Number(value))}
            />
          </Group>
          <DataRows
            rows={shown.items.map((line, id) => ({ ...line, id }))}
            columns={columns}
            getRowId={({ id }) => id}
            emptyText="Công thức trống"
            minWidth={520}
          />
        </>
      )}
      {!shown && (
        <Text size="sm" c="dimmed">
          Món chưa có công thức nên pha món này không trừ kho và báo cáo chưa tính được giá vốn.
        </Text>
      )}
      {canEdit && (
        <Group justify="flex-end">
          <Button onClick={onEdit}>{shown ? 'Tạo phiên bản mới' : 'Nhập công thức'}</Button>
        </Group>
      )}
    </Stack>
  );
}

interface RecipeDetailModalProps {
  productId: number;
  onClose: () => void;
}

export function RecipeDetailModal({ productId, onClose }: RecipeDetailModalProps) {
  const query = useRecipe(productId);
  const [isEditing, setIsEditing] = useState(false);
  if (isEditing && query.data) return <RecipeFormModal recipe={query.data} onClose={() => setIsEditing(false)} />;
  return (
    <Modal opened onClose={onClose} title={query.data?.productName ?? 'Công thức'} size={1120}>
      <QueryState query={query}>
        {(recipe) => (
          <Tabs defaultValue={recipe.version ? 'serving' : 'source'}>
            <Tabs.List mb="lg">
              {recipe.version && <Tabs.Tab value="serving">Tính nhập, bán</Tabs.Tab>}
              <Tabs.Tab value="source">Định lượng gốc</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="serving">
              <ServingCalculator recipe={recipe} />
            </Tabs.Panel>
            <Tabs.Panel value="source">
              <RecipeSource recipe={recipe} onEdit={() => setIsEditing(true)} />
            </Tabs.Panel>
          </Tabs>
        )}
      </QueryState>
    </Modal>
  );
}
