import { ActionIcon, Button, Group, Paper, Stack, Text } from '@mantine/core';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import type { ReactNode } from 'react';

interface LineEditorProps<Line extends { key: string }> {
  label: string;
  lines: Line[];
  addLabel: string;
  error?: ReactNode;
  onAdd: () => void;
  onRemove: (index: number) => void;
  children: (line: Line, index: number) => ReactNode;
}

export function LineEditor<Line extends { key: string }>({
  label,
  lines,
  addLabel,
  error,
  onAdd,
  onRemove,
  children,
}: LineEditorProps<Line>) {
  return (
    <Stack gap="xs">
      <Text size="sm" fw={500}>
        {label}
      </Text>
      {lines.map((line, index) => (
        <Paper key={line.key} p="sm">
          <Group gap="xs" wrap="nowrap" align="flex-start">
            <Stack gap="xs" flex={1}>
              {children(line, index)}
            </Stack>
            <ActionIcon
              variant="subtle"
              color="red"
              size="lg"
              aria-label={`Bỏ dòng ${index + 1}`}
              onClick={() => onRemove(index)}
            >
              <IconTrash size={16} />
            </ActionIcon>
          </Group>
        </Paper>
      ))}
      {error && (
        <Text size="xs" c="red">
          {error}
        </Text>
      )}
      <Button
        variant="light"
        size="xs"
        leftSection={<IconPlus size={14} />}
        onClick={onAdd}
        style={{ alignSelf: 'flex-start' }}
      >
        {addLabel}
      </Button>
    </Stack>
  );
}
