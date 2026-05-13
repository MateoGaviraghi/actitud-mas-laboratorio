import { serve } from '@hono/node-server';
import { trpcServer } from '@hono/trpc-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';

import { getCorsOrigins, getEnv } from '@/config/env.js';
import { appRouter } from '@/routers/index.js';
import { createContext } from '@/trpc/context.js';

const app = new Hono();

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

const env = getEnv();
const port = env.PORT;

serve({ fetch: app.fetch, port }, (info) => {
  // biome-ignore lint/suspicious/noConsoleLog: server startup log
  console.log(`lab-back v0.1.phase1 listening on http://localhost:${info.port}`);
});

export type { AppRouter } from '@/routers/index.js';
