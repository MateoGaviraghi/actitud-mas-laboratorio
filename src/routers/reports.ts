import { TRPCError } from '@trpc/server';
import { z } from 'zod';

import { idSchema } from '@lab/shared/validators';

import { getAdminClient } from '@/db/admin';
import { getOrderById, getOrderLines, markOrderEmitted } from '@/db/queries/orders';
import { getResultsByOrder } from '@/db/queries/results';
import { renderInformePdf } from '@/pdf/render';
import { requireAction, router } from '@/trpc/init';

export const reportsRouter = router({
  /**
   * Render + sign + upload the PDF, mark order as emitida. Returns the
   * storage path so the client can fetch it via `signedUrl` or the
   * /api/orders/[id]/pdf streaming endpoint.
   */
  emit: requireAction('report.emit')
    .input(z.object({ orderId: idSchema }))
    .mutation(async ({ ctx, input }) => {
      const order = await getOrderById(ctx.db, input.orderId);
      if (!order) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Orden no encontrada' });
      }
      if (order.order.status === 'emitida') {
        throw new TRPCError({ code: 'CONFLICT', message: 'El informe ya fue emitido' });
      }

      const [lines, resultsRows] = await Promise.all([
        getOrderLines(ctx.db, input.orderId),
        getResultsByOrder(ctx.db, input.orderId),
      ]);

      const measurableLines = lines.filter((l) => l.practiceId != null);
      const measuredCount = resultsRows.filter(
        (r) => r.result?.valueNumeric != null || r.result?.valueText != null,
      ).length;
      if (measurableLines.length > 0 && measuredCount === 0) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'Cargá al menos un resultado antes de emitir',
        });
      }

      const buffer = await renderInformePdf(ctx.db, {
        order: order.order,
        patient: order.patient,
        insurer: order.insurer,
        lines,
        results: resultsRows,
        signedBy: { name: ctx.session.email, role: ctx.session.role },
      });

      const admin = getAdminClient();
      const fileName = `${String(order.order.protocolNumber).padStart(8, '0')}.pdf`;
      const path = `${order.order.id}/${fileName}`;
      const { error: uploadErr } = await admin.storage
        .from('reports')
        .upload(path, buffer, { contentType: 'application/pdf', upsert: true });
      if (uploadErr) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: `No pudimos guardar el PDF: ${uploadErr.message}`,
        });
      }

      await markOrderEmitted(ctx.db, input.orderId, {
        pdfReportPath: path,
        pdfReportSignedBy: ctx.session.userId,
      });

      return { ok: true, path };
    }),

  /**
   * Generate a signed URL for the stored PDF, scoped to TTL seconds. Used by
   * any front button that needs to expose a direct link (auto-open in a new
   * tab after emit, "Descargar PDF" once emitted).
   */
  signedUrl: requireAction('report.emit')
    .input(
      z.object({
        orderId: idSchema,
        ttlSeconds: z.number().int().min(60).max(86_400).default(900),
      }),
    )
    .query(async ({ ctx, input }) => {
      const order = await getOrderById(ctx.db, input.orderId);
      if (!order) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Orden no encontrada' });
      }
      if (!order.order.pdfReportPath) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Aún no hay un PDF emitido' });
      }
      const admin = getAdminClient();
      const { data, error } = await admin.storage
        .from('reports')
        .createSignedUrl(order.order.pdfReportPath, input.ttlSeconds);
      if (error || !data) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'No se pudo generar el enlace',
        });
      }
      return { url: data.signedUrl, expiresInSeconds: input.ttlSeconds };
    }),
});
