import { TRPCError } from '@trpc/server';
import { eq } from 'drizzle-orm';

import type { UserRole } from '@lab/shared/types';

import { getAdminClient } from '../admin';
import type { Db } from '../client';
import { user } from '../schema/user';

export type AdminUser = {
  id: string;
  email: string;
  role: UserRole | null;
  displayName: string | null;
  matricula: string | null;
  active: boolean;
  createdAt: string;
  lastSignInAt: string | null;
};

/**
 * List all users from auth.users via Supabase admin API, enriching with the
 * project-level `public.user` row when present (for matricula / displayName).
 * The role is read from auth.users.app_metadata.role — the JWT canonical
 * source of truth.
 */
export async function listAllUsers(db: Db): Promise<AdminUser[]> {
  const admin = getAdminClient();
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 200 });
  if (error) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: `No se pudo listar usuarios: ${error.message}`,
    });
  }

  // Pull the project-side rows in one round trip; map by id.
  const projectRows = await db.select().from(user);
  const projectById = new Map(projectRows.map((r) => [r.id, r]));

  return data.users.map((u) => {
    const project = projectById.get(u.id);
    const meta = (u.app_metadata ?? {}) as { role?: unknown };
    const role = typeof meta.role === 'string' ? (meta.role as UserRole) : null;
    return {
      id: u.id,
      email: u.email ?? '',
      role,
      displayName:
        project?.displayName ?? (u.user_metadata?.display_name as string | undefined) ?? null,
      matricula: project?.matricula ?? null,
      active: project ? project.active : true,
      createdAt: u.created_at,
      lastSignInAt: u.last_sign_in_at ?? null,
    };
  });
}

export type InviteUserInput = {
  email: string;
  role: UserRole;
  displayName?: string | undefined;
  matricula?: string | undefined;
};

/**
 * Send a Supabase magic-link invite and pre-seed `app_metadata.role` so the
 * JWT carries the role the moment the user signs in. Mirrors the row into
 * `public.user` for project-level fields (matricula, displayName).
 */
export async function inviteUser(db: Db, input: InviteUserInput): Promise<AdminUser> {
  const admin = getAdminClient();
  const inviteOpts = input.displayName ? { data: { display_name: input.displayName } } : {};
  const { data, error } = await admin.auth.admin.inviteUserByEmail(input.email, inviteOpts);
  if (error || !data.user) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: `No se pudo invitar: ${error?.message ?? 'sin respuesta'}`,
    });
  }

  // Stamp role into app_metadata so the JWT picks it up.
  const { error: metaErr } = await admin.auth.admin.updateUserById(data.user.id, {
    app_metadata: { role: input.role },
  });
  if (metaErr) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: `Usuario creado pero falló el rol: ${metaErr.message}`,
    });
  }

  // Mirror into public.user. Tolerate races / triggers that may have
  // already inserted the row.
  await db
    .insert(user)
    .values({
      id: data.user.id,
      email: input.email,
      displayName: input.displayName ?? null,
      role: input.role,
      matricula: input.matricula ?? null,
      active: true,
    })
    .onConflictDoUpdate({
      target: user.id,
      set: {
        email: input.email,
        displayName: input.displayName ?? null,
        role: input.role,
        matricula: input.matricula ?? null,
      },
    });

  return {
    id: data.user.id,
    email: input.email,
    role: input.role,
    displayName: input.displayName ?? null,
    matricula: input.matricula ?? null,
    active: true,
    createdAt: data.user.created_at,
    lastSignInAt: null,
  };
}

/**
 * Update a user's role. Writes to both auth.users.app_metadata (canonical,
 * surfaces in JWT) and public.user.role (mirror).
 */
export async function setUserRole(db: Db, userId: string, role: UserRole): Promise<void> {
  const admin = getAdminClient();
  const { error } = await admin.auth.admin.updateUserById(userId, {
    app_metadata: { role },
  });
  if (error) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: `No se pudo actualizar el rol: ${error.message}`,
    });
  }
  await db.update(user).set({ role }).where(eq(user.id, userId));
}

/**
 * Soft-deactivate a user. Flips public.user.active and bans the auth.user
 * so existing JWTs are rejected on the next refresh. We do NOT delete from
 * auth.users — audit trails on orders reference this UUID.
 */
export async function setUserActive(db: Db, userId: string, active: boolean): Promise<void> {
  const admin = getAdminClient();
  // 100 years effectively = banned; empty string lifts the ban.
  const banDuration = active ? 'none' : '876000h';
  // biome-ignore lint/suspicious/noExplicitAny: ban_duration is supported by Supabase admin but not in older types
  const { error } = await admin.auth.admin.updateUserById(userId, { ban_duration: banDuration } as any);
  if (error) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: `No se pudo cambiar el estado: ${error.message}`,
    });
  }
  await db.update(user).set({ active }).where(eq(user.id, userId));
}
