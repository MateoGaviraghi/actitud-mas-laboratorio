'use client';

import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

import { ResultInput } from '@/components/domain/result-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getSupabase } from '@/lib/supabase-browser';
import { getTrpc } from '@/lib/trpc';

import type { ResultLine } from './page';

export function ResultsForm({ orderId, lines }: { orderId: number; lines: ResultLine[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [savedCount, setSavedCount] = useState(0);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const supabase = getSupabase();
      const { data } = await supabase.auth.getSession();
      const trpc = getTrpc(data.session?.access_token ?? null);
      // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
      const api = trpc as any;

      let saved = 0;
      for (const line of lines) {
        const value = String(formData.get(`value-${line.lineId}`) ?? '').trim();
        const methodology = String(formData.get(`method-${line.lineId}`) ?? '').trim();
        const notes = String(formData.get(`notes-${line.lineId}`) ?? '').trim();
        if (!value && !methodology && !notes) continue;
        const isNumeric = /^-?\d+([.,]\d+)?$/.test(value);
        try {
          await api.results.upsert.mutate({
            orderPracticeId: line.lineId,
            valueNumeric: isNumeric ? value.replace(',', '.') : undefined,
            valueText: !isNumeric && value ? value : undefined,
            unit: line.unit ?? undefined,
            methodology: methodology || undefined,
            notes: notes || undefined,
          });
          saved += 1;
        } catch (err) {
          const e = err as { message?: string };
          toast.error(`${line.name}: ${e.message ?? 'error'}`);
        }
      }

      setSavedCount(saved);
      if (saved > 0) {
        try {
          await api.results.finalize.mutate({ orderId });
        } catch {
          // not blocking
        }
        toast.success(
          `${saved} resultado${saved === 1 ? '' : 's'} guardado${saved === 1 ? '' : 's'}.`,
        );
        router.refresh();
      }
    });
  }

  if (lines.length === 0) {
    return (
      <p className="text-[var(--color-fg-muted)] text-sm">
        Esta orden no tiene prácticas medibles.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <section className="overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)]">
        <ul className="divide-y divide-[var(--color-border)]">
          {lines.map((line) => (
            <li key={line.lineId} className="grid grid-cols-1 gap-5 p-5 md:grid-cols-[280px_1fr]">
              <div className="min-w-0">
                <p className="font-medium text-[var(--color-fg)] text-sm">{line.name}</p>
                <p className="tabular mt-0.5 font-mono text-[var(--color-fg-muted)] text-xs">
                  {line.nbuCode}
                </p>
              </div>
              <div className="space-y-2.5">
                <ResultInput
                  name={`value-${line.lineId}`}
                  defaultValue={line.defaultValue}
                  unit={line.unit}
                  rule={line.rule}
                />
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  <Input
                    name={`method-${line.lineId}`}
                    defaultValue={line.methodology}
                    placeholder="Método (opcional)"
                  />
                  <Input
                    name={`notes-${line.lineId}`}
                    defaultValue={line.notes}
                    placeholder="Observaciones"
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex items-center justify-between">
        {savedCount > 0 ? (
          <p className="text-[var(--color-success)] text-xs">
            {savedCount} resultado{savedCount === 1 ? '' : 's'} guardado
            {savedCount === 1 ? '' : 's'}.
          </p>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Volver
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? 'Guardando…' : 'Guardar resultados'}
          </Button>
        </div>
      </div>
    </form>
  );
}
