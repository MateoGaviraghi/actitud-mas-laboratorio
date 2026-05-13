import type { UserRole } from '@lab/validators/shared';

export type Action =
  | 'patient.create'
  | 'patient.update'
  | 'order.create'
  | 'order.confirm'
  | 'order.cancel'
  | 'result.upsert'
  | 'report.emit'
  | 'ub.update'
  | 'user.manage';

const MATRIX: Readonly<Record<Action, ReadonlyArray<UserRole>>> = {
  'patient.create': ['admin', 'recepcion'],
  'patient.update': ['admin', 'recepcion'],
  'order.create': ['admin', 'recepcion'],
  'order.confirm': ['admin', 'recepcion'],
  'order.cancel': ['admin'],
  'result.upsert': ['admin', 'bioquimico'],
  'report.emit': ['admin', 'bioquimico'],
  'ub.update': ['admin'],
  'user.manage': ['admin'],
};

export function can(role: UserRole, action: Action): boolean {
  return MATRIX[action].includes(role);
}

export function requireRole(role: UserRole, action: Action): void {
  if (!can(role, action)) {
    throw new ForbiddenError(`Role ${role} cannot perform ${action}`);
  }
}

export class ForbiddenError extends Error {
  readonly code = 'forbidden' as const;
}

export class UnauthorizedError extends Error {
  readonly code = 'unauthorized' as const;
}
