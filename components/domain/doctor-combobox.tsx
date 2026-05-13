'use client';

import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState, useTransition } from 'react';

import { Input } from '@/components/ui/input';
import { cn } from '@/lib/cn';
import { getSupabase } from '@/lib/supabase-browser';
import { getTrpc } from '@/lib/trpc';

export type DoctorOption = {
  id: number;
  firstName: string;
  lastName: string;
  matricula: string;
  specialty: string | null;
};

type Props = {
  onSelect: (doctor: DoctorOption | null) => void;
  initialValue?: string;
  placeholder?: string;
};

export function DoctorCombobox({
  onSelect,
  initialValue = '',
  placeholder = 'Buscar médico por apellido o matrícula…',
}: Props) {
  const [query, setQuery] = useState(initialValue);
  const [results, setResults] = useState<DoctorOption[]>([]);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<DoctorOption | null>(null);
  const [pending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: debounced on query change only
  useEffect(() => {
    if (!query || query.length < 2 || selected) {
      setResults([]);
      return;
    }
    const id = setTimeout(() => {
      startTransition(async () => {
        try {
          const supabase = getSupabase();
          const { data } = await supabase.auth.getSession();
          const trpc = getTrpc(data.session?.access_token ?? null);
          // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
          const res = (await (trpc as any).doctors.search.query({
            query,
            limit: 8,
          })) as DoctorOption[];
          setResults(res);
        } catch {
          setResults([]);
        }
      });
    }, 220);
    return () => clearTimeout(id);
  }, [query, selected]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  function pick(d: DoctorOption) {
    setSelected(d);
    setQuery(`${d.lastName}, ${d.firstName}`);
    setOpen(false);
    onSelect(d);
  }

  function clear() {
    setSelected(null);
    setQuery('');
    setResults([]);
    onSelect(null);
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 h-4 w-4 text-[var(--color-fg-subtle)]" />
        <Input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (selected) {
              setSelected(null);
              onSelect(null);
            }
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          autoComplete="off"
          className="pr-9 pl-9"
        />
        {selected && (
          <button
            type="button"
            onClick={clear}
            aria-label="Quitar médico"
            className="-translate-y-1/2 absolute top-1/2 right-2 rounded p-1 hover:bg-[var(--color-bg-subtle)]"
          >
            <X className="h-3.5 w-3.5 text-[var(--color-fg-muted)]" />
          </button>
        )}
      </div>
      {selected && (
        <p className="mt-1.5 tabular font-mono text-[var(--color-fg-muted)] text-xs">
          M.P. {selected.matricula}
          {selected.specialty ? ` · ${selected.specialty}` : ''}
        </p>
      )}
      {open && !selected && (results.length > 0 || pending) && (
        <div className="absolute top-full right-0 left-0 z-20 mt-1 overflow-hidden rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-md)]">
          {pending && (
            <div className="px-3 py-2 text-[var(--color-fg-muted)] text-xs">Buscando…</div>
          )}
          {results.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => pick(d)}
              className={cn(
                'flex w-full items-center justify-between gap-3 border-[var(--color-border)] border-b px-3 py-2 text-left text-sm last:border-0 hover:bg-[var(--color-bg-subtle)]',
              )}
            >
              <span className="truncate font-medium text-[var(--color-fg)]">
                {d.lastName}, {d.firstName}
                {d.specialty ? (
                  <span className="ml-2 font-normal text-[var(--color-fg-muted)] text-xs">
                    {d.specialty}
                  </span>
                ) : null}
              </span>
              <span className="shrink-0 tabular font-mono text-[var(--color-fg-muted)] text-xs">
                M.P. {d.matricula}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
