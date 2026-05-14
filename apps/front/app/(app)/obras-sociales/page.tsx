import { Plus, Settings, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

import { InsurerRowActions } from '@/components/domain/insurer-row-actions';
import { MoneyDisplay } from '@/components/domain/money-display';
import { EmptyState } from '@/components/layout/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { getSessionUser } from '@/lib/auth/session';
import { getServerTrpc } from '@/lib/trpc-server';

export const dynamic = 'force-dynamic';

function formatDate(d: string | null): string {
  if (!d) return '—';
  const parts = d.split('-');
  if (parts.length !== 3) return d;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export default async function InsurersPage() {
  const user = await getSessionUser();
  const trpc = await getServerTrpc();
  // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
  const rows = (await (trpc as any).insurers.listWithCurrentUb.query()) as Array<{
    insurerId: number;
    insurerCode: string;
    insurerName: string;
    requiresAuthorization: boolean;
    currentValue: string | null;
    validFrom: string | null;
  }>;

  const isAdmin = user?.role === 'admin';

  return (
    <>
      <PageHeader
        title="Obras sociales"
        description="Listado de obras sociales y valor de UB vigente."
        actions={
          isAdmin && (
            <div className="flex items-center gap-2">
              <Button asChild variant="outline">
                <Link href="/admin/valor-ub">
                  <Settings className="h-4 w-4" />
                  Administrar UB
                </Link>
              </Button>
              <Button asChild>
                <Link href="/obras-sociales/nueva">
                  <Plus className="h-4 w-4" />
                  Nueva
                </Link>
              </Button>
            </div>
          )
        }
      />

      {rows.length === 0 ? (
        <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)]">
          <EmptyState
            icon={ShieldCheck}
            title="Sin obras sociales"
            description="No hay obras sociales activas en el sistema."
          />
        </section>
      ) : (
        <section className="overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)]">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-[var(--color-border)] border-b bg-[var(--color-bg-subtle)] text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
                <th className="px-5 py-2.5 text-left font-medium">Código</th>
                <th className="px-5 py-2.5 text-left font-medium">Nombre</th>
                <th className="px-5 py-2.5 text-right font-medium">UB vigente</th>
                <th className="px-5 py-2.5 text-left font-medium">Vigente desde</th>
                <th className="px-5 py-2.5 text-center font-medium">Auth</th>
                {isAdmin && <th className="px-5 py-2.5 text-right font-medium">Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.insurerId}
                  className="border-[var(--color-border)] border-b transition-colors last:border-0 hover:bg-[var(--color-bg-subtle)]"
                >
                  <td className="tabular px-5 py-3 font-mono text-[var(--color-fg-muted)] text-xs">
                    {r.insurerCode}
                  </td>
                  <td className="px-5 py-3 text-[var(--color-fg)]">{r.insurerName}</td>
                  <td className="px-5 py-3 text-right">
                    {r.currentValue ? (
                      <MoneyDisplay value={r.currentValue} />
                    ) : (
                      <span className="text-[var(--color-warning)] text-xs italic">Sin valor</span>
                    )}
                  </td>
                  <td className="tabular px-5 py-3 font-mono text-[var(--color-fg-muted)] text-xs">
                    {formatDate(r.validFrom)}
                  </td>
                  <td className="px-5 py-3 text-center text-xs">
                    {r.requiresAuthorization ? (
                      <span className="inline-flex items-center rounded-md border border-[var(--color-warning)]/15 bg-[var(--color-warning-soft)] px-2 py-0.5 font-medium text-[10px] text-[var(--color-warning)] uppercase tracking-wide">
                        Requiere
                      </span>
                    ) : (
                      <span className="text-[var(--color-fg-subtle)]">—</span>
                    )}
                  </td>
                  {isAdmin && (
                    <td className="px-5 py-3 text-right">
                      <InsurerRowActions
                        insurer={{
                          insurerId: r.insurerId,
                          insurerCode: r.insurerCode,
                          insurerName: r.insurerName,
                          requiresAuthorization: r.requiresAuthorization,
                        }}
                      />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}
