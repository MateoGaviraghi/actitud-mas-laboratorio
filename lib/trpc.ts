import { QueryClient } from '@tanstack/react-query';
import { createTRPCReact } from '@trpc/react-query';
import { initTRPC } from '@trpc/server';

// AppRouter type lives in lab-back. For Phase 0 we use a router stub with a
// single dummy procedure so the tRPC React client compiles. The runtime
// still points at the real lab-back instance. Phase 1 wires up a proper type
// pipeline (file:../lab-back dev dep or generated .d.ts artifact).
// See lab-back/docs/10-MEMORY.md.
const stubTrpc = initTRPC.create();
const stubRouter = stubTrpc.router({
  __stub: stubTrpc.procedure.query(() => null),
});
export type AppRouter = typeof stubRouter;

export const trpc = createTRPCReact<AppRouter>();

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

export function getApiUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
}
