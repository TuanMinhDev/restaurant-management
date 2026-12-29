import { ActionIcon, Button, Group, NumberInput, Paper, Stack, Text, TextInput } from '@mantine/core';
import type { UseFormReturnType } from '@mantine/form';
import type { ProductInput } from '@restaurant/shared';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import { MoneyInput } from '@/components/ui/money-input';

type ProductForm = UseFormReturnType<ProductInput>;

const EMPTY_OPTION = { name: '', extraPrice: 0 };
const EMPTY_GROUP = { name: '', minSelect: 0, maxSelect: 1, options: [EMPTY_OPTION] };

interface OptionRowProps {
  form: ProductForm;
  groupPath: string;
  index: number;
  canRemove: boolean;
}

function OptionRow({ form, groupPath, index, canRemove }: OptionRowProps) {
  const path = `${groupPath}.options`;
  return (
    <Group align="flex-start" wrap="nowrap" gap="xs">
      <TextInput
        flex={1}
        placeholder="Tên lựa chọn"
        aria-label="Tên lựa chọn"
        {...form.getInputProps(`${path}.${index}.name`)}
      />
      <MoneyInput w={130} aria-label="Giá cộng thêm" {...form.getInputProps(`${path}.${index}.extraPrice`)} />
      <ActionIcon
        variant="subtle"
        color="red"
        size="lg"
        disabled={!canRemove}
        aria-label="Xóa lựa chọn"
        onClick={() => form.removeListItem(path, index)}
      >
        <IconTrash size={16} />
      </ActionIcon>
    </Group>
  );
}

export function OptionGroupsEditor({ form }: { form: ProductForm }) {
  return (
    <Stack gap="sm">
      <Group justify="space-between">
        <Text size="sm" fw={600}>
          Size, topping và lựa chọn thêm
        </Text>
        <Button
          size="xs"
          variant="light"
          leftSection={<IconPlus size={14} />}
          onClick={() => form.insertListItem('optionGroups', EMPTY_GROUP)}
        >
          Thêm nhóm
        </Button>
      </Group>
      {form.values.optionGroups.map((group, index) => {
        const path = `optionGroups.${index}`;
        return (
          <Paper key={index} p="sm">
            <Stack gap="xs">
              <Group align="flex-start" wrap="nowrap" gap="xs">
                <TextInput flex={1} label="Tên nhóm" {...form.getInputProps(`${path}.name`)} />
                <NumberInput w={90} label="Tối thiểu" min={0} {...form.getInputProps(`${path}.minSelect`)} />
                <NumberInput w={90} label="Tối đa" min={1} {...form.getInputProps(`${path}.maxSelect`)} />
              </Group>
              {group.options.map((_, optionIndex) => (
                <OptionRow
                  key={optionIndex}
                  form={form}
                  groupPath={path}
                  index={optionIndex}
                  canRemove={group.options.length > 1}
                />
              ))}
              <Group justify="space-between">
                <Button size="xs" variant="subtle" onClick={() => form.insertListItem(`${path}.options`, EMPTY_OPTION)}>
                  Thêm lựa chọn
                </Button>
                <Button
                  size="xs"
                  variant="subtle"
                  color="red"
                  onClick={() => form.removeListItem('optionGroups', index)}
                >
                  Xóa nhóm
                </Button>
              </Group>
            </Stack>
          </Paper>
        );
      })}
    </Stack>
  );
}
