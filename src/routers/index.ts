import { router } from '@/trpc/init.js';

import { ordersRouter } from './orders.js';
import { patientsRouter } from './patients.js';
import { practicesRouter } from './practices.js';
import { reportsRouter } from './reports.js';

export const appRouter = router({
  patients: patientsRouter,
  orders: ordersRouter,
  practices: practicesRouter,
  reports: reportsRouter,
});

export type AppRouter = typeof appRouter;
