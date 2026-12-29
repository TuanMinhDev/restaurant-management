import { ActionIcon, Button, Group, NumberInput, Select, SimpleGrid, Stack, Text, TextInput } from '@mantine/core';
import type { UseFormReturnType } from '@mantine/form';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import { usePositions } from '@/features/employees/hooks/use-employees';
import { toOptions } from '@/lib/to-options';
import { TimeInput } from '@/components/ui/time-input';
import type { RequirementValue, ShiftFormValues } from '../lib';

export function ShiftFields<T extends ShiftFormValues>({ form }: { form: UseFormReturnType<T> }) {
  const { data: positions = [] } = usePositions();
  const { requirements } = form.values;
  const addRequirement = () => {
    const usedIds = requirements.map(({ positionId }) => positionId);
    const next = positions.find(({ id, isActive }) => isActive && !usedIds.includes(String(id)));
    const requirement: RequirementValue = { positionId: next ? String(next.id) : '', quantity: 1 };
    form.insertListItem('requirements', requirement as never);
  };
  return (
    <>
      <TextInput label="Tên ca" placeholder="Ca sáng" {...form.getInputProps('name')} />
      <SimpleGrid cols={3}>
        <TimeInput label="Bắt đầu" {...form.getInputProps('startTime')} />
        <TimeInput label="Kết thúc" {...form.getInputProps('endTime')} />
        <NumberInput
          label="Nghỉ giữa ca"
          suffix=" phút"
          min={0}
          max={240}
          step={15}
          allowDecimal={false}
          {...form.getInputProps('breakMinutes')}
        />
      </SimpleGrid>
      <Stack gap="xs">
        <Text size="sm" fw={500}>
          Số người cần theo vị trí
        </Text>
        {requirements.map((_, index) => (
          <Group key={index} gap="xs" wrap="nowrap" align="flex-start">
            <Select
              aria-label={`Vị trí ${index + 1}`}
              placeholder="Chọn vị trí"
              data={toOptions(positions)}
              allowDeselect={false}
              flex={1}
              {...form.getInputProps(`requirements.${index}.positionId`)}
            />
            <NumberInput
              aria-label={`Số người ${index + 1}`}
              min={1}
              max={50}
              w={90}
              allowDecimal={false}
              {...form.getInputProps(`requirements.${index}.quantity`)}
            />
            <ActionIcon
              variant="subtle"
              color="red"
              size="lg"
              aria-label={`Bỏ vị trí ${index + 1}`}
              onClick={() => form.removeListItem('requirements', index)}
            >
              <IconTrash size={16} />
            </ActionIcon>
          </Group>
        ))}
        {form.errors.requirements && (
          <Text size="xs" c="red">
            {form.errors.requirements}
          </Text>
        )}
        <Button
          variant="light"
          size="xs"
          leftSection={<IconPlus size={14} />}
          onClick={addRequirement}
          disabled={requirements.length >= positions.length}
          style={{ alignSelf: 'flex-start' }}
        >
          Thêm vị trí
        </Button>
      </Stack>
    </>
  );
}
