'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { getSupabase } from '@/lib/supabase-browser';
import { getTrpc } from '@/lib/trpc';

export function InsurerCreateForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [requiresAuth, setRequiresAuth] = useState(true);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    if (!code.trim() || !name.trim()) {
      const next: Record<string, string> = {};
      if (!code.trim()) next.code = 'Requerido';
      if (!name.trim()) next.name = 'Requerido';
      setErrors(next);
      return;
    }

    startTransition(async () => {
      try {
        const supabase = getSupabase();
        const { data } = await supabase.auth.getSession();
        const trpc = getTrpc(data.session?.access_token ?? null);
        // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
        await (trpc as any).insurers.create.mutate({
          code: code.trim().toUpperCase(),
          name: name.trim(),
          requiresAuthorization: requiresAuth,
        });
        toast.success('Obra social creada');
        router.push('/obras-sociales');
        router.refresh();
      } catch (err) {
        const e = err as { message?: string; data?: { zodError?: Record<string, string[]> } };
        if (e.data?.zodError) {
          const fieldErrors: Record<string, string> = {};
          for (const [key, msgs] of Object.entries(e.data.zodError)) {
            fieldErrors[key] = msgs?.[0] ?? 'Inválido';
          }
          setErrors(fieldErrors);
        }
        toast.error(e.message ?? 'No se pudo crear');
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="grid max-w-xl grid-cols-1 gap-4 md:grid-cols-2">
      <FormField label="Código" htmlFor="code" required error={errors.code}>
        <Input
          id="code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="IAPOS, PAMI, OSDE…"
          required
          maxLength={40}
        />
      </FormField>

      <FormField label="Nombre" htmlFor="name" required error={errors.name} className="md:col-span-2">
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Instituto Autárquico Provincial de Obra Social"
          required
        />
      </FormField>

      <label className="flex cursor-pointer items-start gap-2.5 text-sm md:col-span-2">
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

      <div className="flex items-center justify-end gap-2 md:col-span-2">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? 'Creando…' : 'Crear obra social'}
        </Button>
      </div>
    </form>
  );
}
