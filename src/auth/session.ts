import type { UserRole } from '@lab/shared/types';

export type Session = {
  userId: string;
  email: string;
  role: UserRole;
};
