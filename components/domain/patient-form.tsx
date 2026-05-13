'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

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
import { getSupabase } from '@/lib/supabase-browser';
import { getTrpc } from '@/lib/trpc';

export type PatientFormDefaults = {
  id?: number;
  dni?: string;
  firstName?: string;
  lastName?: string;
  sex?: 'F' | 'M' | 'X';
  birthDate?: string;
  phone?: string;
  email?: string;
  streetAddress?: string;
  city?: string;
  notes?: string;
};

export function PatientForm({ defaults }: { defaults?: PatientFormDefaults }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sex, setSex] = useState<'F' | 'M' | 'X' | ''>(defaults?.sex ?? '');

  async function onSubmit(formData: FormData) {
    setErrors({});
    const payload = {
      dni: String(formData.get('dni') ?? '').trim(),
      firstName: String(formData.get('firstName') ?? '').trim(),
      lastName: String(formData.get('lastName') ?? '').trim(),
      sex: (sex || undefined) as 'F' | 'M' | 'X' | undefined,
      birthDate: String(formData.get('birthDate') ?? ''),
      phone: String(formData.get('phone') ?? '').trim() || undefined,
      email: String(formData.get('email') ?? '').trim() || undefined,
      streetAddress: String(formData.get('streetAddress') ?? '').trim() || undefined,
      city: String(formData.get('city') ?? '').trim() || undefined,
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
          await api.patients.update.mutate({ id: defaults.id, ...payload });
          toast.success('Paciente actualizado');
        } else {
          await api.patients.create.mutate(payload);
          toast.success('Paciente creado');
        }
        router.push('/pacientes');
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
        toast.error(e.message ?? 'Error al guardar paciente');
      }
    });
  }

  return (
    <form action={onSubmit} className="grid max-w-2xl grid-cols-1 gap-4 md:grid-cols-2">
      <FormField label="DNI" htmlFor="dni" required error={errors.dni}>
        <Input
          id="dni"
          name="dni"
          inputMode="numeric"
          autoComplete="off"
          defaultValue={defaults?.dni ?? ''}
          required
        />
      </FormField>

      <FormField label="Fecha de nacimiento" htmlFor="birthDate" required error={errors.birthDate}>
        <Input
          id="birthDate"
          name="birthDate"
          type="date"
          defaultValue={defaults?.birthDate ?? ''}
          required
        />
      </FormField>

      <FormField label="Apellido" htmlFor="lastName" required error={errors.lastName}>
        <Input id="lastName" name="lastName" defaultValue={defaults?.lastName ?? ''} required />
      </FormField>

      <FormField label="Nombre" htmlFor="firstName" required error={errors.firstName}>
        <Input id="firstName" name="firstName" defaultValue={defaults?.firstName ?? ''} required />
      </FormField>

      <FormField label="Sexo" htmlFor="sex" error={errors.sex}>
        <Select value={sex} onValueChange={(v) => setSex(v as 'F' | 'M' | 'X')}>
          <SelectTrigger id="sex">
            <SelectValue placeholder="Sin especificar" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="F">Femenino</SelectItem>
            <SelectItem value="M">Masculino</SelectItem>
            <SelectItem value="X">Otro / no binario</SelectItem>
          </SelectContent>
        </Select>
      </FormField>

      <FormField label="Teléfono" htmlFor="phone" error={errors.phone}>
        <Input id="phone" name="phone" defaultValue={defaults?.phone ?? ''} />
      </FormField>

      <FormField label="Email" htmlFor="email" error={errors.email}>
        <Input id="email" name="email" type="email" defaultValue={defaults?.email ?? ''} />
      </FormField>

      <FormField label="Ciudad" htmlFor="city" error={errors.city}>
        <Input id="city" name="city" defaultValue={defaults?.city ?? 'Santa Fe'} />
      </FormField>

      <FormField
        label="Dirección"
        htmlFor="streetAddress"
        error={errors.streetAddress}
        className="md:col-span-2"
      >
        <Input
          id="streetAddress"
          name="streetAddress"
          defaultValue={defaults?.streetAddress ?? ''}
        />
      </FormField>

      <FormField label="Notas" htmlFor="notes" error={errors.notes} className="md:col-span-2">
        <Input id="notes" name="notes" defaultValue={defaults?.notes ?? ''} />
      </FormField>

      <div className="flex items-center justify-end gap-2 md:col-span-2">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? 'Guardando…' : defaults?.id ? 'Guardar cambios' : 'Crear paciente'}
        </Button>
      </div>
    </form>
  );
}
