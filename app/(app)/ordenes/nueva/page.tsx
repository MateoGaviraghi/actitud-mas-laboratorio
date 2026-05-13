import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';

import { PageHeader } from '@/components/layout/page-header';

export const dynamic = 'force-dynamic';

export default function NewOrderPage() {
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
        title="Nueva orden"
        description="Crear orden manual. La grilla NBU completa llega en Phase 1.5."
      />

      <section className="rounded-lg border border-[var(--color-warning)]/15 bg-[var(--color-warning-soft)] p-5 text-sm text-[var(--color-warning)]">
        <p className="font-medium">Formulario en construcción</p>
        <p className="mt-1 leading-relaxed">
          El formulario de creación de orden con la grilla NBU está en Phase 1.5. Mientras tanto
          podés navegar las órdenes existentes en{' '}
          <Link href="/ordenes" className="underline hover:no-underline">
            /ordenes
          </Link>
          .
        </p>
      </section>
    </>
  );
}
