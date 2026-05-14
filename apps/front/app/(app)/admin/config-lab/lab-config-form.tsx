'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/domain/confirm-dialog';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { getSupabase } from '@/lib/supabase-browser';
import { getTrpc } from '@/lib/trpc';

type Defaults = {
  legalName: string;
  cuit: string;
  streetAddress: string;
  city: string;
  province: string;
  phone: string;
  email: string;
  signingProfessionalName: string;
  signingProfessionalMp: string;
};

export function LabConfigForm({ defaults }: { defaults: Defaults }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<Defaults | null>(null);

  function onSubmit(formData: FormData) {
    setErrors({});
    const payload: Defaults = {
      legalName: String(formData.get('legalName') ?? '').trim(),
      cuit: String(formData.get('cuit') ?? '').trim(),
      streetAddress: String(formData.get('streetAddress') ?? '').trim(),
      city: String(formData.get('city') ?? '').trim(),
      province: String(formData.get('province') ?? '').trim(),
      phone: String(formData.get('phone') ?? '').trim(),
      email: String(formData.get('email') ?? '').trim(),
      signingProfessionalName: String(formData.get('signingProfessionalName') ?? '').trim(),
      signingProfessionalMp: String(formData.get('signingProfessionalMp') ?? '').trim(),
    };

    // Quick required-field check before opening the confirmation dialog,
    // otherwise the user confirms a payload that will fail server-side.
    const required: (keyof Defaults)[] = [
      'legalName',
      'cuit',
      'streetAddress',
      'city',
      'province',
      'signingProfessionalName',
      'signingProfessionalMp',
    ];
    const localErrors: Record<string, string> = {};
    for (const f of required) {
      if (!payload[f]) localErrors[f] = 'Requerido';
    }
    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors);
      toast.error('Completá los campos requeridos antes de guardar.');
      return;
    }

    setPendingPayload(payload);
    setConfirmOpen(true);
  }

  function doSave() {
    if (!pendingPayload) return;
    startTransition(async () => {
      try {
        const supabase = getSupabase();
        const { data } = await supabase.auth.getSession();
        const trpc = getTrpc(data.session?.access_token ?? null);
        // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
        await (trpc as any).labConfig.update.mutate(pendingPayload);
        toast.success('Datos del laboratorio actualizados');
        setConfirmOpen(false);
        setPendingPayload(null);
        router.refresh();
      } catch (err) {
        const e = err as { message?: string; data?: { zodError?: Record<string, string[]> } };
        if (e.data?.zodError) {
          const fieldErrors: Record<string, string> = {};
          for (const [key, msgs] of Object.entries(e.data.zodError)) {
            fieldErrors[key] = msgs?.[0] ?? 'Inválido';
          }
          setErrors(fieldErrors);
          toast.error('Hay errores en el formulario.');
        } else {
          toast.error(e.message ?? 'No se pudo guardar.');
        }
        setConfirmOpen(false);
      }
    });
  }

  return (
    <>
      <form action={onSubmit} className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <h3 className="font-semibold text-[var(--color-fg)] text-sm">Identificación legal</h3>
          <p className="text-[var(--color-fg-muted)] text-xs">
            Aparece en el encabezado del informe.
          </p>
        </div>

        <FormField label="Razón social" htmlFor="legalName" required error={errors.legalName}>
          <Input
            id="legalName"
            name="legalName"
            defaultValue={defaults.legalName}
            required
            maxLength={200}
          />
        </FormField>

        <FormField label="CUIT" htmlFor="cuit" required error={errors.cuit}>
          <Input
            id="cuit"
            name="cuit"
            defaultValue={defaults.cuit}
            placeholder="XX-XXXXXXXX-X"
            required
            inputMode="numeric"
            maxLength={13}
          />
        </FormField>

        <FormField
          label="Domicilio"
          htmlFor="streetAddress"
          required
          error={errors.streetAddress}
          className="md:col-span-2"
        >
          <Input
            id="streetAddress"
            name="streetAddress"
            defaultValue={defaults.streetAddress}
            required
          />
        </FormField>

        <FormField label="Ciudad" htmlFor="city" required error={errors.city}>
          <Input id="city" name="city" defaultValue={defaults.city} required />
        </FormField>

        <FormField label="Provincia" htmlFor="province" required error={errors.province}>
          <Input id="province" name="province" defaultValue={defaults.province} required />
        </FormField>

        <FormField label="Teléfono" htmlFor="phone" error={errors.phone}>
          <Input id="phone" name="phone" defaultValue={defaults.phone} />
        </FormField>

        <FormField label="Email" htmlFor="email" error={errors.email}>
          <Input id="email" name="email" type="email" defaultValue={defaults.email} />
        </FormField>

        <div className="mt-2 md:col-span-2">
          <h3 className="font-semibold text-[var(--color-fg)] text-sm">Profesional firmante</h3>
          <p className="text-[var(--color-fg-muted)] text-xs">
            Nombre y matrícula que figuran en la firma del informe.
          </p>
        </div>

        <FormField
          label="Nombre completo"
          htmlFor="signingProfessionalName"
          required
          error={errors.signingProfessionalName}
        >
          <Input
            id="signingProfessionalName"
            name="signingProfessionalName"
            defaultValue={defaults.signingProfessionalName}
            required
          />
        </FormField>

        <FormField
          label="Matrícula"
          htmlFor="signingProfessionalMp"
          required
          error={errors.signingProfessionalMp}
        >
          <Input
            id="signingProfessionalMp"
            name="signingProfessionalMp"
            defaultValue={defaults.signingProfessionalMp}
            required
          />
        </FormField>

        <div className="flex items-center justify-end gap-2 md:col-span-2">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancelar
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? 'Guardando…' : 'Guardar cambios'}
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={(o) => {
          if (!pending) setConfirmOpen(o);
        }}
        title="Confirmar cambios en los datos del laboratorio"
        description={
          <div className="space-y-2">
            <p>
              Estás por modificar los datos que figuran en el <strong>encabezado del informe</strong>{' '}
              y en la <strong>firma del profesional</strong>.
            </p>
            <p>
              Los cambios se aplican a <strong>todos los informes que se emitan a partir de ahora</strong>.
              Los informes ya emitidos no se modifican.
            </p>
            <p className="text-[var(--color-fg-muted)] text-xs">
              ¿Querés guardar estos cambios?
            </p>
          </div>
        }
        confirmLabel="Sí, guardar cambios"
        cancelLabel="No, revisar"
        tone="warning"
        loading={pending}
        onConfirm={doSave}
      />
    </>
  );
}
