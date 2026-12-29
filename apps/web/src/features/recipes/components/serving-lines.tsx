import { Text } from '@mantine/core';
import { countPortions, formatCurrency, formatQuantity } from '@restaurant/shared';
import { type Column, DataRows } from '@/components/ui/data-table';
import { TwoLineText } from '@/components/ui/two-line-text';
import { type ServingLine, roundForDisplay } from '../lib/serving';

function describePack({ supply, item, perServing }: ServingLine, servingUnit: string) {
  const pack = supply?.units[0];
  if (!supply || !pack) return null;
  return {
    title: `1 ${pack.name} = ${formatQuantity(pack.factor, item.unit)}, giá ${formatCurrency(Math.round(pack.factor * supply.unitCost))}`,
    description: `Pha được ${formatQuantity(countPortions(pack.factor, perServing))} ${servingUnit}`,
  };
}

function describeServing({ item, perServing, wastePercent }: ServingLine, servingUnit: string) {
  const net = formatQuantity(roundForDisplay(perServing * (1 - wastePercent / 100)), item.unit);
  const waste = wastePercent > 0 ? `, hao hụt ${formatQuantity(wastePercent)}%` : '';
  return `${net} mỗi ${servingUnit}${waste}`;
}

const getColumns = (servingUnit: string): Column<ServingLine>[] => [
  {
    header: 'Nguyên liệu',
    render: (line) => <TwoLineText title={line.item.name} description={describeServing(line, servingUnit)} />,
  },
  {
    header: 'Trừ kho',
    align: 'right',
    render: ({ item, total }) => (
      <Text size="sm" fw={600}>
        {formatQuantity(roundForDisplay(total), item.unit)}
      </Text>
    ),
  },
  { header: 'Tiền vốn', align: 'right', render: ({ cost }) => (cost === null ? '-' : formatCurrency(cost)) },
  {
    header: 'Nhập về',
    render: (line) => {
      const pack = describePack(line, servingUnit);
      return pack ? <TwoLineText {...pack} /> : '-';
    },
  },
  {
    header: 'Kho còn',
    align: 'right',
    render: ({ supply, item, servingsLeft }) =>
      supply ? (
        <TwoLineText
          title={formatQuantity(roundForDisplay(supply.quantity), item.unit)}
          description={`Đủ ${formatQuantity(servingsLeft ?? 0)} ${servingUnit}`}
        />
      ) : (
        '-'
      ),
  },
];

interface ServingLinesProps {
  lines: ServingLine[];
  servingUnit: string;
}

export function ServingLines({ lines, servingUnit }: ServingLinesProps) {
  return (
    <DataRows
      rows={lines}
      columns={getColumns(servingUnit)}
      getRowId={({ id }) => id}
      emptyText="Công thức trống"
      minWidth={640}
    />
  );
}
