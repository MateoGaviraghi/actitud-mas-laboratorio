'use client';

import { Pencil } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/domain/confirm-dialog';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { getSupabase } from '@/lib/supabase-browser';
import { getTrpc } from '@/lib/trpc';

type Insurer = {
  insurerId: number;
  insurerCode: string;
  insurerName: string;
  requiresAuthorization: boolean;
};

async function callTrpc<T>(fn: (api: unknown) => Promise<T>): Promise<T> {
  const supabase = getSupabase();
  const { data } = await supabase.auth.getSession();
  const trpc = getTrpc(data.session?.access_token ?? null);
  return fn(trpc);
}

export function InsurerRowActions({ insurer }: { insurer: Insurer }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editOpen, setEditOpen] = useState(false);
  const [name, setName] = useState(insurer.insurerName);
  const [requiresAuth, setRequiresAuth] = useState(insurer.requiresAuthorization);
  const [confirmOpen, setConfirmOpen] = useState(false);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Nombre requerido');
      return;
    }
    setConfirmOpen(true);
  }

  function doSave() {
    startTransition(async () => {
      try {
        // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
        await callTrpc((api: any) =>
          api.insurers.update.mutate({
            id: insurer.insurerId,
            name: name.trim(),
            requiresAuthorization: requiresAuth,
          }),
        );
        toast.success('Obra social actualizada');
        setConfirmOpen(false);
        setEditOpen(false);
        router.refresh();
      } catch (err) {
        const e = err as { message?: string };
        toast.error(e.message ?? 'No se pudo actualizar');
        setConfirmOpen(false);
      }
    });
  }

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          setName(insurer.insurerName);
          setRequiresAuth(insurer.requiresAuthorization);
          setEditOpen(true);
        }}
      >
        <Pencil className="h-3.5 w-3.5" />
        Editar
      </Button>

      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-6 shadow-[var(--shadow-lg)]">
            <h3 className="mb-1 font-semibold text-[var(--color-fg)] text-base">
              Editar obra social
            </h3>
            <p className="mb-4 text-[var(--color-fg-muted)] text-xs">
              Código:{' '}
              <span className="tabular font-mono text-[var(--color-fg)]">
                {insurer.insurerCode}
              </span>{' '}
              (el código no se puede cambiar)
            </p>

            <form onSubmit={onSubmit} className="space-y-4">
              <FormField label="Nombre" htmlFor="insurer-name" required>
                <Input
                  id="insurer-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                  required
                />
              </FormField>

              <label className="flex cursor-pointer items-start gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={requiresAuth}
                  onChange={(e) => setRequiresAuth(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[var(--color-border-strong)] text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
                />
                <span className="flex-1">
                  <span className="font-medium text-[var(--color-fg)]">
                    Requiere autorización previa
                  </span>
                  <span className="block text-[var(--color-fg-muted)] text-xs">
                    Marcalo si las prácticas necesitan autorización antes del análisis.
                  </span>
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={pending}>
                  Guardar
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={(o) => {
          if (!pending) setConfirmOpen(o);
        }}
        title="Confirmar cambios"
        description={
          <div className="space-y-2">
            <p>
              Vas a actualizar la obra social <strong>{insurer.insurerCode}</strong>.
            </p>
            <p className="text-[var(--color-fg-muted)] text-xs">
              El cambio aplica de inmediato. Las órdenes ya creadas no se modifican.
            </p>
          </div>
        }
        confirmLabel="Sí, guardar"
        tone="warning"
        loading={pending}
        onConfirm={doSave}
      />
    </>
  );
}
