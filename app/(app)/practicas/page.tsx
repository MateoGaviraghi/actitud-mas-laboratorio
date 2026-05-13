import { FlaskConical } from 'lucide-react';

import { EmptyState } from '@/components/layout/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { getServerTrpc } from '@/lib/trpc-server';

import { PracticeSearchBar } from './search-bar';

type Props = { searchParams: Promise<{ q?: string }> };

export const dynamic = 'force-dynamic';

type Practice = {
  id: number;
  nbuCode: string;
  name: string;
  section: string | null;
  units: string;
  isSpecialAct: boolean;
};

export default async function PracticesPage({ searchParams }: Props) {
  const { q } = await searchParams;
  const query = q?.trim() ?? '';
  const trpc = await getServerTrpc();
  // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
  const practices = (await (trpc as any).practices.search.query({
    query,
    limit: 500,
  })) as Practice[];

  const grouped = practices.reduce<Record<string, Practice[]>>((acc, p) => {
    const key = p.section ?? 'Sin categoría';
    if (!acc[key]) acc[key] = [];
    acc[key]?.push(p);
    return acc;
  }, {});

  const sections = Object.keys(grouped).sort();

  return (
    <>
      <PageHeader
        title="Catálogo NBU"
        description={`${practices.length} prácticas activas en el catálogo.`}
      />

      <div className="mb-4 max-w-2xl">
        <PracticeSearchBar defaultValue={query} />
      </div>

      {practices.length === 0 ? (
        <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)]">
          <EmptyState
            icon={FlaskConical}
            title={query ? 'Sin resultados' : 'Catálogo vacío'}
            description={
              query
                ? `No encontramos prácticas que coincidan con "${query}".`
                : 'Importá el catálogo NBU para empezar.'
            }
          />
        </section>
      ) : (
        <div className="space-y-6">
          {sections.map((section) => (
            <section
              key={section}
              className="overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)]"
            >
              <header className="border-[var(--color-border)] border-b bg-[var(--color-bg-subtle)] px-5 py-2.5">
                <h2 className="font-semibold text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
                  {section}
                  <span className="ml-2 font-normal text-[var(--color-fg-subtle)]">
                    {grouped[section]?.length ?? 0}
                  </span>
                </h2>
              </header>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-[var(--color-border)] border-b text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
                    <th className="w-[100px] px-5 py-2 text-left font-medium">Código</th>
                    <th className="px-5 py-2 text-left font-medium">Práctica</th>
                    <th className="w-[80px] px-5 py-2 text-right font-medium">UB</th>
                    <th className="w-[100px] px-5 py-2 text-center font-medium">Tipo</th>
                  </tr>
                </thead>
                <tbody>
                  {grouped[section]?.map((p) => (
                    <tr
                      key={p.id}
                      className="border-[var(--color-border)] border-b transition-colors last:border-0 hover:bg-[var(--color-bg-subtle)]"
                    >
                      <td className="tabular px-5 py-2.5 font-mono text-[var(--color-fg-muted)] text-xs">
                        {p.nbuCode}
                      </td>
                      <td className="px-5 py-2.5 text-[var(--color-fg)]">{p.name}</td>
                      <td className="tabular px-5 py-2.5 text-right font-mono text-[var(--color-fg)] text-xs">
                        {p.units}
                      </td>
                      <td className="px-5 py-2.5 text-center">
                        {p.isSpecialAct ? (
                          <span className="inline-flex items-center rounded-md border border-[var(--color-warning)]/15 bg-[var(--color-warning-soft)] px-2 py-0.5 font-medium text-[10px] text-[var(--color-warning)] uppercase tracking-wide">
                            Especial
                          </span>
                        ) : (
                          <span className="text-[var(--color-fg-subtle)] text-xs">Rutina</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
