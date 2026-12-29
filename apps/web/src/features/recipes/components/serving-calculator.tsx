import { Alert, Box, Grid, Group, SimpleGrid, Stack, Text } from '@mantine/core';
import { type RecipeDetail, formatCurrency, formatPercent, formatQuantity } from '@restaurant/shared';
import { IconCash, IconPackage, IconTrendingUp } from '@tabler/icons-react';
import { useState } from 'react';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { StatCard } from '@/components/ui/stat-card';
import { WarehouseSelect } from '@/features/inventory/components/warehouse-select';
import { useWorkWarehouse } from '@/features/inventory/hooks/use-inventory';
import { OptionGroupField } from '@/features/menu/components/option-group-field';
import { ProductImage } from '@/features/menu/components/product-image';
import { useRecipeSupplies } from '../hooks/use-recipes';
import { calculateServing, getDefaultSelection, getSelectedOptions, getServingUnit } from '../lib/serving';
import classes from './serving-calculator.module.css';
import { ServingLines } from './serving-lines';

export function ServingCalculator({ recipe }: { recipe: RecipeDetail }) {
  const [selection, setSelection] = useState(() => getDefaultSelection(recipe));
  const [servings, setServings] = useState(1);
  const { warehouse } = useWorkWarehouse();
  const { data: supplies = [] } = useRecipeSupplies(recipe.productId, warehouse?.id ?? null);
  const options = getSelectedOptions(recipe, selection);
  const { lines, cost, revenue, limiting } = calculateServing(recipe, options, servings, supplies);
  const servingUnit = getServingUnit(lines);
  const hasCost = supplies.length > 0;
  return (
    <Grid gap="xl">
      <Grid.Col span={{ base: 12, md: 4 }}>
        <Stack>
          <Box className={classes.photo}>
            <ProductImage name={recipe.productName} imageUrl={recipe.imageUrl} />
          </Box>
          <Group justify="space-between">
            <Text fw={600} size="sm">
              Số {servingUnit} bán ra
            </Text>
            <QuantityStepper value={servings} onChange={setServings} />
          </Group>
          {recipe.optionGroups.map((group) => (
            <OptionGroupField
              key={group.id}
              group={group}
              selectedIds={selection[group.id] ?? []}
              onChange={(ids) => setSelection((current) => ({ ...current, [group.id]: ids }))}
            />
          ))}
        </Stack>
      </Grid.Col>
      <Grid.Col span={{ base: 12, md: 8 }}>
        <Stack>
          <SimpleGrid cols={{ base: 1, xs: 3 }}>
            <StatCard icon={<IconCash size={20} />} color="brand" label="Khách trả" value={formatCurrency(revenue)} />
            <StatCard
              icon={<IconPackage size={20} />}
              color="turmeric"
              label="Tiền nguyên liệu"
              value={hasCost ? formatCurrency(cost) : '-'}
            />
            <StatCard
              icon={<IconTrendingUp size={20} />}
              color="leaf"
              label="Lãi gộp"
              value={hasCost ? formatCurrency(revenue - cost) : '-'}
              description={hasCost && revenue > 0 ? `${formatPercent((1 - cost / revenue) * 100)} giá bán` : undefined}
            />
          </SimpleGrid>
          <Group justify="space-between">
            <Text size="sm" c="dimmed">
              Khi bấm Bắt đầu pha, kho tự trừ đúng các dòng dưới đây.
            </Text>
            <WarehouseSelect />
          </Group>
          {limiting && (
            <Alert color={limiting.servingsLeft === 0 ? 'red' : 'brand'}>
              Kho còn đủ pha {formatQuantity(limiting.servingsLeft ?? 0)} {servingUnit} như thế này. Hết trước là{' '}
              {limiting.item.name}.
            </Alert>
          )}
          <Box className={classes.lines}>
            <ServingLines lines={lines} servingUnit={servingUnit} />
          </Box>
        </Stack>
      </Grid.Col>
    </Grid>
  );
}
