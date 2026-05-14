'use client';

import { DollarSign, History, Pencil } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/domain/confirm-dialog';
import { MoneyDisplay } from '@/components/domain/money-display';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { getSupabase } from '@/lib/supabase-browser';
import { getTrpc } from '@/lib/trpc';

import type { UbRow } from './page';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(d: string | null): string {
  if (!d) return '—';
  const parts = d.split('-');
  if (parts.length !== 3) return d;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

async function callTrpc<T>(fn: (api: unknown) => Promise<T>): Promise<T> {
  const supabase = getSupabase();
  const { data } = await supabase.auth.getSession();
  const trpc = getTrpc(data.session?.access_token ?? null);
  return fn(trpc);
}

type Draft = {
  value: string;
  validFrom: string;
  notes: string;
};

const EMPTY_DRAFT: Draft = {
  value: '',
  validFrom: todayIso(),
  notes: '',
};

export function UbEditor({ rows }: { rows: UbRow[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<UbRow | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [confirmOpen, setConfirmOpen] = useState(false);

  function openEditor(row: UbRow) {
    setEditing(row);
    setDraft({
      value: row.currentValue ?? '',
      validFrom: todayIso(),
      notes: '',
    });
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    if (!draft.value || Number(draft.value.replace(',', '.')) <= 0) {
      toast.error('Ingresá un valor numérico mayor a cero.');
      return;
    }
    if (!draft.validFrom) {
      toast.error('Indicá la fecha de vigencia.');
      return;
    }
    setConfirmOpen(true);
  }

  function doSave() {
    if (!editing) return;
    startTransition(async () => {
      try {
        // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
        await callTrpc((api: any) =>
          api.insurers.setUbValue.mutate({
            insurerId: editing.insurerId,
            value: draft.value.replace(',', '.'),
            validFrom: draft.validFrom,
            notes: draft.notes.trim() || undefined,
          }),
        );
        toast.success(`Valor UB actualizado para ${editing.insurerName}`);
        setEditing(null);
        setDraft(EMPTY_DRAFT);
        setConfirmOpen(false);
        router.refresh();
      } catch (err) {
        const e = err as { message?: string };
        toast.error(e.message ?? 'No se pudo actualizar el valor');
        setConfirmOpen(false);
      }
    });
  }

  return (
    <>
      <section className="overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)]">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-[var(--color-border)] border-b bg-[var(--color-bg-subtle)] text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
              <th className="px-5 py-2.5 text-left font-medium">Código</th>
              <th className="px-5 py-2.5 text-left font-medium">Obra social</th>
              <th className="px-5 py-2.5 text-right font-medium">UB vigente</th>
              <th className="px-5 py-2.5 text-left font-medium">Desde</th>
              <th className="px-5 py-2.5 text-right font-medium">Acción</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.insurerId}
                className="border-[var(--color-border)] border-b transition-colors last:border-0 hover:bg-[var(--color-bg-subtle)]"
              >
                <td className="tabular px-5 py-3 font-mono text-[var(--color-fg-muted)] text-xs">
                  {r.insurerCode}
                </td>
                <td className="px-5 py-3 text-[var(--color-fg)]">{r.insurerName}</td>
                <td className="px-5 py-3 text-right">
                  {r.currentValue ? (
                    <MoneyDisplay value={r.currentValue} />
                  ) : (
                    <span className="text-[var(--color-warning)] text-xs italic">Sin valor</span>
                  )}
                </td>
                <td className="tabular px-5 py-3 font-mono text-[var(--color-fg-muted)] text-xs">
                  {formatDate(r.validFrom)}
                </td>
                <td className="px-5 py-3 text-right">
                  <Button size="sm" variant="outline" onClick={() => openEditor(r)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Actualizar
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-6 shadow-[var(--shadow-lg)]">
            <div className="mb-1 flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-[var(--color-primary)]" />
              <h3 className="font-semibold text-[var(--color-fg)] text-base">
                Actualizar UB — {editing.insurerName}
              </h3>
            </div>
            <p className="mb-4 flex items-start gap-1.5 text-[var(--color-fg-muted)] text-xs">
              <History className="mt-0.5 h-3 w-3 shrink-0" />
              Valor vigente:{' '}
              {editing.currentValue ? (
                <strong className="text-[var(--color-fg)]">${editing.currentValue}</strong>
              ) : (
                'no definido'
              )}
              {editing.validFrom && <> · desde {formatDate(editing.validFrom)}</>}
            </p>

            <form onSubmit={onSubmit} className="space-y-4">
              <FormField label="Nuevo valor" htmlFor="ub-value" required>
                <Input
                  id="ub-value"
                  inputMode="decimal"
                  value={draft.value}
                  onChange={(e) => setDraft({ ...draft, value: e.target.value })}
                  placeholder="0.00"
                  autoFocus
                  required
                />
              </FormField>

              <FormField label="Vigente desde" htmlFor="ub-from" required>
                <Input
                  id="ub-from"
                  type="date"
                  value={draft.validFrom}
                  onChange={(e) => setDraft({ ...draft, validFrom: e.target.value })}
                  required
                />
              </FormField>

              <FormField label="Notas (opcional)" htmlFor="ub-notes">
                <Textarea
                  id="ub-notes"
                  rows={3}
                  value={draft.notes}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  placeholder="Aumento por paritaria, resolución XYZ…"
                />
              </FormField>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditing(null);
                    setDraft(EMPTY_DRAFT);
                  }}
                >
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
        title="Confirmar actualización de UB"
        description={
          editing && (
            <div className="space-y-2">
              <p>
                Vas a actualizar el valor de UB de <strong>{editing.insurerName}</strong>:
              </p>
              <ul className="ml-2 list-inside list-disc text-sm">
                <li>
                  Valor anterior:{' '}
                  <strong>${editing.currentValue ?? '—'}</strong>
                  {editing.validFrom && <> (desde {formatDate(editing.validFrom)})</>}
                </li>
                <li>
                  Valor nuevo: <strong>${draft.value}</strong> (vigente desde{' '}
                  {formatDate(draft.validFrom)})
                </li>
              </ul>
              <p className="text-[var(--color-fg-muted)] text-xs">
                <strong>Importante:</strong> el cambio se aplica a las órdenes que se creen a
                partir de ahora. Las órdenes existentes mantienen el valor original.
              </p>
            </div>
          )
        }
        confirmLabel="Sí, actualizar UB"
        tone="warning"
        loading={pending}
        onConfirm={doSave}
      />
    </>
  );
}
