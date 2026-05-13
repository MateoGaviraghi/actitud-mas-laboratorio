import { ClipboardList, DollarSign, TrendingUp, Users } from 'lucide-react';

import { MoneyDisplay } from '@/components/domain/money-display';
import { StatusPill } from '@/components/domain/status-pill';
import { PageHeader } from '@/components/layout/page-header';
import { Money } from '@/lib/money';
import { getServerTrpc } from '@/lib/trpc-server';

export const dynamic = 'force-dynamic';

type OrderStatus =
  | 'borrador'
  | 'confirmada'
  | 'en_proceso'
  | 'resultados_cargados'
  | 'emitida'
  | 'entregada'
  | 'anulada';

type Order = {
  id: number;
  orderDate: string;
  status: OrderStatus;
  totalParticular: string;
  insurerName: string;
};

export default async function ReportsPage() {
  const trpc = await getServerTrpc();
  // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
  const orders = (await (trpc as any).orders.list.query({ limit: 200 })) as Order[];

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const last30 = new Date(today);
  last30.setDate(last30.getDate() - 30);

  const todayCount = orders.filter((o) => new Date(o.orderDate) >= today).length;
  const last30Count = orders.filter((o) => new Date(o.orderDate) >= last30).length;
  const emittedCount = orders.filter((o) => o.status === 'emitida').length;

  const recentParticular = Money.toWire(
    orders
      .filter((o) => new Date(o.orderDate) >= last30)
      .reduce((acc, o) => Money.add(acc, Money.of(o.totalParticular)), Money.zero()),
  );

  // by status
  const byStatusMap = new Map<OrderStatus, number>();
  for (const o of orders) {
    byStatusMap.set(o.status, (byStatusMap.get(o.status) ?? 0) + 1);
  }
  const byStatus = Array.from(byStatusMap.entries())
    .map(([status, count]) => ({ status, count }))
    .sort((a, b) => b.count - a.count);

  // by insurer
  const byInsurerMap = new Map<string, { count: number; revenue: string }>();
  for (const o of orders) {
    const current = byInsurerMap.get(o.insurerName) ?? { count: 0, revenue: '0.00' };
    byInsurerMap.set(o.insurerName, {
      count: current.count + 1,
      revenue: Money.toWire(Money.add(Money.of(current.revenue), Money.of(o.totalParticular))),
    });
  }
  const byInsurer = Array.from(byInsurerMap.entries())
    .map(([insurerName, v]) => ({ insurerName, ...v }))
    .sort((a, b) => b.count - a.count);

  return (
    <>
      <PageHeader title="Reportes" description="Métricas operativas y de facturación." />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard icon={ClipboardList} label="Órdenes hoy" value={todayCount.toString()} />
        <KpiCard icon={TrendingUp} label="Órdenes 30 días" value={last30Count.toString()} />
        <KpiCard icon={Users} label="Total órdenes" value={orders.length.toString()} />
        <KpiCard
          icon={DollarSign}
          label="Facturación 30 días"
          value={<MoneyDisplay value={recentParticular} className="font-semibold text-2xl" />}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)]">
          <header className="border-[var(--color-border)] border-b px-5 py-3">
            <h2 className="font-semibold text-[var(--color-fg)] text-sm">Por estado</h2>
          </header>
          {byStatus.length === 0 ? (
            <p className="px-5 py-8 text-center text-[var(--color-fg-muted)] text-sm">Sin datos.</p>
          ) : (
            <table className="w-full text-sm">
              <tbody>
                {byStatus.map((s) => (
                  <tr
                    key={s.status}
                    className="border-[var(--color-border)] border-b last:border-0"
                  >
                    <td className="px-5 py-2.5">
                      <StatusPill status={s.status} />
                    </td>
                    <td className="px-5 py-2.5 text-right tabular font-mono text-[var(--color-fg)]">
                      {s.count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)]">
          <header className="border-[var(--color-border)] border-b px-5 py-3">
            <h2 className="font-semibold text-[var(--color-fg)] text-sm">Por obra social</h2>
          </header>
          {byInsurer.length === 0 ? (
            <p className="px-5 py-8 text-center text-[var(--color-fg-muted)] text-sm">Sin datos.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-[var(--color-border)] border-b bg-[var(--color-bg-subtle)] text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
                  <th className="px-5 py-2 text-left font-medium">Obra social</th>
                  <th className="px-5 py-2 text-right font-medium">Órdenes</th>
                  <th className="px-5 py-2 text-right font-medium">Particular</th>
                </tr>
              </thead>
              <tbody>
                {byInsurer.map((i) => (
                  <tr
                    key={i.insurerName}
                    className="border-[var(--color-border)] border-b last:border-0"
                  >
                    <td className="px-5 py-2.5 text-[var(--color-fg)]">{i.insurerName}</td>
                    <td className="px-5 py-2.5 text-right tabular font-mono">{i.count}</td>
                    <td className="px-5 py-2.5 text-right">
                      <MoneyDisplay value={i.revenue} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      <div className="mt-6 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-5 shadow-[var(--shadow-xs)]">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="font-medium text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
              Total cargado (Particular)
            </p>
            <p className="mt-1.5 text-lg">
              <MoneyDisplay
                value={Money.toWire(
                  orders.reduce(
                    (acc, o) => Money.add(acc, Money.of(o.totalParticular)),
                    Money.zero(),
                  ),
                )}
                emphasis
              />
            </p>
          </div>
          <div>
            <p className="font-medium text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
              Informes emitidos
            </p>
            <p className="mt-1.5 tabular font-mono font-semibold text-lg">{emittedCount}</p>
          </div>
        </div>
      </div>
    </>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof ClipboardList;
  label: string;
  value: string | React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-5 shadow-[var(--shadow-xs)]">
      <div className="flex items-start justify-between">
        <p className="font-medium text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
          {label}
        </p>
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--color-bg-subtle)] text-[var(--color-fg-muted)]">
          <Icon className="h-4 w-4" strokeWidth={1.75} />
        </div>
      </div>
      <p className="mt-3 tabular font-mono font-semibold text-2xl text-[var(--color-fg)] tracking-tight">
        {value}
      </p>
    </div>
  );
}
