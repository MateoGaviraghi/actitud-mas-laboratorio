import { ChevronLeft, Construction } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { EmptyState } from '@/components/layout/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { getSessionUser } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export default async function AdminUbPage() {
  const me = await getSessionUser();
  if (me?.role !== 'admin') redirect('/');

  return (
    <>
      <PageHeader
        breadcrumb={
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 text-[var(--color-fg-muted)] text-xs hover:text-[var(--color-primary)]"
          >
            <ChevronLeft className="h-3 w-3" />
            Administración
          </Link>
        }
        title="Valor de UB"
        description="Actualizar el valor de la Unidad Bioquímica por obra social."
      />
      <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)]">
        <EmptyState
          icon={Construction}
          title="En construcción (Phase 1.5)"
          description="La edición de valores UB está en el roadmap de Phase 1.5. Por ahora podés ver los vigentes en /obras-sociales y editarlos directamente en Supabase."
        />
      </section>
    </>
  );
}
