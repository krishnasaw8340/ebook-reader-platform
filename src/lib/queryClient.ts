import { QueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

export const STALE_TIMES = {
  /** User-specific balance, unread count, continue-reading progress */
  USER_DYNAMIC: 60_000, // 1 minute
  /** Wallet transactions and entitlements */
  USER_DETAILS: 2 * 60_000, // 2 minutes
  /** Frequently updated public feeds (trending, latest updates, most reviewed) */
  HOME_DYNAMIC: 2 * 60_000, // 2 minutes
  /** Curated homepage sections and core catalog lists */
  CATALOG: 5 * 60_000, // 5 minutes
  /** Rarely changing taxonomy / coin package metadata */
  METADATA: 10 * 60_000, // 10 minutes
} as const;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: STALE_TIMES.USER_DYNAMIC,
      gcTime: 10 * 60_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (isAxiosError(error)) {
          const status = error.response?.status;
          // Do not retry client / auth / not-found errors
          if (status && status >= 400 && status < 500) {
            return false;
          }
        }
        return failureCount < 1;
      },
    },
  },
});

export function clearUserQueries(): void {
  queryClient.removeQueries({ queryKey: ['wallet'] });
  queryClient.removeQueries({ queryKey: ['user'] });
}
