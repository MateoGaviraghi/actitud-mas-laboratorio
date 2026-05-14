import { TRPCError } from '@trpc/server';

import { userInviteSchema, userSetActiveSchema, userSetRoleSchema } from '@lab/shared/validators';

import { inviteUser, listAllUsers, setUserActive, setUserRole } from '@/db/queries/users';
import { requireAction, router } from '@/trpc/init';

export const usersRouter = router({
  list: requireAction('user.manage').query(async ({ ctx }) => {
    return listAllUsers(ctx.db);
  }),

  invite: requireAction('user.manage')
    .input(userInviteSchema)
    .mutation(async ({ ctx, input }) => {
      return inviteUser(ctx.db, {
        email: input.email,
        role: input.role,
        displayName: input.displayName,
        matricula: input.matricula,
      });
    }),

  setRole: requireAction('user.manage')
    .input(userSetRoleSchema)
    .mutation(async ({ ctx, input }) => {
      // Block the admin from demoting themselves accidentally — they'd lose
      // access to this very procedure on the next JWT refresh.
      if (input.userId === ctx.session.userId && input.role !== 'admin') {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'No podés cambiar tu propio rol a uno no-admin',
        });
      }
      await setUserRole(ctx.db, input.userId, input.role);
      return { ok: true };
    }),

  setActive: requireAction('user.manage')
    .input(userSetActiveSchema)
    .mutation(async ({ ctx, input }) => {
      if (input.userId === ctx.session.userId && !input.active) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'No podés desactivar tu propia cuenta',
        });
      }
      await setUserActive(ctx.db, input.userId, input.active);
      return { ok: true };
    }),
});
