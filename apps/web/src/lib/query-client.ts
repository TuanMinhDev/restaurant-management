import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './http-client';

const MAX_RETRIES = 2;
const STALE_TIME_MS = 30_000;

const isRetryable = (error: Error) => !(error instanceof ApiError) || error.status === 0 || error.status >= 500;

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME_MS,
        retry: (failureCount, error) => failureCount < MAX_RETRIES && isRetryable(error),
      },
    },
  });
