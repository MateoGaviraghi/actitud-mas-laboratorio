import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';

import { PageHeader } from '@/components/layout/page-header';
import { getSessionUser } from '@/lib/auth/session';
import type { RangeRule } from '@/lib/reference-range';
import { getServerTrpc } from '@/lib/trpc-server';

import { ResultsForm } from './results-form';

type Props = { params: Promise<{ id: string }> };

export const dynamic = 'force-dynamic';

export type ResultLine = {
  lineId: number;
  nbuCode: string;
  name: string;
  defaultValue: string;
  methodology: string;
  notes: string;
  unit: string | null;
  rule: RangeRule | null;
};

export default async function ResultsPage({ params }: Props) {
  const { id: idStr } = await params;
  const id = Number.parseInt(idStr, 10);
  if (!Number.isFinite(id)) notFound();

  const user = await getSessionUser();
  if (!user || (user.role !== 'admin' && user.role !== 'bioquimico')) {
    redirect(`/ordenes/${id}`);
  }

  const trpc = await getServerTrpc();
  // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
  const api = trpc as any;

  let order: {
    order: { protocolNumber: number };
    patient: { firstName: string; lastName: string };
  };
  let lines: ResultLine[];
  try {
    order = await api.orders.byId.query({ id });
    const data = (await api.results.byOrder.query({ orderId: id })) as { lines: ResultLine[] };
    lines = data.lines;
  } catch {
    notFound();
  }

  const protocol = String(order.order.protocolNumber).padStart(5, '0');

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
        title="Cargar resultados"
        description={`Protocolo N° ${protocol} · ${order.patient.lastName}, ${order.patient.firstName}`}
      />
      <ResultsForm orderId={id} lines={lines} />
    </>
  );
}
