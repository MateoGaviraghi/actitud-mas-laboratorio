import { router } from '@/trpc/init.js';

import { patientsRouter } from './patients.js';

export const appRouter = router({
  patients: patientsRouter,
});

export type AppRouter = typeof appRouter;
