import { ChevronLeft, FileText, FlaskConical } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { MoneyDisplay } from '@/components/domain/money-display';
import { StatusPill } from '@/components/domain/status-pill';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getSessionUser } from '@/lib/auth/session';
import { getServerTrpc } from '@/lib/trpc-server';

type Props = { params: Promise<{ id: string }> };

export const dynamic = 'force-dynamic';

function formatDateTime(d: string | Date): string {
  const date = typeof d === 'string' ? new Date(d) : d;
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const mi = String(date.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${mi}`;
}

export default async function OrderDetailPage({ params }: Props) {
  const { id: idParam } = await params;
  const id = Number.parseInt(idParam, 10);
  if (!Number.isFinite(id)) notFound();

  const user = await getSessionUser();
  const trpc = await getServerTrpc();
  // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
  const api = trpc as any;

  let detail: {
    order: {
      id: number;
      protocolNumber: number;
      orderDate: string;
      status:
        | 'borrador'
        | 'confirmada'
        | 'en_proceso'
        | 'resultados_cargados'
        | 'emitida'
        | 'entregada'
        | 'anulada';
      origin: string;
      isUrgent: boolean;
      diagnosis: string | null;
      referringDoctorName: string | null;
      referringDoctorMp: string | null;
      insuranceAffiliateNumber: string | null;
      totalParticular: string;
      totalInsurer: string;
      totalPatientCopay: string;
      ubValueUsed: string;
      notes: string | null;
    };
    patient: { id: number; dni: string; firstName: string; lastName: string };
    insurer: { id: number; code: string; name: string };
  };
  try {
    detail = await api.orders.byId.query({ id });
  } catch {
    notFound();
  }

  const lines = (await api.orders.lines.query({ orderId: id })) as Array<{
    id: number;
    nbuCodeSnapshot: string;
    nameSnapshot: string;
    unitsSnapshot: string;
    priceParticular: string;
    priceInsurer: string;
    authorizationStatus: string;
  }>;

  const protocol = String(detail.order.protocolNumber).padStart(5, '0');
  const canEnterResults = user?.role === 'admin' || user?.role === 'bioquimico';
  const showEmitButton =
    detail.order.status !== 'emitida' &&
    detail.order.status !== 'entregada' &&
    detail.order.status !== 'anulada';

  return (
    <>
      <PageHeader
        breadcrumb={
          <Link
            href="/ordenes"
            className="inline-flex items-center gap-1 text-[var(--color-fg-muted)] text-xs hover:text-[var(--color-primary)]"
          >
            <ChevronLeft className="h-3 w-3" />
            Órdenes
          </Link>
        }
        title={`Orden #${protocol}`}
        description={`${detail.patient.lastName}, ${detail.patient.firstName} · DNI ${detail.patient.dni} · ${detail.insurer.name}`}
        actions={
          <>
            <StatusPill status={detail.order.status} />
            {canEnterResults && showEmitButton && (
              <Button asChild variant="outline">
                <Link href={`/ordenes/${id}/resultados`}>
                  <FlaskConical className="h-4 w-4" />
                  Cargar resultados
                </Link>
              </Button>
            )}
            {showEmitButton && canEnterResults && (
              <Button asChild>
                <Link href={`/ordenes/${id}/informe`}>
                  <FileText className="h-4 w-4" />
                  Emitir informe
                </Link>
              </Button>
            )}
          </>
        }
      />

      <Tabs defaultValue="datos">
        <TabsList>
          <TabsTrigger value="datos">Datos</TabsTrigger>
          <TabsTrigger value="lineas">Prácticas ({lines.length})</TabsTrigger>
          <TabsTrigger value="totales">Totales</TabsTrigger>
        </TabsList>

        <TabsContent value="datos">
          <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-6 shadow-[var(--shadow-xs)]">
            <dl className="grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2">
              <Field label="Protocolo" value={`#${protocol}`} mono />
              <Field label="Fecha" value={formatDateTime(detail.order.orderDate)} mono />
              <Field
                label="Origen"
                value={detail.order.origin + (detail.order.isUrgent ? ' (urgente)' : '')}
              />
              <Field label="Obra social" value={detail.insurer.name} />
              <Field label="Afiliado #" value={detail.order.insuranceAffiliateNumber ?? '—'} mono />
              <Field
                label="Médico solicitante"
                value={
                  detail.order.referringDoctorName
                    ? `${detail.order.referringDoctorName}${detail.order.referringDoctorMp ? ` (M.P. ${detail.order.referringDoctorMp})` : ''}`
                    : '—'
                }
              />
              <Field label="Diagnóstico" value={detail.order.diagnosis ?? '—'} fullWidth />
              <Field label="Notas" value={detail.order.notes ?? '—'} fullWidth />
            </dl>
          </section>
        </TabsContent>

        <TabsContent value="lineas">
          <section className="overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)]">
            {lines.length === 0 ? (
              <p className="px-5 py-8 text-center text-[var(--color-fg-muted)] text-sm">
                Sin prácticas cargadas.
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-[var(--color-border)] border-b bg-[var(--color-bg-subtle)] text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
                    <th className="px-5 py-2 text-left font-medium">Código</th>
                    <th className="px-5 py-2 text-left font-medium">Práctica</th>
                    <th className="px-5 py-2 text-right font-medium">UB</th>
                    <th className="px-5 py-2 text-right font-medium">$ Particular</th>
                    <th className="px-5 py-2 text-right font-medium">$ OS</th>
                    <th className="px-5 py-2 text-left font-medium">Autorización</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((l) => (
                    <tr key={l.id} className="border-[var(--color-border)] border-b last:border-0">
                      <td className="tabular px-5 py-2.5 font-mono text-[var(--color-fg-muted)] text-xs">
                        {l.nbuCodeSnapshot}
                      </td>
                      <td className="px-5 py-2.5 text-[var(--color-fg)]">{l.nameSnapshot}</td>
                      <td className="tabular px-5 py-2.5 text-right font-mono text-xs">
                        {l.unitsSnapshot}
                      </td>
                      <td className="px-5 py-2.5 text-right">
                        <MoneyDisplay value={l.priceParticular} />
                      </td>
                      <td className="px-5 py-2.5 text-right">
                        <MoneyDisplay value={l.priceInsurer} />
                      </td>
                      <td className="px-5 py-2.5 text-[var(--color-fg-muted)] text-xs">
                        {l.authorizationStatus.replace(/_/g, ' ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </TabsContent>

        <TabsContent value="totales">
          <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-6 shadow-[var(--shadow-xs)]">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div>
                <p className="text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
                  Total Particular
                </p>
                <p className="mt-1.5 text-lg">
                  <MoneyDisplay value={detail.order.totalParticular} emphasis />
                </p>
              </div>
              <div>
                <p className="text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
                  Total Obra Social
                </p>
                <p className="mt-1.5 text-lg">
                  <MoneyDisplay value={detail.order.totalInsurer} emphasis />
                </p>
              </div>
              <div>
                <p className="text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
                  Copago Paciente
                </p>
                <p className="mt-1.5 text-lg">
                  <MoneyDisplay value={detail.order.totalPatientCopay} emphasis />
                </p>
              </div>
            </div>
            <p className="mt-4 text-[var(--color-fg-muted)] text-xs">
              UB usada al momento de la orden:{' '}
              <span className="tabular font-mono">{detail.order.ubValueUsed}</span>
            </p>
          </section>
        </TabsContent>
      </Tabs>
    </>
  );
}

function Field({
  label,
  value,
  mono,
  fullWidth,
}: {
  label: string;
  value: string;
  mono?: boolean;
  fullWidth?: boolean;
}) {
  return (
    <div className={fullWidth ? 'md:col-span-2' : ''}>
      <dt className="text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">{label}</dt>
      <dd
        className={`mt-1 text-[var(--color-fg)] text-sm ${mono ? 'tabular font-mono text-xs' : ''}`}
      >
        {value}
      </dd>
    </div>
  );
}
