import { handle } from 'hono/vercel';

import { app } from '../src/app.js';

/**
 * Vercel serverless entry point.
 *
 * Forces the Node.js runtime (not Edge) because we use postgres-js,
 * @react-pdf/renderer, and other Node-only APIs that don't run in
 * Vercel's Edge / V8 isolate runtime.
 *
 * `vercel.json` rewrites every incoming request to /api so this single
 * function handles /healthz, /trpc/*, and anything else the Hono app
 * routes internally.
 */
export const config = {
  runtime: 'nodejs',
};

export default handle(app);
