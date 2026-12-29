import { type AttendanceEntry, getStoreDate } from '@restaurant/shared';
import { type Column, DataTable } from '@/components/ui/data-table';
import { TwoLineText } from '@/components/ui/two-line-text';
import { AttendanceBadges, WorkedTime, formatClock } from '@/features/workforce/components/attendance-badges';
import { useListParams } from '@/hooks/use-list-params';
import { DateInput } from '@/components/ui/date-input';
import { FilterBar } from '@/components/ui/filter-bar';
import { useAttendance } from '../hooks/use-attendance';
import { AttendanceSummaryCards } from './attendance-summary-cards';

const columns: Column<AttendanceEntry>[] = [
  {
    header: 'Nhân viên',
    render: ({ employee, positionName }) => <TwoLineText title={employee.name} description={positionName} />,
  },
  {
    header: 'Ca',
    render: ({ shiftName, startTime, endTime }) => (
      <TwoLineText title={shiftName} description={`${startTime} - ${endTime}`} />
    ),
  },
  { header: 'Vào', render: ({ attendance }) => formatClock(attendance?.checkInAt) },
  { header: 'Ra', render: ({ attendance }) => formatClock(attendance?.checkOutAt) },
  { header: 'Giờ công', render: ({ attendance }) => <WorkedTime attendance={attendance} /> },
  {
    header: 'Tình trạng',
    render: ({ attendance, isEnded }) => <AttendanceBadges attendance={attendance} isEnded={isEnded} />,
  },
];

export function DailyAttendancePanel({ branchId }: { branchId: number }) {
  const { params, filters, updateFilters, setPage } = useListParams({ date: getStoreDate() });
  const query = useAttendance({ ...params, branchId });
  return (
    <>
      <FilterBar>
        <DateInput
          aria-label="Ngày"
          value={filters.date}
          onChange={(value) => value && updateFilters({ date: value })}
        />
      </FilterBar>
      <AttendanceSummaryCards branchId={branchId} date={filters.date} />
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ assignmentId }) => assignmentId}
        emptyText="Không có ai được xếp ca ngày này"
        onPageChange={setPage}
      />
    </>
  );
}
