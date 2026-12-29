import { Stack, Switch, Text, Title } from '@mantine/core';
import type { BranchOption } from '@restaurant/shared';
import { QueryState } from '@/components/ui/query-state';
import { useBranchOptions, useSetOptionAvailability } from '../hooks/use-menu';
import classes from './branch-option-list.module.css';

export function BranchOptionList({ branchId }: { branchId: number }) {
  const query = useBranchOptions(branchId);
  const setAvailability = useSetOptionAvailability(branchId);

  const renderOption = ({ name, productCount, isAvailable }: BranchOption) => (
    <div key={name} className={classes.row}>
      <div>
        <Text size="sm" fw={600}>
          {name}
        </Text>
        <Text size="xs" c="dimmed">
          Dùng trong {productCount} món
        </Text>
      </div>
      <Switch
        checked={isAvailable}
        disabled={setAvailability.isPending}
        label={isAvailable ? 'Còn' : 'Hết'}
        aria-label={`Tình trạng ${name}`}
        onChange={(event) => setAvailability.mutate({ name, isAvailable: event.currentTarget.checked })}
      />
    </div>
  );

  return (
    <QueryState query={query}>
      {(options) => (
        <Stack gap="lg">
          {[...new Set(options.map(({ groupName }) => groupName))].map((groupName) => (
            <div key={groupName}>
              <Title order={3} fz={15} mb={4}>
                {groupName}
              </Title>
              {options.filter((option) => option.groupName === groupName).map(renderOption)}
            </div>
          ))}
        </Stack>
      )}
    </QueryState>
  );
}
