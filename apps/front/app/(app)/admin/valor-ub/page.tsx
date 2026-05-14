import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { PageHeader } from '@/components/layout/page-header';
import { getSessionUser } from '@/lib/auth/session';
import { getServerTrpc } from '@/lib/trpc-server';

import { UbEditor } from './ub-editor';

export const dynamic = 'force-dynamic';

export type UbRow = {
  insurerId: number;
  insurerCode: string;
  insurerName: string;
  requiresAuthorization: boolean;
  currentValue: string | null;
  validFrom: string | null;
};

export default async function AdminUbPage() {
  const me = await getSessionUser();
  if (me?.role !== 'admin') redirect('/');

  const trpc = await getServerTrpc();
  // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
  const rows = (await (trpc as any).insurers.listWithCurrentUb.query()) as UbRow[];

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
        description="Actualizar el valor de la Unidad Bioquímica por obra social. Cada actualización cierra el período anterior y abre uno nuevo con la fecha de vigencia que indiques. Las órdenes existentes no se recalculan."
      />

      <UbEditor rows={rows} />
    </>
  );
}
