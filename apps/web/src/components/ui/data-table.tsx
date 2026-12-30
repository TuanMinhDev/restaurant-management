import { Box, Group, Pagination, Paper, Table, Text } from '@mantine/core';
import type { Paginated } from '@restaurant/shared';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useFitsTable } from '@/hooks/use-fits-table';
import classes from './data-table.module.css';
import { EmptyState } from './empty-state';
import { QueryState } from './query-state';

export interface Column<T> {
  header: string;
  render: (row: T) => ReactNode;
  align?: 'left' | 'right';
  width?: number;
}

interface TableBodyProps<T> {
  rows: T[];
  columns: Column<T>[];
  getRowId: (row: T) => number;
  emptyText: string;
  minWidth?: number;
  onRowClick?: (row: T) => void;
}

function CardRows<T>({ rows, columns, getRowId, onRowClick }: Omit<TableBodyProps<T>, 'emptyText' | 'minWidth'>) {
  const [titleColumn, ...details] = columns;
  return rows.map((row) => (
    <Box
      key={getRowId(row)}
      className={classes.cardRow}
      data-clickable={onRowClick ? true : undefined}
      onClick={onRowClick && (() => onRowClick(row))}
    >
      <Box fw={600} fz="sm">
        {titleColumn?.render(row)}
      </Box>
      {details.map(({ header, render }) => {
        const content = render(row);
        if (content === null || content === undefined || content === false || content === '') return null;
        return (
          <Box key={header} className={header ? classes.cardCell : classes.cardActions}>
            {header && (
              <Text size="xs" c="dimmed">
                {header}
              </Text>
            )}
            <Box fz="sm">{content}</Box>
          </Box>
        );
      })}
    </Box>
  ));
}

export function DataRows<T>({ rows, columns, getRowId, emptyText, minWidth = 720, onRowClick }: TableBodyProps<T>) {
  const { ref, isCards, isCompact } = useFitsTable(minWidth);
  if (rows.length === 0) return <EmptyState title={emptyText} />;
  return (
    <div ref={ref} className={classes.frame}>
      {isCards ? (
        <div className={classes.cards}>
          <CardRows rows={rows} columns={columns} getRowId={getRowId} onRowClick={onRowClick} />
        </div>
      ) : (
        <Table verticalSpacing="sm" horizontalSpacing={isCompact ? 'xs' : 'md'} highlightOnHover>
          <Table.Thead>
            <Table.Tr>
              {columns.map(({ header, align, width }) => (
                <Table.Th key={header} ta={align} w={width} className={classes.header}>
                  {header}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((row) => (
              <Table.Tr
                key={getRowId(row)}
                className={onRowClick && classes.clickable}
                onClick={onRowClick && (() => onRowClick(row))}
              >
                {columns.map(({ header, render, align }) => (
                  <Table.Td key={header} ta={align}>
                    {render(row)}
                  </Table.Td>
                ))}
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}
    </div>
  );
}

interface DataTableProps<T> extends Omit<TableBodyProps<T>, 'rows'> {
  query: UseQueryResult<Paginated<T>>;
  onPageChange: (page: number) => void;
}

export function DataTable<T>({ query, onPageChange, ...table }: DataTableProps<T>) {
  return (
    <Paper style={{ overflow: 'hidden' }}>
      <QueryState query={query}>
        {({ items, total, page, pageSize }) => (
          <>
            <DataRows rows={items} {...table} />
            {total > pageSize && (
              <Group justify="space-between" p="md">
                <Text size="sm" c="dimmed">
                  {total} kết quả
                </Text>
                <Pagination total={Math.ceil(total / pageSize)} value={page} onChange={onPageChange} />
              </Group>
            )}
          </>
        )}
      </QueryState>
    </Paper>
  );
}
