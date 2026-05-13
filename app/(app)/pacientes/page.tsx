import { Users } from 'lucide-react';
import Link from 'next/link';

import { EmptyState } from '@/components/layout/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { getServerTrpc } from '@/lib/trpc-server';

import { PatientSearchBar } from './search-bar';

type Props = { searchParams: Promise<{ q?: string }> };

export const dynamic = 'force-dynamic';

function formatDate(d: string | Date): string {
  const date = typeof d === 'string' ? new Date(d) : d;
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = date.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

const SEX_LABEL: Record<string, string> = { F: 'F', M: 'M', X: 'X' };

export default async function PatientsPage({ searchParams }: Props) {
  const { q } = await searchParams;
  const query = q?.trim() ?? '';
  const trpc = await getServerTrpc();
  // biome-ignore lint/suspicious/noExplicitAny: vanilla client, AppRouter type pending
  const patients = (await (trpc as any).patients.search.query({ query, limit: 50 })) as Array<{
    id: number;
    dni: string;
    firstName: string;
    lastName: string;
    sex: 'F' | 'M' | 'X' | null;
    birthDate: string;
    email: string | null;
  }>;

  return (
    <>
      <PageHeader
        title="Pacientes"
        description="Listado de pacientes registrados."
        actions={
          <Button asChild>
            <Link href="/pacientes/nuevo">Nuevo paciente</Link>
          </Button>
        }
      />

      <div className="mb-4 max-w-2xl">
        <PatientSearchBar defaultValue={query} />
      </div>

      {patients.length === 0 ? (
        <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)]">
          <EmptyState
            icon={Users}
            title={query ? 'Sin resultados' : 'Sin pacientes'}
            description={
              query
                ? `No encontramos pacientes que coincidan con "${query}".`
                : 'Todavía no hay pacientes cargados.'
            }
          />
        </section>
      ) : (
        <section className="overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)]">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-[var(--color-border)] border-b bg-[var(--color-bg-subtle)] text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
                <th className="px-5 py-2.5 text-left font-medium">DNI</th>
                <th className="px-5 py-2.5 text-left font-medium">Apellido, Nombre</th>
                <th className="px-5 py-2.5 text-left font-medium">Sexo</th>
                <th className="px-5 py-2.5 text-left font-medium">Nacimiento</th>
                <th className="px-5 py-2.5 text-left font-medium">Email</th>
              </tr>
            </thead>
            <tbody>
              {patients.map((p) => (
                <tr
                  key={p.id}
                  className="border-[var(--color-border)] border-b transition-colors last:border-0 hover:bg-[var(--color-bg-subtle)]"
                >
                  <td className="px-5 py-3 tabular font-mono text-[var(--color-fg-muted)] text-xs">
                    {p.dni}
                  </td>
                  <td className="px-5 py-3 text-[var(--color-fg)]">
                    {p.lastName}, {p.firstName}
                  </td>
                  <td className="px-5 py-3 text-[var(--color-fg-muted)] text-xs">
                    {p.sex ? SEX_LABEL[p.sex] : '—'}
                  </td>
                  <td className="px-5 py-3 tabular font-mono text-[var(--color-fg-muted)] text-xs">
                    {formatDate(p.birthDate)}
                  </td>
                  <td className="px-5 py-3 text-[var(--color-fg-muted)] text-xs">
                    {p.email ?? '—'}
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
