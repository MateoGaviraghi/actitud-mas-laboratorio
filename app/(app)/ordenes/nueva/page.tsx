import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';

import { PageHeader } from '@/components/layout/page-header';
import { getServerTrpc } from '@/lib/trpc-server';

import { NewOrderForm } from './new-order-form';

export const dynamic = 'force-dynamic';

type Insurer = { id: number; code: string; name: string };

export default async function NewOrderPage() {
  const trpc = await getServerTrpc();
  // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
  const api = trpc as any;
  const insurersRaw = (await api.insurers.list.query({ onlyActive: true })) as Array<{
    id: number;
    code: string;
    name: string;
  }>;
  const insurers: Insurer[] = insurersRaw.map((i) => ({
    id: i.id,
    code: i.code,
    name: i.name,
  }));
  const ubRows = (await api.insurers.listWithCurrentUb.query()) as Array<{
    insurerCode: string;
    currentValue: string | null;
  }>;
  const ubParticular = ubRows.find((r) => r.insurerCode === 'PARTICULAR')?.currentValue ?? '0.00';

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
        description="Seleccioná paciente, obra social y prácticas. Los actos bioquímicos se inyectan al guardar."
      />
      <NewOrderForm insurers={insurers} ubParticular={ubParticular} />
    </>
  );
}
