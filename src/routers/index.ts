import { router } from '@/trpc/init';

import { doctorsRouter } from './doctors';
import { insurersRouter } from './insurers';
import { labConfigRouter } from './lab-config';
import { ordersRouter } from './orders';
import { patientsRouter } from './patients';
import { practicesRouter } from './practices';
import { reportsRouter } from './reports';
import { resultsRouter } from './results';
import { usersRouter } from './users';

export const appRouter = router({
  patients: patientsRouter,
  doctors: doctorsRouter,
  insurers: insurersRouter,
  practices: practicesRouter,
  orders: ordersRouter,
  results: resultsRouter,
  reports: reportsRouter,
  labConfig: labConfigRouter,
  users: usersRouter,
});

export type AppRouter = typeof appRouter;
