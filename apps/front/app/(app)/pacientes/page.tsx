import { AlertTriangle, Users } from 'lucide-react';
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

type PatientRow = {
  id: number;
  dni: string;
  firstName: string;
  lastName: string;
  sex: 'F' | 'M' | 'X' | null;
  birthDate: string;
  email: string | null;
};

async function loadPatients(
  query: string,
): Promise<{ ok: true; data: PatientRow[] } | { ok: false; error: string }> {
  try {
    const trpc = await getServerTrpc();
    // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
    const data = (await (trpc as any).patients.search.query({
      query,
      limit: 50,
    })) as PatientRow[];
    return { ok: true, data };
  } catch (err) {
    const e = err as { message?: string; data?: { code?: string; httpStatus?: number } };
    const msg = e.message ?? 'Error desconocido';
    const code = e.data?.code ?? '';
    return { ok: false, error: `${code ? `[${code}] ` : ''}${msg}` };
  }
}

export default async function PatientsPage({ searchParams }: Props) {
  const { q } = await searchParams;
  const query = q?.trim() ?? '';
  const result = await loadPatients(query);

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

      {!result.ok ? (
        <section className="rounded-lg border border-[var(--color-danger)]/15 bg-[var(--color-danger-soft)] p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 text-[var(--color-danger)]" />
            <div>
              <h3 className="font-medium text-[var(--color-danger)] text-sm">
                Error al cargar pacientes
              </h3>
              <p className="mt-1 font-mono text-[var(--color-danger)] text-xs">{result.error}</p>
              <p className="mt-2 text-[var(--color-fg-muted)] text-xs">
                Posibles causas: token de sesión inválido, back no disponible, CORS mal configurado.
              </p>
            </div>
          </div>
        </section>
      ) : result.data.length === 0 ? (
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
              {result.data.map((p) => (
                <tr
                  key={p.id}
                  className="border-[var(--color-border)] border-b transition-colors last:border-0 hover:bg-[var(--color-bg-subtle)]"
                >
                  <td className="tabular px-5 py-3 font-mono text-[var(--color-fg-muted)] text-xs">
                    {p.dni}
                  </td>
                  <td className="px-5 py-3 text-[var(--color-fg)]">
                    {p.lastName}, {p.firstName}
                  </td>
                  <td className="px-5 py-3 text-[var(--color-fg-muted)] text-xs">
                    {p.sex ? SEX_LABEL[p.sex] : '—'}
                  </td>
                  <td className="tabular px-5 py-3 font-mono text-[var(--color-fg-muted)] text-xs">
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
