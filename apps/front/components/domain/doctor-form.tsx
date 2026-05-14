'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { getSupabase } from '@/lib/supabase-browser';
import { getTrpc } from '@/lib/trpc';

export type DoctorFormDefaults = {
  id?: number;
  firstName?: string;
  lastName?: string;
  matricula?: string;
  specialty?: string;
  phone?: string;
  email?: string;
  notes?: string;
};

export function DoctorForm({ defaults }: { defaults?: DoctorFormDefaults }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function onSubmit(formData: FormData) {
    setErrors({});
    const payload = {
      firstName: String(formData.get('firstName') ?? '').trim(),
      lastName: String(formData.get('lastName') ?? '').trim(),
      matricula: String(formData.get('matricula') ?? '').trim(),
      specialty: String(formData.get('specialty') ?? '').trim() || undefined,
      phone: String(formData.get('phone') ?? '').trim() || undefined,
      email: String(formData.get('email') ?? '').trim() || undefined,
      notes: String(formData.get('notes') ?? '').trim() || undefined,
    };

    startTransition(async () => {
      try {
        const supabase = getSupabase();
        const { data } = await supabase.auth.getSession();
        const trpc = getTrpc(data.session?.access_token ?? null);
        // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
        const api = trpc as any;
        if (defaults?.id) {
          await api.doctors.update.mutate({ id: defaults.id, ...payload });
          toast.success('Médico actualizado');
        } else {
          await api.doctors.create.mutate(payload);
          toast.success('Médico creado');
        }
        router.push('/medicos');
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
        toast.error(e.message ?? 'Error al guardar');
      }
    });
  }

  return (
    <form action={onSubmit} className="grid max-w-2xl grid-cols-1 gap-4 md:grid-cols-2">
      <FormField label="Matrícula" htmlFor="matricula" required error={errors.matricula}>
        <Input id="matricula" name="matricula" defaultValue={defaults?.matricula ?? ''} required />
      </FormField>

      <FormField label="Especialidad" htmlFor="specialty" error={errors.specialty}>
        <Input id="specialty" name="specialty" defaultValue={defaults?.specialty ?? ''} />
      </FormField>

      <FormField label="Apellido" htmlFor="lastName" required error={errors.lastName}>
        <Input id="lastName" name="lastName" defaultValue={defaults?.lastName ?? ''} required />
      </FormField>

      <FormField label="Nombre" htmlFor="firstName" required error={errors.firstName}>
        <Input id="firstName" name="firstName" defaultValue={defaults?.firstName ?? ''} required />
      </FormField>

      <FormField label="Teléfono" htmlFor="phone" error={errors.phone}>
        <Input id="phone" name="phone" defaultValue={defaults?.phone ?? ''} />
      </FormField>

      <FormField label="Email" htmlFor="email" error={errors.email}>
        <Input id="email" name="email" type="email" defaultValue={defaults?.email ?? ''} />
      </FormField>

      <FormField label="Notas" htmlFor="notes" error={errors.notes} className="md:col-span-2">
        <Input id="notes" name="notes" defaultValue={defaults?.notes ?? ''} />
      </FormField>

      <div className="flex items-center justify-end gap-2 md:col-span-2">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? 'Guardando…' : defaults?.id ? 'Guardar cambios' : 'Crear médico'}
        </Button>
      </div>
    </form>
  );
}
