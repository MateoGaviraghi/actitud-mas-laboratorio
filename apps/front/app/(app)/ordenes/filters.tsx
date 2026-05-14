'use client';

import { X } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type Insurer = { id: number; name: string };

const STATUS_OPTIONS = [
  { value: '', label: 'Todos' },
  { value: 'borrador', label: 'Borrador' },
  { value: 'confirmada', label: 'Confirmada' },
  { value: 'en_proceso', label: 'En proceso' },
  { value: 'resultados_cargados', label: 'Resultados cargados' },
  { value: 'emitida', label: 'Emitida' },
  { value: 'entregada', label: 'Entregada' },
  { value: 'anulada', label: 'Anulada' },
];

export function OrdersFilters({ insurers }: { insurers: Insurer[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [search, setSearch] = useState(params.get('q') ?? '');
  const [status, setStatus] = useState(params.get('status') ?? '');
  const [insurer, setInsurer] = useState(params.get('insurer') ?? '');
  const [from, setFrom] = useState(params.get('from') ?? '');
  const [to, setTo] = useState(params.get('to') ?? '');

  const hasFilters = useMemo(
    () => Boolean(search || status || insurer || from || to),
    [search, status, insurer, from, to],
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: router is stable, only filters trigger
  useEffect(() => {
    const id = setTimeout(() => {
      const next = new URLSearchParams();
      if (search) next.set('q', search);
      if (status) next.set('status', status);
      if (insurer) next.set('insurer', insurer);
      if (from) next.set('from', from);
      if (to) next.set('to', to);
      router.replace(`/ordenes?${next.toString()}`);
    }, 220);
    return () => clearTimeout(id);
  }, [search, status, insurer, from, to]);

  function clearAll() {
    setSearch('');
    setStatus('');
    setInsurer('');
    setFrom('');
    setTo('');
  }

  return (
    <div className="mb-4 grid grid-cols-1 gap-2 md:grid-cols-[1fr_180px_180px_140px_140px_auto]">
      <Input
        placeholder="Buscar por protocolo, DNI, paciente…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <select
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        className="h-9 rounded-md border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-3 text-[var(--color-fg)] text-sm shadow-[var(--shadow-xs)]"
      >
        {STATUS_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <select
        value={insurer}
        onChange={(e) => setInsurer(e.target.value)}
        className="h-9 rounded-md border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-3 text-[var(--color-fg)] text-sm shadow-[var(--shadow-xs)]"
      >
        <option value="">Todas las OS</option>
        {insurers.map((i) => (
          <option key={i.id} value={i.id}>
            {i.name}
          </option>
        ))}
      </select>
      <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
      <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      {hasFilters && (
        <Button variant="outline" size="sm" onClick={clearAll}>
          <X className="h-3.5 w-3.5" />
          Limpiar
        </Button>
      )}
    </div>
  );
}
