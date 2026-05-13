import { TRPCError } from '@trpc/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

import {
  idSchema,
  orderAddPracticesSchema,
  orderCreateDraftSchema,
  orderStatusSchema,
} from '@lab/shared/validators';

import { getOrderById, getOrderLines, listOrders } from '@/db/queries/orders';
import { order } from '@/db/schema/order';
import { canTransition } from '@/domain/status';
import { protectedProcedure, requireAction, router } from '@/trpc/init';

export const ordersRouter = router({
  list: protectedProcedure
    .input(
      z
        .object({
          limit: z.number().int().min(1).max(200).default(50),
          status: z.array(orderStatusSchema).optional(),
          insurerId: idSchema.optional(),
          dateFrom: z.string().date().optional(),
          dateTo: z.string().date().optional(),
          search: z.string().trim().optional(),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      return listOrders(ctx.db, {
        limit: input?.limit,
        status: input?.status,
        insurerId: input?.insurerId,
        dateFrom: input?.dateFrom ? new Date(`${input.dateFrom}T00:00:00Z`) : undefined,
        dateTo: input?.dateTo ? new Date(`${input.dateTo}T23:59:59Z`) : undefined,
        search: input?.search,
      });
    }),

  byId: protectedProcedure.input(z.object({ id: idSchema })).query(async ({ ctx, input }) => {
    const detail = await getOrderById(ctx.db, input.id);
    if (!detail) throw new TRPCError({ code: 'NOT_FOUND', message: 'Orden no encontrada' });
    return detail;
  }),

  lines: protectedProcedure.input(z.object({ orderId: idSchema })).query(async ({ ctx, input }) => {
    return getOrderLines(ctx.db, input.orderId);
  }),

  createDraft: requireAction('order.create')
    .input(orderCreateDraftSchema)
    .mutation(async ({ ctx, input }) => {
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
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Falló crear orden' });
      }
      return row;
    }),

  addPractices: requireAction('order.create')
    .input(orderAddPracticesSchema)
    .mutation(async () => {
      throw new TRPCError({ code: 'NOT_IMPLEMENTED', message: 'addPractices: Phase 1 (NBU grid)' });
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
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Orden no encontrada' });
      }
      if (!canTransition(current.status, 'confirmada')) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: `No se puede pasar de ${current.status} a confirmada`,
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
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .update(order)
        .set({
          status: 'anulada',
          notes: input.reason,
          updatedAt: new Date(),
        })
        .where(eq(order.id, input.orderId));
      return { ok: true };
    }),
});
