import { TRPCError } from '@trpc/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { idSchema, orderAddPracticesSchema, orderCreateDraftSchema } from '@lab/shared/validators';

import { order } from '@/db/schema/index.js';
import { canTransition } from '@/domain/status/index.js';
import { protectedProcedure, requireAction, router } from '@/trpc/init.js';

export const ordersRouter = router({
  createDraft: requireAction('order.create')
    .input(orderCreateDraftSchema)
    .mutation(async ({ ctx, input }) => {
      // UB value lookup happens in Phase 1 when pricing engine is wired.
      // For now we accept the order with ub_value_used = 0.00 so the row
      // satisfies the NOT NULL constraint; pricing fills it in addPractices.
      const [row] = await ctx.db
        .insert(order)
        .values({
          patientId: input.patientId,
          insurerId: input.insurerId,
          insuranceAffiliateNumber: input.insuranceAffiliateNumber,
          referringDoctorId: input.referringDoctorId,
          referringDoctorName: input.referringDoctorName,
          referringDoctorMp: input.referringDoctorMp,
          diagnosis: input.diagnosis,
          origin: input.origin,
          isUrgent: input.isUrgent,
          notes: input.notes,
          ubValueUsed: '0.00',
          createdBy: ctx.session.userId,
        })
        .returning({ id: order.id, protocolNumber: order.protocolNumber });

      if (!row) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Failed to create order' });
      }
      return row;
    }),

  addPractices: requireAction('order.create')
    .input(orderAddPracticesSchema)
    .mutation(async () => {
      throw new TRPCError({ code: 'NOT_IMPLEMENTED', message: 'addPractices: Phase 1' });
    }),

  confirm: requireAction('order.confirm')
    .input(z.object({ orderId: idSchema }))
    .mutation(async ({ ctx, input }) => {
      const [current] = await ctx.db
        .select({ status: order.status })
        .from(order)
        .where(eq(order.id, input.orderId))
        .limit(1);
      if (!current) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Order not found' });
      }
      if (!canTransition(current.status, 'confirmada')) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: `Cannot transition ${current.status} → confirmada`,
        });
      }
      await ctx.db
        .update(order)
        .set({ status: 'confirmada', updatedAt: new Date() })
        .where(eq(order.id, input.orderId));
      return { ok: true };
    }),

  cancel: requireAction('order.cancel')
    .input(z.object({ orderId: idSchema, reason: z.string().min(1).max(500) }))
    .mutation(async () => {
      throw new TRPCError({ code: 'NOT_IMPLEMENTED', message: 'cancel: Phase 1' });
    }),

  list: protectedProcedure
    .input(
      z.object({
        status: z.array(z.string()).optional(),
        limit: z.number().int().min(1).max(100).default(50),
      }),
    )
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db.select().from(order).limit(input.limit);
      return { items: rows };
    }),
});
