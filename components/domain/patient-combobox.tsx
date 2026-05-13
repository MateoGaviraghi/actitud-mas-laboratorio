'use client';

import { Search } from 'lucide-react';
import { useEffect, useRef, useState, useTransition } from 'react';

import { Input } from '@/components/ui/input';
import { cn } from '@/lib/cn';
import { getSupabase } from '@/lib/supabase-browser';
import { getTrpc } from '@/lib/trpc';

export type PatientOption = {
  id: number;
  dni: string;
  firstName: string;
  lastName: string;
};

type Props = {
  onSelect: (patient: PatientOption) => void;
  initialValue?: string;
  autoFocus?: boolean;
};

export function PatientCombobox({ onSelect, initialValue = '', autoFocus }: Props) {
  const [query, setQuery] = useState(initialValue);
  const [results, setResults] = useState<PatientOption[]>([]);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: debounced on query change only
  useEffect(() => {
    if (!query || query.length < 2) {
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
          const res = (await (trpc as any).patients.search.query({
            query,
            limit: 8,
          })) as PatientOption[];
          setResults(res);
        } catch {
          setResults([]);
        }
      });
    }, 220);
    return () => clearTimeout(id);
  }, [query]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 h-4 w-4 text-[var(--color-fg-subtle)]" />
        <Input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Buscar por DNI o apellido…"
          autoComplete="off"
          autoFocus={autoFocus}
          className="pl-9"
        />
      </div>
      {open && (results.length > 0 || pending) && (
        <div className="absolute top-full right-0 left-0 z-20 mt-1 overflow-hidden rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-md)]">
          {pending && (
            <div className="px-3 py-2 text-[var(--color-fg-muted)] text-xs">Buscando…</div>
          )}
          {results.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                onSelect(p);
                setQuery(`${p.lastName}, ${p.firstName}`);
                setOpen(false);
              }}
              className={cn(
                'flex w-full items-center justify-between border-[var(--color-border)] border-b px-3 py-2 text-left text-sm last:border-0 hover:bg-[var(--color-bg-subtle)]',
              )}
            >
              <span className="font-medium text-[var(--color-fg)]">
                {p.lastName}, {p.firstName}
              </span>
              <span className="tabular font-mono text-[var(--color-fg-muted)] text-xs">
                DNI {p.dni}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
