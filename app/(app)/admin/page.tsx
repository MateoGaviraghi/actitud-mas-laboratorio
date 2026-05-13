import { Building2, ChevronRight, DollarSign, Users } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { PageHeader } from '@/components/layout/page-header';
import { getSessionUser } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

const SECTIONS = [
  {
    href: '/admin/usuarios',
    icon: Users,
    title: 'Usuarios',
    description: 'Invitar, asignar roles y desactivar cuentas.',
  },
  {
    href: '/admin/valor-ub',
    icon: DollarSign,
    title: 'Valor de UB',
    description: 'Configurar el valor de la Unidad Bioquímica por obra social.',
  },
  {
    href: '/admin/config-lab',
    icon: Building2,
    title: 'Datos del laboratorio',
    description: 'Razón social, CUIT, profesional firmante.',
  },
];

export default async function AdminPage() {
  const user = await getSessionUser();
  if (user?.role !== 'admin') redirect('/');

  return (
    <>
      <PageHeader
        title="Administración"
        description="Configuración del sistema y gestión de usuarios."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {SECTIONS.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="group rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-5 shadow-[var(--shadow-xs)] transition-shadow hover:shadow-[var(--shadow-md)]"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--color-primary-soft)] text-[var(--color-primary-hover)]">
                <s.icon className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="flex items-center justify-between font-semibold text-[var(--color-fg)] text-sm">
                  {s.title}
                  <ChevronRight className="h-4 w-4 text-[var(--color-fg-subtle)] transition-colors group-hover:text-[var(--color-fg-muted)]" />
                </h2>
                <p className="mt-1 text-[var(--color-fg-muted)] text-xs leading-relaxed">
                  {s.description}
                </p>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-8 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-5 shadow-[var(--shadow-xs)]">
        <p className="text-[var(--color-fg-muted)] text-sm">
          Las subpáginas (usuarios, valor-ub, config-lab) están en Phase 1.5. Los procedures del
          back todavía no se conectan acá.
        </p>
      </div>
    </>
  );
}
