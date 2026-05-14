import { trpcServer } from '@hono/trpc-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';

import { getCorsOrigins } from '@/config/env.js';
import { appRouter } from '@/routers/index.js';
import { createContext } from '@/trpc/context.js';

/**
 * Hono app configured with routes, middleware, and the tRPC server.
 *
 * Exported so that both entry points (Node `serve()` for local dev,
 * Vercel `handle()` for serverless production) can mount the same
 * request handler.
 */
export const app = new Hono();

app.use('*', logger());
app.use(
  '*',
  cors({
    origin: getCorsOrigins(),
    credentials: true,
    allowMethods: ['GET', 'POST', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
  }),
);

app.get('/healthz', (c) =>
  c.json({
    ok: true,
    time: new Date().toISOString(),
  }),
);

app.use(
  '/trpc/*',
  trpcServer({
    router: appRouter,
    createContext: (_opts, c) => createContext({ c }),
  }),
);

export type { AppRouter } from '@/routers/index.js';
