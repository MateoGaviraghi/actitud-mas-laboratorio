import { ClipboardList } from 'lucide-react';
import Link from 'next/link';

import { DownloadPdfButton } from '@/components/domain/download-pdf-button';
import { MoneyDisplay } from '@/components/domain/money-display';
import { StatusPill } from '@/components/domain/status-pill';
import { EmptyState } from '@/components/layout/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { getServerTrpc } from '@/lib/trpc-server';

import { OrdersFilters } from './filters';

type Props = {
  searchParams: Promise<{
    status?: string;
    insurer?: string;
    from?: string;
    to?: string;
    q?: string;
  }>;
};

export const dynamic = 'force-dynamic';

const VALID_STATUSES = [
  'borrador',
  'confirmada',
  'en_proceso',
  'resultados_cargados',
  'emitida',
  'entregada',
  'anulada',
] as const;
type OrderStatus = (typeof VALID_STATUSES)[number];

function formatDateTime(d: string | Date): string {
  const date = typeof d === 'string' ? new Date(d) : d;
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const mi = String(date.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${mi}`;
}

export default async function OrdersPage({ searchParams }: Props) {
  const sp = await searchParams;
  const status =
    sp.status && (VALID_STATUSES as readonly string[]).includes(sp.status)
      ? [sp.status as OrderStatus]
      : undefined;
  const insurerId = sp.insurer ? Number.parseInt(sp.insurer, 10) : undefined;

  const trpc = await getServerTrpc();
  // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
  const api = trpc as any;
  const [orders, insurers] = await Promise.all([
    api.orders.list.query({
      limit: 100,
      status,
      insurerId,
      dateFrom: sp.from,
      dateTo: sp.to,
      search: sp.q,
    }) as Promise<
      Array<{
        id: number;
        protocolNumber: number;
        orderDate: string;
        status: OrderStatus;
        totalParticular: string;
        totalInsurer: string;
        patientFullName: string;
        patientDni: string;
        insurerName: string;
      }>
    >,
    api.insurers.list.query() as Promise<Array<{ id: number; name: string }>>,
  ]);

  return (
    <>
      <PageHeader
        title="Órdenes"
        description={`${orders.length} órdenes`}
        actions={
          <Button asChild>
            <Link href="/ordenes/nueva">Nueva orden</Link>
          </Button>
        }
      />

      <OrdersFilters insurers={insurers} />

      {orders.length === 0 ? (
        <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)]">
          <EmptyState
            icon={ClipboardList}
            title="Sin órdenes"
            description="No hay órdenes que coincidan con los filtros."
          />
        </section>
      ) : (
        <section className="overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)]">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-[var(--color-border)] border-b bg-[var(--color-bg-subtle)] text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
                <th className="px-5 py-2.5 text-left font-medium">Protocolo</th>
                <th className="px-5 py-2.5 text-left font-medium">Paciente</th>
                <th className="px-5 py-2.5 text-left font-medium">Obra social</th>
                <th className="px-5 py-2.5 text-left font-medium">Fecha</th>
                <th className="px-5 py-2.5 text-right font-medium">$ Particular</th>
                <th className="px-5 py-2.5 text-left font-medium">Estado</th>
                <th className="px-5 py-2.5 text-right font-medium">PDF</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr
                  key={o.id}
                  className="border-[var(--color-border)] border-b transition-colors last:border-0 hover:bg-[var(--color-bg-subtle)]"
                >
                  <td className="tabular px-5 py-3 font-mono text-xs">
                    <Link
                      href={`/ordenes/${o.id}`}
                      className="text-[var(--color-primary)] hover:underline"
                    >
                      #{String(o.protocolNumber).padStart(5, '0')}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-[var(--color-fg)]">{o.patientFullName}</td>
                  <td className="px-5 py-3 text-[var(--color-fg-muted)] text-xs">
                    {o.insurerName}
                  </td>
                  <td className="tabular px-5 py-3 font-mono text-[var(--color-fg-muted)] text-xs">
                    {formatDateTime(o.orderDate)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <MoneyDisplay value={o.totalParticular} />
                  </td>
                  <td className="px-5 py-3">
                    <StatusPill status={o.status} />
                  </td>
                  <td className="px-5 py-3 text-right">
                    {o.status === 'emitida' ? <DownloadPdfButton orderId={o.id} /> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}
