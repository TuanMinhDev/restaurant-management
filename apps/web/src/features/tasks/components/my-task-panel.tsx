import { TASK_STATUS_LABELS, type Task, type TaskStatus } from '@restaurant/shared';
import { type Column, DataTable } from '@/components/ui/data-table';
import { FilterSelect } from '@/components/ui/filter-select';
import { useListParams } from '@/hooks/use-list-params';
import { FilterBar } from '@/components/ui/filter-bar';
import { useTasks } from '../hooks/use-tasks';
import { TaskActions } from './task-actions';
import { taskColumns } from './task-columns';

const columns: Column<Task>[] = [
  ...taskColumns,
  { header: '', align: 'right', render: (task) => <TaskActions task={task} /> },
];

export function MyTaskPanel() {
  const { params, filters, updateFilters, setPage } = useListParams<{ status?: TaskStatus }>({});
  const query = useTasks({ ...params, scope: 'mine' });
  return (
    <>
      <FilterBar>
        <FilterSelect
          label="Mọi trạng thái"
          labels={TASK_STATUS_LABELS}
          value={filters.status}
          onChange={(status) => updateFilters({ status })}
        />
      </FilterBar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Bạn không có việc nào"
        minWidth={820}
        onPageChange={setPage}
      />
    </>
  );
}
