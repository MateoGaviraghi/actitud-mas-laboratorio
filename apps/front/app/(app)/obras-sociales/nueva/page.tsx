import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { PageHeader } from '@/components/layout/page-header';
import { getSessionUser } from '@/lib/auth/session';

import { InsurerCreateForm } from './insurer-create-form';

export const dynamic = 'force-dynamic';

export default async function NuevaObraSocialPage() {
  const me = await getSessionUser();
  if (me?.role !== 'admin') redirect('/obras-sociales');

  return (
    <>
      <PageHeader
        breadcrumb={
          <Link
            href="/obras-sociales"
            className="inline-flex items-center gap-1 text-[var(--color-fg-muted)] text-xs hover:text-[var(--color-primary)]"
          >
            <ChevronLeft className="h-3 w-3" />
            Obras sociales
          </Link>
        }
        title="Nueva obra social"
        description="Crear una nueva obra social en el catálogo. El valor de UB se carga después desde /admin/valor-ub."
      />

      <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-6 shadow-[var(--shadow-xs)]">
        <InsurerCreateForm />
      </section>
    </>
  );
}
