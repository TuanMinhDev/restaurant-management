import { Button, Center, Loader } from '@mantine/core';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { EmptyState } from './empty-state';

interface QueryStateProps<T> {
  query: Pick<UseQueryResult<T>, 'data' | 'error' | 'refetch'>;
  children: (data: T) => ReactNode;
}

export function QueryState<T>({ query, children }: QueryStateProps<T>) {
  if (query.data !== undefined) return children(query.data);
  if (query.error) {
    return (
      <EmptyState
        title="Không tải được dữ liệu"
        description={query.error.message}
        action={
          <Button variant="light" onClick={() => query.refetch()}>
            Thử lại
          </Button>
        }
      />
    );
  }
  return (
    <Center py={64}>
      <Loader aria-label="Đang tải" />
    </Center>
  );
}
