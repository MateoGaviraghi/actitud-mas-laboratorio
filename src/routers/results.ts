import { TRPCError } from '@trpc/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';

import { idSchema } from '@lab/shared/validators';

import { getOrderById, markOrderResultsLoaded } from '@/db/queries/orders';
import { getPracticesByIds } from '@/db/queries/practices';
import { getResultsByOrder, upsertResult } from '@/db/queries/results';
import { order as orderTable } from '@/db/schema/order';
import { orderPractice } from '@/db/schema/order-practice';
import { patient } from '@/db/schema/patient';
import { type ReferenceValueTemplate, classifyResult, pickRangeRule } from '@/domain/validation';
import { protectedProcedure, requireAction, router } from '@/trpc/init';

const upsertInputSchema = z.object({
  orderPracticeId: idSchema,
  valueNumeric: z.string().trim().optional(),
  valueText: z.string().trim().optional(),
  unit: z.string().trim().max(30).optional(),
  methodology: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const resultsRouter = router({
  byOrder: protectedProcedure
    .input(z.object({ orderId: idSchema }))
    .query(async ({ ctx, input }) => {
      const order = await getOrderById(ctx.db, input.orderId);
      if (!order) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Orden no encontrada' });
      }
      const rows = await getResultsByOrder(ctx.db, input.orderId);

      // Hydrate practice metadata for measurable lines (so the front can pick
      // a reference range rule per line).
      const measurable = rows.filter((r) => r.line.practiceId != null);
      const practices = await getPracticesByIds(
        ctx.db,
        measurable.map((r) => r.line.practiceId).filter((v): v is number => v !== null),
      );
      const practiceById = new Map(practices.map((p) => [p.id, p]));

      const lines = measurable.map((r) => {
        const practiceId = r.line.practiceId;
        const practice = practiceId != null ? practiceById.get(practiceId) : undefined;
        const template = (practice?.referenceValueTemplate ??
          null) as ReferenceValueTemplate | null;
        const rule = template
          ? pickRangeRule(template, {
              sex: order.patient.sex,
              birthDate: order.patient.birthDate,
            })
          : null;
        return {
          lineId: r.line.id,
          nbuCode: r.line.nbuCodeSnapshot,
          name: r.line.nameSnapshot,
          defaultValue: r.result?.valueNumeric?.toString() ?? r.result?.valueText ?? '',
          methodology: r.result?.methodology ?? '',
          notes: r.result?.notes ?? '',
          unit: template?.unit ?? r.result?.unit ?? null,
          rule,
        };
      });

      return { lines };
    }),

  upsert: requireAction('result.upsert')
    .input(upsertInputSchema)
    .mutation(async ({ ctx, input }) => {
      // Resolve practice + patient context to compute reference range + flag.
      let flag: 'normal' | 'low' | 'high' | 'critical_low' | 'critical_high' | undefined;
      let referenceRangeLow: string | undefined;
      let referenceRangeHigh: string | undefined;

      if (input.valueNumeric) {
        const [line] = await ctx.db
          .select()
          .from(orderPractice)
          .where(eq(orderPractice.id, input.orderPracticeId))
          .limit(1);

        if (line?.practiceId) {
          const [practice] = await getPracticesByIds(ctx.db, [line.practiceId]);
          const template = (practice?.referenceValueTemplate ??
            null) as ReferenceValueTemplate | null;

          if (template) {
            const [pat] = await ctx.db
              .select({ sex: patient.sex, birthDate: patient.birthDate })
              .from(patient)
              .innerJoin(orderTable, eq(orderTable.patientId, patient.id))
              .where(and(eq(orderTable.id, line.orderId)))
              .limit(1);

            if (pat) {
              const rule = pickRangeRule(template, {
                sex: pat.sex,
                birthDate: pat.birthDate,
              });
              if (rule) {
                referenceRangeLow = rule.band.low ?? undefined;
                referenceRangeHigh = rule.band.high ?? undefined;
                flag = classifyResult(input.valueNumeric, rule);
              }
            }
          }
        }
      }

      const row = await upsertResult(ctx.db, {
        orderPracticeId: input.orderPracticeId,
        valueNumeric: input.valueNumeric,
        valueText: input.valueText,
        unit: input.unit,
        referenceRangeLow,
        referenceRangeHigh,
        flag,
        methodology: input.methodology,
        notes: input.notes,
        enteredBy: ctx.session.userId,
      });

      return { id: row.id, flag: row.flag };
    }),

  finalize: requireAction('result.upsert')
    .input(z.object({ orderId: idSchema }))
    .mutation(async ({ ctx, input }) => {
      await markOrderResultsLoaded(ctx.db, input.orderId);
      return { ok: true };
    }),
});
