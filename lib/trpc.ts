import { QueryClient } from '@tanstack/react-query';
import { createTRPCClient, httpBatchLink } from '@trpc/client';

// Phase 0: vanilla tRPC client (no react-query integration). Calls look
// like `trpc.patients.search.query({...})`. Phase 1 swaps this for
// createTRPCReact with the real AppRouter type imported from lab-back.
// See lab-back/docs/10-MEMORY.md for the type pipeline plan.

export function getApiUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
}

let cached: ReturnType<typeof buildClient> | undefined;

function buildClient(token: string | null) {
  return createTRPCClient({
    links: [
      httpBatchLink({
        url: `${getApiUrl()}/trpc`,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }),
    ],
  });
}

export function getTrpc(token: string | null = null) {
  if (cached && token === null) return cached;
  const c = buildClient(token);
  if (token === null) cached = c;
  return c;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});
