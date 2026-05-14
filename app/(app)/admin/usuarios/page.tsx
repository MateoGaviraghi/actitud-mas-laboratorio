import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { PageHeader } from '@/components/layout/page-header';
import { getSessionUser } from '@/lib/auth/session';
import { getServerTrpc } from '@/lib/trpc-server';

import { UsersTable } from './users-table';

export const dynamic = 'force-dynamic';

export type AdminUserRow = {
  id: string;
  email: string;
  role: 'admin' | 'recepcion' | 'bioquimico' | null;
  displayName: string | null;
  matricula: string | null;
  active: boolean;
  createdAt: string;
  lastSignInAt: string | null;
};

export default async function AdminUsersPage() {
  const me = await getSessionUser();
  if (me?.role !== 'admin') redirect('/');

  const trpc = await getServerTrpc();
  // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
  const users = (await (trpc as any).users.list.query()) as AdminUserRow[];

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
        title="Usuarios"
        description={`${users.length} cuentas registradas. Solo los administradores pueden invitar y modificar roles.`}
      />

      <UsersTable users={users} currentUserId={me.id} />
    </>
  );
}
