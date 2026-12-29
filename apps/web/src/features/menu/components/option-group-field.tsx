import { Chip, Group, Text } from '@mantine/core';
import { type OptionGroup, type ProductOption, formatCurrency } from '@restaurant/shared';

interface OptionGroupFieldProps {
  group: OptionGroup;
  selectedIds: number[];
  onChange: (selectedIds: number[]) => void;
}

function getHint({ minSelect, maxSelect }: OptionGroup) {
  if (minSelect === 0) return `Chọn tối đa ${maxSelect}`;
  return minSelect === maxSelect ? `Chọn ${minSelect}` : `Chọn từ ${minSelect} đến ${maxSelect}`;
}

function getLabel({ name, extraPrice, isAvailable }: ProductOption) {
  if (!isAvailable) return `${name}, hết`;
  return extraPrice > 0 ? `${name} +${formatCurrency(extraPrice)}` : name;
}

export function OptionGroupField({ group, selectedIds, onChange }: OptionGroupFieldProps) {
  const { name, options, minSelect, maxSelect } = group;
  const isSingle = minSelect === 1 && maxSelect === 1;
  const values = selectedIds.map(String);
  const isFull = !isSingle && values.length >= maxSelect;
  const chips = (
    <Group gap="xs" mt="xs">
      {options.map((option) => {
        const value = String(option.id);
        return (
          <Chip
            key={value}
            value={value}
            size="md"
            variant="outline"
            disabled={!option.isAvailable || (isFull && !values.includes(value))}
          >
            {getLabel(option)}
          </Chip>
        );
      })}
    </Group>
  );
  return (
    <div role="group" aria-label={name}>
      <Group gap="xs">
        <Text fw={600} size="sm">
          {name}
        </Text>
        <Text size="xs" c="dimmed">
          {getHint(group)}
        </Text>
      </Group>
      {isSingle ? (
        <Chip.Group value={values[0] ?? null} onChange={(value) => value && onChange([Number(value)])}>
          {chips}
        </Chip.Group>
      ) : (
        <Chip.Group multiple value={values} onChange={(next) => onChange(next.map(Number))}>
          {chips}
        </Chip.Group>
      )}
    </div>
  );
}
