'use client';

import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

import { DoctorCombobox, type DoctorOption } from '@/components/domain/doctor-combobox';
import { MoneyDisplay } from '@/components/domain/money-display';
import { type CatalogPractice, NBUGrid } from '@/components/domain/nbu-grid';
import { PatientCombobox } from '@/components/domain/patient-combobox';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Money } from '@/lib/money';
import { getSupabase } from '@/lib/supabase-browser';
import { getTrpc } from '@/lib/trpc';

type Insurer = { id: number; code: string; name: string };
type SelectedPatient = { id: number; firstName: string; lastName: string; dni: string };

export function NewOrderForm({
  insurers,
  ubParticular,
}: {
  insurers: Insurer[];
  ubParticular: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [patient, setPatient] = useState<SelectedPatient | null>(null);
  const [doctor, setDoctor] = useState<DoctorOption | null>(null);
  const [insurerId, setInsurerId] = useState<string>(
    insurers.find((i) => i.code === 'PARTICULAR')?.id.toString() ??
      insurers[0]?.id.toString() ??
      '',
  );
  const [origin, setOrigin] = useState<'ambulatorio' | 'internacion' | 'urgencia'>('ambulatorio');
  const [isUrgent, setIsUrgent] = useState(false);
  const [practices, setPractices] = useState<CatalogPractice[]>([]);

  // For now we display particular UB as the "insurer UB" preview. The real
  // insurer UB lookup happens server-side during pricing on save.
  const ubInsurer = ubParticular;

  async function searchPracticesAction(query: string): Promise<CatalogPractice[]> {
    try {
      const supabase = getSupabase();
      const { data } = await supabase.auth.getSession();
      const trpc = getTrpc(data.session?.access_token ?? null);
      // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
      const res = (await (trpc as any).practices.search.query({
        query,
        limit: 10,
      })) as Array<CatalogPractice>;
      return res;
    } catch {
      return [];
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    if (!patient) {
      toast.error('Seleccioná un paciente.');
      return;
    }
    if (!insurerId) {
      toast.error('Seleccioná una obra social.');
      return;
    }

    const payload = {
      patientId: patient.id,
      insurerId: Number.parseInt(insurerId, 10),
      insuranceAffiliateNumber:
        String(formData.get('insuranceAffiliateNumber') ?? '').trim() || undefined,
      referringDoctorId: doctor?.id,
      diagnosis: String(formData.get('diagnosis') ?? '').trim() || undefined,
      origin,
      isUrgent,
      notes: String(formData.get('notes') ?? '').trim() || undefined,
      practiceIds: practices.map((p) => p.id),
    };

    startTransition(async () => {
      try {
        const supabase = getSupabase();
        const { data } = await supabase.auth.getSession();
        const trpc = getTrpc(data.session?.access_token ?? null);
        // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
        const res = (await (trpc as any).orders.create.mutate(payload)) as {
          id: number;
          protocolNumber: number;
          lineCount: number;
        };
        toast.success(`Orden N° ${String(res.protocolNumber).padStart(5, '0')} creada`);
        router.push(`/ordenes/${res.id}`);
        router.refresh();
      } catch (err) {
        const e = err as { message?: string };
        toast.error(e.message ?? 'No se pudo crear la orden');
      }
    });
  }

  const subUnits = practices.reduce((acc, p) => acc.plus(Money.of(p.units)), Money.zero());
  const totalParticular = Money.toWire(Money.mul(subUnits, ubParticular));

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1.4fr_minmax(280px,360px)]"
    >
      <div className="space-y-4">
        <Card title="Paciente">
          <PatientCombobox
            onSelect={(p) =>
              setPatient({
                id: p.id,
                firstName: p.firstName,
                lastName: p.lastName,
                dni: p.dni,
              })
            }
            autoFocus
          />
          {patient && (
            <div className="mt-3 rounded-md bg-[var(--color-bg-subtle)] px-3 py-2 text-xs">
              <p className="font-medium text-[var(--color-fg)]">
                {patient.lastName}, {patient.firstName}
              </p>
              <p className="tabular font-mono text-[var(--color-fg-muted)]">DNI {patient.dni}</p>
            </div>
          )}
        </Card>

        <Card title="Cobertura">
          <div className="space-y-3">
            <FormField label="Obra social" htmlFor="insurer">
              <Select value={insurerId} onValueChange={setInsurerId}>
                <SelectTrigger id="insurer">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {insurers.map((i) => (
                    <SelectItem key={i.id} value={i.id.toString()}>
                      {i.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="N° de afiliado" htmlFor="insuranceAffiliateNumber">
              <Input id="insuranceAffiliateNumber" name="insuranceAffiliateNumber" />
            </FormField>
          </div>
        </Card>

        <Card title="Médico solicitante">
          <div className="space-y-3">
            <FormField label="Médico" htmlFor="doctor-search">
              <DoctorCombobox onSelect={setDoctor} />
            </FormField>
            <FormField label="Diagnóstico" htmlFor="diagnosis">
              <Input id="diagnosis" name="diagnosis" />
            </FormField>
            <p className="text-[11px] text-[var(--color-fg-subtle)] leading-snug">
              ¿No aparece?{' '}
              <a
                href="/medicos/nuevo"
                target="_blank"
                rel="noreferrer"
                className="text-[var(--color-primary)] hover:underline"
              >
                Cargá un médico nuevo
              </a>
              .
            </p>
          </div>
        </Card>
      </div>

      <div className="space-y-4">
        <NBUGrid
          selected={practices}
          onChange={setPractices}
          ubInsurer={ubInsurer}
          ubParticular={ubParticular}
          searchAction={searchPracticesAction}
        />

        <Card title="Origen y observaciones">
          <div className="space-y-3">
            <FormField label="Origen" htmlFor="origin">
              <Select value={origin} onValueChange={(v) => setOrigin(v as typeof origin)}>
                <SelectTrigger id="origin">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ambulatorio">Ambulatorio</SelectItem>
                  <SelectItem value="internacion">Internación</SelectItem>
                  <SelectItem value="urgencia">Urgencia</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <div className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={isUrgent}
                onCheckedChange={(v) => setIsUrgent(v === true)}
                id="isUrgent"
              />
              <label
                htmlFor="isUrgent"
                className="cursor-pointer select-none text-[var(--color-fg)]"
              >
                Urgencia — suma 0,50 UB (661200)
              </label>
            </div>
            <FormField label="Notas" htmlFor="notes">
              <Input id="notes" name="notes" />
            </FormField>
          </div>
        </Card>
      </div>

      <aside>
        <div className="sticky top-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)]">
          <header className="border-[var(--color-border)] border-b px-5 py-3">
            <h3 className="font-medium text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
              Resumen
            </h3>
          </header>
          <dl className="space-y-2.5 px-5 py-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-[var(--color-fg-muted)]">UB Particular</dt>
              <dd>
                <MoneyDisplay value={ubParticular} />
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--color-fg-muted)]">Prácticas</dt>
              <dd className="tabular font-mono text-sm">{practices.length}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--color-fg-muted)]">Subtotal UB</dt>
              <dd className="tabular font-mono text-sm">{subUnits.toFixed(2)}</dd>
            </div>
          </dl>
          <div className="border-[var(--color-border)] border-t bg-[var(--color-bg-subtle)] px-5 py-3">
            <div className="flex items-baseline justify-between">
              <span className="font-medium text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
                Particular
              </span>
              <MoneyDisplay value={totalParticular} emphasis />
            </div>
            <p className="mt-1 text-[11px] text-[var(--color-fg-subtle)] leading-snug">
              Total preliminar — los actos bioquímicos se aplican al guardar.
            </p>
          </div>
          <div className="border-[var(--color-border)] border-t px-5 py-4">
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? 'Guardando…' : 'Crear orden'}
            </Button>
          </div>
        </div>
      </aside>
    </form>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)]">
      <header className="border-[var(--color-border)] border-b px-5 py-2.5">
        <h3 className="font-medium text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
          {title}
        </h3>
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}
