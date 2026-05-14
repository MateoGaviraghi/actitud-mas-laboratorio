import { serve } from '@hono/node-server';

import { getEnv } from '@/config/env.js';

import { app } from './app.js';

/**
 * Node entry point — used by `pnpm dev` for local development.
 *
 * Production (Vercel) does not run this file. It uses `api/index.ts`
 * which wraps the same `app` via `hono/vercel`.
 */
const env = getEnv();
const port = env.PORT;

serve({ fetch: app.fetch, port }, (info) => {
  // biome-ignore lint/suspicious/noConsoleLog: server startup log
  console.log(`@actitud/back listening on http://localhost:${info.port}`);
});

export type { AppRouter } from './app.js';
