'use client';

import { Ban, CheckCircle2, ShieldCheck, UserPlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/domain/confirm-dialog';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/cn';
import { getSupabase } from '@/lib/supabase-browser';
import { getTrpc } from '@/lib/trpc';

import type { AdminUserRow } from './page';

type Role = 'admin' | 'recepcion' | 'bioquimico';

const ROLE_LABEL: Record<Role, string> = {
  admin: 'Administrador',
  recepcion: 'Recepción',
  bioquimico: 'Bioquímico',
};

const ROLE_STYLE: Record<Role, string> = {
  admin:
    'border-[var(--color-primary)]/20 bg-[var(--color-primary-soft)] text-[var(--color-primary-hover)]',
  recepcion:
    'border-[var(--color-warning)]/15 bg-[var(--color-warning-soft)] text-[var(--color-warning)]',
  bioquimico:
    'border-[var(--color-success)]/15 bg-[var(--color-success-soft)] text-[var(--color-success)]',
};

async function callTrpc<T>(fn: (api: unknown) => Promise<T>): Promise<T> {
  const supabase = getSupabase();
  const { data } = await supabase.auth.getSession();
  const trpc = getTrpc(data.session?.access_token ?? null);
  return fn(trpc);
}

function formatRelative(iso: string | null): string {
  if (!iso) return 'Nunca';
  const date = new Date(iso);
  const diff = Date.now() - date.getTime();
  const day = 24 * 60 * 60 * 1000;
  if (diff < day) return 'Hoy';
  if (diff < 2 * day) return 'Ayer';
  if (diff < 7 * day) return `Hace ${Math.floor(diff / day)} días`;
  return date.toLocaleDateString('es-AR');
}

export function UsersTable({
  users,
  currentUserId,
}: {
  users: AdminUserRow[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [roleTarget, setRoleTarget] = useState<{ user: AdminUserRow; nextRole: Role } | null>(null);
  const [activeTarget, setActiveTarget] = useState<{ user: AdminUserRow; nextActive: boolean } | null>(null);

  function onChangeRole(user: AdminUserRow, nextRole: Role) {
    if (user.role === nextRole) return;
    setRoleTarget({ user, nextRole });
  }

  function doSetRole() {
    if (!roleTarget) return;
    startTransition(async () => {
      try {
        // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
        await callTrpc((api: any) =>
          api.users.setRole.mutate({ userId: roleTarget.user.id, role: roleTarget.nextRole }),
        );
        toast.success(`Rol actualizado para ${roleTarget.user.email}`);
        setRoleTarget(null);
        router.refresh();
      } catch (err) {
        const e = err as { message?: string };
        toast.error(e.message ?? 'No se pudo actualizar el rol');
      }
    });
  }

  function doSetActive() {
    if (!activeTarget) return;
    startTransition(async () => {
      try {
        // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
        await callTrpc((api: any) =>
          api.users.setActive.mutate({
            userId: activeTarget.user.id,
            active: activeTarget.nextActive,
          }),
        );
        toast.success(
          activeTarget.nextActive
            ? `Usuario ${activeTarget.user.email} reactivado`
            : `Usuario ${activeTarget.user.email} desactivado`,
        );
        setActiveTarget(null);
        router.refresh();
      } catch (err) {
        const e = err as { message?: string };
        toast.error(e.message ?? 'No se pudo cambiar el estado');
      }
    });
  }

  return (
    <>
      <div className="mb-3 flex justify-end">
        <Button onClick={() => setInviteOpen(true)}>
          <UserPlus className="h-4 w-4" />
          Invitar usuario
        </Button>
      </div>

      <section className="overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)]">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-[var(--color-border)] border-b bg-[var(--color-bg-subtle)] text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
              <th className="px-5 py-2.5 text-left font-medium">Email</th>
              <th className="px-5 py-2.5 text-left font-medium">Nombre</th>
              <th className="px-5 py-2.5 text-left font-medium">Rol</th>
              <th className="px-5 py-2.5 text-left font-medium">Matrícula</th>
              <th className="px-5 py-2.5 text-left font-medium">Último ingreso</th>
              <th className="px-5 py-2.5 text-center font-medium">Estado</th>
              <th className="px-5 py-2.5 text-right font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isSelf = u.id === currentUserId;
              return (
                <tr
                  key={u.id}
                  className={cn(
                    'border-[var(--color-border)] border-b transition-colors last:border-0 hover:bg-[var(--color-bg-subtle)]',
                    !u.active && 'opacity-60',
                  )}
                >
                  <td className="px-5 py-3 text-[var(--color-fg)] text-xs">
                    {u.email}
                    {isSelf && (
                      <span className="ml-2 text-[10px] text-[var(--color-fg-muted)] uppercase">
                        (vos)
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-[var(--color-fg-muted)] text-xs">
                    {u.displayName ?? '—'}
                  </td>
                  <td className="px-5 py-3">
                    {u.role ? (
                      <span
                        className={cn(
                          'inline-flex items-center rounded-md border px-2 py-0.5 font-medium text-[10px] uppercase tracking-wide',
                          ROLE_STYLE[u.role],
                        )}
                      >
                        {ROLE_LABEL[u.role]}
                      </span>
                    ) : (
                      <span className="text-[var(--color-fg-subtle)] text-xs">Sin rol</span>
                    )}
                  </td>
                  <td className="tabular px-5 py-3 font-mono text-[var(--color-fg-muted)] text-xs">
                    {u.matricula ?? '—'}
                  </td>
                  <td className="tabular px-5 py-3 font-mono text-[var(--color-fg-muted)] text-xs">
                    {formatRelative(u.lastSignInAt)}
                  </td>
                  <td className="px-5 py-3 text-center">
                    {u.active ? (
                      <span className="inline-flex items-center gap-1 text-[var(--color-success)] text-xs">
                        <CheckCircle2 className="h-3 w-3" />
                        Activo
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[var(--color-danger)] text-xs">
                        <Ban className="h-3 w-3" />
                        Inactivo
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <Select
                        value={u.role ?? ''}
                        onValueChange={(v) => onChangeRole(u, v as Role)}
                        disabled={isSelf || pending}
                      >
                        <SelectTrigger className="h-7 w-[140px] text-xs">
                          <SelectValue placeholder="Asignar rol" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Administrador</SelectItem>
                          <SelectItem value="recepcion">Recepción</SelectItem>
                          <SelectItem value="bioquimico">Bioquímico</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isSelf || pending}
                        onClick={() => setActiveTarget({ user: u, nextActive: !u.active })}
                        title={u.active ? 'Desactivar' : 'Reactivar'}
                      >
                        {u.active ? 'Desactivar' : 'Reactivar'}
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {users.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="px-5 py-8 text-center text-[var(--color-fg-muted)] text-sm"
                >
                  No hay usuarios registrados. Invitá al primero con el botón de arriba.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <InviteDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        onDone={() => router.refresh()}
      />

      {/* Role change confirmation */}
      <ConfirmDialog
        open={roleTarget != null}
        onOpenChange={(o) => {
          if (!pending && !o) setRoleTarget(null);
        }}
        title="Cambiar rol del usuario"
        description={
          roleTarget && (
            <div className="space-y-2">
              <p>
                Vas a cambiar el rol de <strong>{roleTarget.user.email}</strong>
                {roleTarget.user.role ? (
                  <>
                    {' '}
                    de <strong>{ROLE_LABEL[roleTarget.user.role]}</strong>
                  </>
                ) : null}{' '}
                a <strong>{ROLE_LABEL[roleTarget.nextRole]}</strong>.
              </p>
              <p className="text-[var(--color-fg-muted)] text-xs">
                El cambio aplica en el próximo refresco de sesión del usuario.
              </p>
            </div>
          )
        }
        confirmLabel="Sí, cambiar rol"
        tone="warning"
        loading={pending}
        onConfirm={doSetRole}
      />

      {/* Active toggle confirmation */}
      <ConfirmDialog
        open={activeTarget != null}
        onOpenChange={(o) => {
          if (!pending && !o) setActiveTarget(null);
        }}
        title={activeTarget?.nextActive ? 'Reactivar usuario' : 'Desactivar usuario'}
        description={
          activeTarget && (
            <div className="space-y-2">
              <p>
                Vas a {activeTarget.nextActive ? 'reactivar' : 'desactivar'} la cuenta de{' '}
                <strong>{activeTarget.user.email}</strong>.
              </p>
              <p className="text-[var(--color-fg-muted)] text-xs">
                {activeTarget.nextActive
                  ? 'El usuario podrá iniciar sesión normalmente.'
                  : 'El usuario no podrá iniciar sesión hasta que sea reactivado. Sus órdenes históricas siguen visibles.'}
              </p>
            </div>
          )
        }
        confirmLabel={activeTarget?.nextActive ? 'Reactivar' : 'Sí, desactivar'}
        tone={activeTarget?.nextActive ? 'info' : 'danger'}
        loading={pending}
        onConfirm={doSetActive}
      />
    </>
  );
}

function InviteDialog({
  open,
  onOpenChange,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('recepcion');
  const [displayName, setDisplayName] = useState('');
  const [matricula, setMatricula] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
      toast.error('Email requerido');
      return;
    }
    setConfirmOpen(true);
  }

  function doInvite() {
    startTransition(async () => {
      try {
        // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
        await callTrpc((api: any) =>
          api.users.invite.mutate({
            email: email.trim(),
            role,
            displayName: displayName.trim() || undefined,
            matricula: role === 'bioquimico' ? matricula.trim() || undefined : undefined,
          }),
        );
        toast.success(`Invitación enviada a ${email}`);
        setEmail('');
        setRole('recepcion');
        setDisplayName('');
        setMatricula('');
        setConfirmOpen(false);
        onOpenChange(false);
        onDone();
      } catch (err) {
        const e = err as { message?: string };
        toast.error(e.message ?? 'No se pudo invitar');
        setConfirmOpen(false);
      }
    });
  }

  if (!open) return null;

  // Inline modal — using AlertDialog primitive would be redundant here.
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-6 shadow-[var(--shadow-lg)]">
        <div className="mb-4 flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[var(--color-primary)]" />
          <h3 className="font-semibold text-[var(--color-fg)] text-base">Invitar usuario</h3>
        </div>
        <p className="mb-4 text-[var(--color-fg-muted)] text-sm">
          Se envía un email con link de acceso. El rol queda preconfigurado.
        </p>

        <form onSubmit={onSubmit} className="space-y-4">
          <FormField label="Email" htmlFor="invite-email" required>
            <Input
              id="invite-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
              required
            />
          </FormField>

          <FormField label="Nombre completo" htmlFor="invite-name">
            <Input
              id="invite-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Ana López"
            />
          </FormField>

          <FormField label="Rol" htmlFor="invite-role" required>
            <Select value={role} onValueChange={(v) => setRole(v as Role)}>
              <SelectTrigger id="invite-role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Administrador</SelectItem>
                <SelectItem value="recepcion">Recepción</SelectItem>
                <SelectItem value="bioquimico">Bioquímico</SelectItem>
              </SelectContent>
            </Select>
          </FormField>

          {role === 'bioquimico' && (
            <FormField label="Matrícula" htmlFor="invite-matricula">
              <Input
                id="invite-matricula"
                value={matricula}
                onChange={(e) => setMatricula(e.target.value)}
                placeholder="M.P. 1234"
              />
            </FormField>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? 'Enviando…' : 'Enviar invitación'}
            </Button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={(o) => {
          if (!pending) setConfirmOpen(o);
        }}
        title="Confirmar invitación"
        description={
          <div className="space-y-2">
            <p>
              Vas a invitar a <strong>{email}</strong> con rol{' '}
              <strong>{ROLE_LABEL[role]}</strong>.
            </p>
            <p className="text-[var(--color-fg-muted)] text-xs">
              Se envía un email con instrucciones para fijar contraseña.
            </p>
          </div>
        }
        confirmLabel="Enviar invitación"
        tone="info"
        loading={pending}
        onConfirm={doInvite}
      />
    </div>
  );
}
