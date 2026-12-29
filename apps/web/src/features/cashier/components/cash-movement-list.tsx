import {
  CASH_MOVEMENT_KIND_LABELS,
  type CashMovement,
  EXPENSE_CATEGORY_LABELS,
  formatCurrency,
} from '@restaurant/shared';
import { type Column, DataRows } from '@/components/ui/data-table';
import { TwoLineText } from '@/components/ui/two-line-text';
import { formatTime } from '@/lib/format-date';

const columns: Column<CashMovement>[] = [
  {
    header: 'Khoản',
    render: ({ kind, reason, expenseCategory }) => (
      <TwoLineText
        title={reason}
        description={`${CASH_MOVEMENT_KIND_LABELS[kind]}${expenseCategory ? `, ${EXPENSE_CATEGORY_LABELS[expenseCategory]}` : ''}`}
      />
    ),
  },
  {
    header: 'Lúc',
    render: ({ createdAt, createdBy }) => <TwoLineText title={formatTime(createdAt)} description={createdBy} />,
  },
  {
    header: 'Số tiền',
    align: 'right',
    render: ({ kind, amount }) => formatCurrency(kind === 'CASH_OUT' ? -amount : amount),
  },
];

export const CashMovementList = ({ movements }: { movements: CashMovement[] }) => (
  <DataRows
    rows={movements}
    columns={columns}
    getRowId={({ id }) => id}
    emptyText="Chưa có khoản thu, chi nào"
    minWidth={440}
  />
);
