import { TRPCError } from '@trpc/server';
import { z } from 'zod';

import { idSchema } from '@lab/shared/validators';

import { getAdminClient } from '@/db/admin';
import {
  type OrderDetail,
  getOrderById,
  getOrderLines,
  listEmittedOrderIds,
  markOrderEmitted,
  setOrderPdfPath,
} from '@/db/queries/orders';
import { getResultsByOrder } from '@/db/queries/results';
import type { Db } from '@/db/client';
import { renderInformePdf } from '@/pdf/render';
import { requireAction, router } from '@/trpc/init';

const BUCKET = 'reports';

function buildPdfPath(orderId: number, protocolNumber: number): string {
  const fileName = `${String(protocolNumber).padStart(8, '0')}.pdf`;
  return `${orderId}/${fileName}`;
}

/**
 * Renders the informe PDF for an order, uploads it to Storage (overwriting
 * any existing blob at the same path), and returns the storage path.
 * Shared by `emit`, the self-healing branch of `signedUrl`, and the bulk
 * `regenerateAll` admin flow.
 */
async function renderAndUploadOrderPdf(
  db: Db,
  signedBy: { name: string; role: 'admin' | 'recepcion' | 'bioquimico' },
  order: OrderDetail,
): Promise<string> {
  const [lines, resultsRows] = await Promise.all([
    getOrderLines(db, order.order.id),
    getResultsByOrder(db, order.order.id),
  ]);

  const buffer = await renderInformePdf(db, {
    order: order.order,
    patient: order.patient,
    insurer: order.insurer,
    lines,
    results: resultsRows,
    signedBy,
  });

  const admin = getAdminClient();
  const path = buildPdfPath(order.order.id, order.order.protocolNumber);
  const { error: uploadErr } = await admin.storage
    .from(BUCKET)
    .upload(path, buffer, { contentType: 'application/pdf', upsert: true });
  if (uploadErr) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: `No pudimos guardar el PDF: ${uploadErr.message}`,
    });
  }
  return path;
}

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

      const path = await renderAndUploadOrderPdf(
        ctx.db,
        { name: ctx.session.email, role: ctx.session.role },
        order,
      );

      await markOrderEmitted(ctx.db, input.orderId, {
        pdfReportPath: path,
        pdfReportSignedBy: ctx.session.userId,
      });

      return { ok: true, path };
    }),

  /**
   * Generate a signed URL for the stored PDF, scoped to TTL seconds.
   *
   * Self-healing: if the order is `emitida` but the blob is missing from
   * Storage (either `pdfReportPath` is null because the order was emitted
   * before the bucket existed, or `createSignedUrl` returns an error because
   * the file was deleted), we re-render the PDF from current DB state and
   * upload it before returning the URL. `pdfReportIssuedAt` and
   * `pdfReportSignedBy` are preserved — the audit trail for the original
   * emit does not move.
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
      if (order.order.status !== 'emitida') {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Aún no hay un PDF emitido' });
      }

      const admin = getAdminClient();

      // Try the existing path first — the happy path that hits 99% of the time.
      if (order.order.pdfReportPath) {
        const { data, error } = await admin.storage
          .from(BUCKET)
          .createSignedUrl(order.order.pdfReportPath, input.ttlSeconds);
        if (data && !error) {
          return {
            url: data.signedUrl,
            expiresInSeconds: input.ttlSeconds,
            regenerated: false,
          };
        }
        // Fall through to regeneration — the row points at a blob that no
        // longer exists in the bucket.
      }

      // Regenerate. The order is already 'emitida' so it cleared the
      // measurable/measured validation at emit-time; we don't re-validate here.
      const path = await renderAndUploadOrderPdf(
        ctx.db,
        { name: ctx.session.email, role: ctx.session.role },
        order,
      );

      if (path !== order.order.pdfReportPath) {
        await setOrderPdfPath(ctx.db, input.orderId, path);
      }

      const { data, error } = await admin.storage
        .from(BUCKET)
        .createSignedUrl(path, input.ttlSeconds);
      if (error || !data) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'No se pudo generar el enlace',
        });
      }
      return {
        url: data.signedUrl,
        expiresInSeconds: input.ttlSeconds,
        regenerated: true,
      };
    }),

  /**
   * Force regeneration of every emitted order's PDF. Triggered from the
   * admin form when lab_config (header data, signing professional, CUIT,
   * etc.) is edited and the admin chooses to back-propagate the new
   * values to existing informes.
   *
   * Audit trail: `pdfReportIssuedAt` and `pdfReportSignedBy` stay frozen
   * to the original emit. Only the stored PDF blob is overwritten.
   *
   * Returns counts so the front can surface a "X informes regenerados,
   * Y con error" toast.
   */
  regenerateAll: requireAction('lab.update').mutation(async ({ ctx }) => {
    const ids = await listEmittedOrderIds(ctx.db);
    let regenerated = 0;
    const failures: Array<{ orderId: number; error: string }> = [];

    for (const orderId of ids) {
      try {
        const order = await getOrderById(ctx.db, orderId);
        if (!order) continue;
        const path = await renderAndUploadOrderPdf(
          ctx.db,
          { name: ctx.session.email, role: ctx.session.role },
          order,
        );
        if (path !== order.order.pdfReportPath) {
          await setOrderPdfPath(ctx.db, orderId, path);
        }
        regenerated += 1;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        failures.push({ orderId, error: message });
      }
    }

    return {
      total: ids.length,
      regenerated,
      failures,
    };
  }),
});
