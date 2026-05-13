import type { UserRole } from '@lab/validators/shared';

export type Session = {
  userId: string;
  email: string;
  role: UserRole;
};

export type SessionResolver = () => Promise<Session | null>;
