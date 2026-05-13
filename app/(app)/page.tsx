import { ClipboardList, DollarSign, TrendingUp, Users } from 'lucide-react';

import { PageHeader } from '@/components/layout/page-header';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  return (
    <>
      <PageHeader
        title="Inicio"
        description="Vista general del laboratorio. Reportes detallados en /reportes."
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard icon={ClipboardList} label="Órdenes hoy" value="—" />
        <KpiCard icon={TrendingUp} label="Órdenes 30 días" value="—" />
        <KpiCard icon={Users} label="Pacientes" value="—" />
        <KpiCard icon={DollarSign} label="Facturación 30 días" value="—" />
      </div>

      <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-5 shadow-[var(--shadow-xs)]">
        <p className="text-[var(--color-fg-muted)] text-sm">
          Mientras conectamos las KPIs en vivo, usá las pestañas del menú lateral para navegar.
        </p>
      </section>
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
  value: string;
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
