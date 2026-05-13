import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { StatusPill } from '@/components/domain/status-pill';
import { PageHeader } from '@/components/layout/page-header';
import { getSessionUser } from '@/lib/auth/session';
import { getServerTrpc } from '@/lib/trpc-server';

import { EmitirInformePanel } from './emit-panel';

type Props = { params: Promise<{ id: string }> };

export const dynamic = 'force-dynamic';

type OrderStatus =
  | 'borrador'
  | 'confirmada'
  | 'en_proceso'
  | 'resultados_cargados'
  | 'emitida'
  | 'entregada'
  | 'anulada';

export default async function InformePage({ params }: Props) {
  const { id: idStr } = await params;
  const id = Number.parseInt(idStr, 10);
  if (!Number.isFinite(id)) notFound();

  const trpc = await getServerTrpc();
  // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
  const api = trpc as any;

  let data: {
    order: { protocolNumber: number; status: OrderStatus; pdfReportPath: string | null };
    patient: { firstName: string; lastName: string };
  };
  try {
    data = await api.orders.byId.query({ id });
  } catch {
    notFound();
  }

  const user = await getSessionUser();
  const canEmit = user?.role === 'admin' || user?.role === 'bioquimico';
  const emitted = data.order.status === 'emitida';
  const protocol = String(data.order.protocolNumber).padStart(5, '0');

  return (
    <>
      <PageHeader
        breadcrumb={
          <Link
            href={`/ordenes/${id}`}
            className="inline-flex items-center gap-1 text-[var(--color-fg-muted)] text-xs hover:text-[var(--color-primary)]"
          >
            <ChevronLeft className="h-3 w-3" />
            Volver a la orden
          </Link>
        }
        title="Informe"
        description={`Protocolo N° ${protocol} · ${data.patient.lastName}, ${data.patient.firstName}`}
        actions={<StatusPill status={data.order.status} />}
      />
      <EmitirInformePanel orderId={id} emitted={emitted} canEmit={!!canEmit} />
    </>
  );
}
