import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { PageHeader } from '@/components/layout/page-header';
import { getSessionUser } from '@/lib/auth/session';
import { getServerTrpc } from '@/lib/trpc-server';

import { LabConfigForm } from './lab-config-form';

export const dynamic = 'force-dynamic';

export default async function AdminLabConfigPage() {
  const me = await getSessionUser();
  if (me?.role !== 'admin') redirect('/');

  const trpc = await getServerTrpc();
  // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
  const current = (await (trpc as any).labConfig.get.query()) as {
    legalName: string;
    cuit: string;
    streetAddress: string;
    city: string;
    province: string;
    phone: string | null;
    email: string | null;
    signingProfessionalName: string;
    signingProfessionalMp: string;
    logoUrl: string | null;
    shortName: string | null;
  } | null;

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
        title="Datos del laboratorio"
        description="Información que figura en el header del informe firmado. Los cambios aplican a todos los informes que se emitan a partir del próximo guardado."
      />

      <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-6 shadow-[var(--shadow-xs)]">
        <LabConfigForm
          defaults={{
            legalName: current?.legalName ?? '',
            cuit: current?.cuit ?? '',
            streetAddress: current?.streetAddress ?? '',
            city: current?.city ?? 'Santa Fe',
            province: current?.province ?? 'Santa Fe',
            phone: current?.phone ?? '',
            email: current?.email ?? '',
            signingProfessionalName: current?.signingProfessionalName ?? '',
            signingProfessionalMp: current?.signingProfessionalMp ?? '',
            logoUrl: current?.logoUrl ?? '',
            shortName: current?.shortName ?? '',
          }}
        />
      </section>
    </>
  );
}
