import { Stethoscope } from 'lucide-react';
import Link from 'next/link';

import { EmptyState } from '@/components/layout/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { getSessionUser } from '@/lib/auth/session';
import { getServerTrpc } from '@/lib/trpc-server';

export const dynamic = 'force-dynamic';

export default async function DoctorsPage() {
  const user = await getSessionUser();
  const canWrite = user?.role === 'admin' || user?.role === 'recepcion';

  const trpc = await getServerTrpc();
  // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
  const doctors = (await (trpc as any).doctors.list.query({ limit: 100 })) as Array<{
    id: number;
    firstName: string;
    lastName: string;
    matricula: string;
    specialty: string | null;
    phone: string | null;
    email: string | null;
  }>;

  return (
    <>
      <PageHeader
        title="Médicos solicitantes"
        description="Directorio de médicos derivantes."
        actions={
          canWrite && (
            <Button asChild>
              <Link href="/medicos/nuevo">Nuevo médico</Link>
            </Button>
          )
        }
      />

      {doctors.length === 0 ? (
        <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)]">
          <EmptyState
            icon={Stethoscope}
            title="Sin médicos"
            description="Todavía no hay médicos cargados."
          />
        </section>
      ) : (
        <section className="overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)]">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-[var(--color-border)] border-b bg-[var(--color-bg-subtle)] text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
                <th className="px-5 py-2.5 text-left font-medium">Matrícula</th>
                <th className="px-5 py-2.5 text-left font-medium">Apellido, Nombre</th>
                <th className="px-5 py-2.5 text-left font-medium">Especialidad</th>
                <th className="px-5 py-2.5 text-left font-medium">Email</th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((d) => (
                <tr
                  key={d.id}
                  className="border-[var(--color-border)] border-b transition-colors last:border-0 hover:bg-[var(--color-bg-subtle)]"
                >
                  <td className="tabular px-5 py-3 font-mono text-[var(--color-fg-muted)] text-xs">
                    {d.matricula}
                  </td>
                  <td className="px-5 py-3 text-[var(--color-fg)]">
                    {d.lastName}, {d.firstName}
                  </td>
                  <td className="px-5 py-3 text-[var(--color-fg-muted)] text-xs">
                    {d.specialty ?? '—'}
                  </td>
                  <td className="px-5 py-3 text-[var(--color-fg-muted)] text-xs">
                    {d.email ?? '—'}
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
