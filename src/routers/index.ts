import { router } from '@/trpc/init';

import { doctorsRouter } from './doctors';
import { insurersRouter } from './insurers';
import { ordersRouter } from './orders';
import { patientsRouter } from './patients';
import { practicesRouter } from './practices';
import { reportsRouter } from './reports';

export const appRouter = router({
  patients: patientsRouter,
  doctors: doctorsRouter,
  insurers: insurersRouter,
  practices: practicesRouter,
  orders: ordersRouter,
  reports: reportsRouter,
});

export type AppRouter = typeof appRouter;
