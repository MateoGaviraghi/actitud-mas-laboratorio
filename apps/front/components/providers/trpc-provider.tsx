'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { queryClient } from '@/lib/trpc';

/**
 * Phase 0: just wraps QueryClientProvider. tRPC calls are made imperatively
 * via getTrpc() in callbacks (not via hooks). Phase 1 brings back the
 * trpc.Provider with the real AppRouter type from lab-back.
 */
export function TrpcProvider({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
