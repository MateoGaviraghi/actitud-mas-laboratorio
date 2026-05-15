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
  logoUrl: string;
  shortName: string;
};

export function LabConfigForm({ defaults }: { defaults: Defaults }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<Defaults | null>(null);
  const [regenerateExisting, setRegenerateExisting] = useState(false);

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
      logoUrl: String(formData.get('logoUrl') ?? '').trim(),
      shortName: String(formData.get('shortName') ?? '').trim(),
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
    setRegenerateExisting(false);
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
        const api = trpc as any;

        // 1) Save the lab config update.
        await api.labConfig.update.mutate(pendingPayload);

        // 2) If the admin opted in, regenerate every emitted PDF so they
        //    reflect the new lab data. This can take a while if there are
        //    many orders; the user already acknowledged that.
        if (regenerateExisting) {
          toast.info('Regenerando informes emitidos… esto puede tardar.');
          const res = (await api.reports.regenerateAll.mutate()) as {
            total: number;
            regenerated: number;
            failures: Array<{ orderId: number; error: string }>;
          };
          if (res.failures.length > 0) {
            toast.warning(
              `Regenerados ${res.regenerated} de ${res.total} informes. ${res.failures.length} con error.`,
            );
          } else {
            toast.success(
              `Datos actualizados y ${res.regenerated} informe${
                res.regenerated === 1 ? '' : 's'
              } regenerado${res.regenerated === 1 ? '' : 's'}.`,
            );
          }
        } else {
          toast.success('Datos del laboratorio actualizados.');
        }

        setConfirmOpen(false);
        setPendingPayload(null);
        setRegenerateExisting(false);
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
          <h3 className="font-semibold text-[var(--color-fg)] text-sm">Marca del laboratorio</h3>
          <p className="text-[var(--color-fg-muted)] text-xs">
            Logo y nombre corto que se muestran en el sidebar y en el PDF.
          </p>
        </div>

        <FormField label="Nombre corto" htmlFor="shortName" error={errors.shortName}>
          <Input
            id="shortName"
            name="shortName"
            defaultValue={defaults.shortName}
            placeholder="Ej: Actitud+, BioLab, San Pedro"
            maxLength={40}
          />
        </FormField>

        <FormField label="URL del logo" htmlFor="logoUrl" error={errors.logoUrl}>
          <Input
            id="logoUrl"
            name="logoUrl"
            type="url"
            defaultValue={defaults.logoUrl}
            placeholder="https://..."
          />
        </FormField>

        <div className="mt-2 md:col-span-2">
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
          <div className="space-y-3">
            <p>
              Estás por modificar los datos que figuran en el{' '}
              <strong>encabezado del informe</strong> y en la{' '}
              <strong>firma del profesional</strong>.
            </p>
            <p className="text-[var(--color-fg-muted)] text-xs">
              Por defecto, los informes ya emitidos no se modifican (quedan congelados con
              los datos del momento de emisión). Si querés que los datos nuevos se reflejen
              también en los informes anteriores, activá la opción de abajo.
            </p>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-[var(--color-warning)]/15 bg-[var(--color-warning-soft)] p-3">
              <input
                type="checkbox"
                checked={regenerateExisting}
                onChange={(e) => setRegenerateExisting(e.target.checked)}
                disabled={pending}
                className="mt-0.5 h-4 w-4 rounded border-[var(--color-border-strong)] text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
              />
              <span className="flex-1 text-sm">
                <span className="font-medium text-[var(--color-fg)]">
                  Regenerar también los informes ya emitidos
                </span>
                <span className="mt-0.5 block text-[var(--color-fg-muted)] text-xs">
                  Se reemplazan los PDFs guardados con versiones nuevas que reflejan
                  los datos actualizados. La fecha de emisión y quién firmó originalmente
                  no se modifican. Puede tardar varios segundos si hay muchas órdenes.
                </span>
              </span>
            </label>
          </div>
        }
        confirmLabel={regenerateExisting ? 'Guardar y regenerar' : 'Sí, guardar cambios'}
        cancelLabel="Cancelar"
        tone="warning"
        loading={pending}
        onConfirm={doSave}
      />
    </>
  );
}
