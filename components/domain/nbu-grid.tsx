'use client';

import { Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, useTransition } from 'react';

import { MoneyDisplay } from '@/components/domain/money-display';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/cn';
import { Money } from '@/lib/money';

export type CatalogPractice = {
  id: number;
  nbuCode: string;
  name: string;
  units: string;
  isSpecialAct: boolean;
};

type NBUGridProps = {
  selected: CatalogPractice[];
  onChange: (selected: CatalogPractice[]) => void;
  ubInsurer: string;
  ubParticular: string;
  searchAction: (query: string) => Promise<CatalogPractice[]>;
};

export function NBUGrid({
  selected,
  onChange,
  ubInsurer,
  ubParticular,
  searchAction,
}: NBUGridProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)]">
      <header className="flex items-center justify-between border-[var(--color-border)] border-b px-5 py-3">
        <div>
          <h3 className="font-semibold text-[var(--color-fg)] text-sm">Prácticas</h3>
          <p className="mt-0.5 text-[var(--color-fg-muted)] text-xs">Agregá del catálogo NBU</p>
        </div>
        <span className="tabular font-mono text-[var(--color-fg-muted)] text-xs">
          {selected.length} seleccionada{selected.length === 1 ? '' : 's'}
        </span>
      </header>

      <table className="w-full text-sm">
        <thead>
          <tr className="border-[var(--color-border)] border-b bg-[var(--color-bg-subtle)] text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
            <th className="w-[90px] px-5 py-2 text-left font-medium">Código</th>
            <th className="px-5 py-2 text-left font-medium">Práctica</th>
            <th className="w-[60px] px-3 py-2 text-right font-medium">UB</th>
            <th className="w-[110px] px-3 py-2 text-right font-medium">Particular</th>
            <th className="w-10" />
          </tr>
        </thead>
        <tbody>
          {selected.length === 0 && (
            <tr>
              <td
                colSpan={5}
                className="px-5 py-10 text-center text-[var(--color-fg-muted)] text-sm"
              >
                Buscá y agregá una práctica para empezar.
              </td>
            </tr>
          )}
          {selected.map((practice, idx) => (
            <tr
              key={`${practice.id}-${idx}`}
              className="border-[var(--color-border)] border-b last:border-0"
            >
              <td className="tabular px-5 py-2 font-mono text-[var(--color-fg-muted)] text-xs">
                {practice.nbuCode}
              </td>
              <td className="px-5 py-2 text-[var(--color-fg)]">{practice.name}</td>
              <td className="tabular px-3 py-2 text-right font-mono text-[var(--color-fg-muted)] text-xs">
                {practice.units}
              </td>
              <td className="px-3 py-2 text-right">
                <MoneyDisplay
                  value={Money.toWire(Money.mul(Money.of(practice.units), ubParticular))}
                />
              </td>
              <td className="pr-3">
                <button
                  type="button"
                  aria-label="Quitar"
                  className="rounded p-1.5 text-[var(--color-fg-subtle)] transition-colors hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)]"
                  onClick={() => onChange(selected.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <Adder
        onAdd={(p) => {
          if (selected.some((s) => s.id === p.id)) return;
          onChange([...selected, p]);
        }}
        searchAction={searchAction}
      />

      <Totals selected={selected} ubInsurer={ubInsurer} ubParticular={ubParticular} />
    </div>
  );
}

function Adder({
  onAdd,
  searchAction,
}: {
  onAdd: (p: CatalogPractice) => void;
  searchAction: (q: string) => Promise<CatalogPractice[]>;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CatalogPractice[]>([]);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: searchAction is stable per parent
  useEffect(() => {
    if (!query || query.length < 2) {
      setResults([]);
      return;
    }
    const id = setTimeout(() => {
      startTransition(async () => {
        const res = await searchAction(query);
        setResults(res);
      });
    }, 220);
    return () => clearTimeout(id);
  }, [query]);

  useEffect(() => {
    function close(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative border-[var(--color-border)] border-t bg-[var(--color-bg-subtle)] px-5 py-2.5"
    >
      <div className="relative flex items-center gap-2">
        <Search className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 z-10 h-4 w-4 text-[var(--color-fg-subtle)]" />
        <Input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Agregar práctica (código o nombre)…"
          className="h-9 bg-[var(--color-bg-elevated)] pl-9"
        />
        <Plus className="h-4 w-4 shrink-0 text-[var(--color-fg-subtle)]" />
      </div>
      {open && (results.length > 0 || pending) && (
        <div className="absolute top-full right-5 left-5 z-20 mt-1 overflow-hidden rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-md)]">
          {pending && (
            <div className="px-3 py-2 text-[var(--color-fg-muted)] text-xs">Buscando…</div>
          )}
          {results.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                onAdd(p);
                setQuery('');
                setResults([]);
                setOpen(false);
              }}
              className={cn(
                'grid w-full grid-cols-[90px_1fr_60px] items-center gap-3 border-[var(--color-border)] border-b px-3 py-2 text-left text-sm last:border-0 hover:bg-[var(--color-bg-subtle)]',
              )}
            >
              <span className="tabular font-mono text-[var(--color-fg-muted)] text-xs">
                {p.nbuCode}
              </span>
              <span className="truncate text-[var(--color-fg)]">{p.name}</span>
              <span className="tabular text-right font-mono text-[var(--color-fg-muted)] text-xs">
                {p.units} UB
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Totals({
  selected,
  ubInsurer,
  ubParticular,
}: {
  selected: CatalogPractice[];
  ubInsurer: string;
  ubParticular: string;
}) {
  const subUnits = selected.reduce((acc, p) => acc.plus(Money.of(p.units)), Money.zero());
  const totalParticular = Money.toWire(Money.mul(subUnits, ubParticular));
  const totalInsurer = Money.toWire(Money.mul(subUnits, ubInsurer));
  return (
    <div className="border-[var(--color-border)] border-t bg-[var(--color-bg-elevated)] px-5 py-3 text-sm">
      <div className="grid grid-cols-3 items-baseline gap-4">
        <div>
          <p className="text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
            Subtotal
          </p>
          <p className="tabular font-mono text-[var(--color-fg)]">{subUnits.toFixed(2)} UB</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
            Particular
          </p>
          <MoneyDisplay value={totalParticular} />
        </div>
        <div className="text-right">
          <p className="text-[10px] text-[var(--color-fg-muted)] uppercase tracking-wide">
            Obra social
          </p>
          <MoneyDisplay value={totalInsurer} className="text-[var(--color-fg-muted)]" />
        </div>
      </div>
      <p className="mt-2 text-[11px] text-[var(--color-fg-subtle)]">
        El total final con actos bioquímicos (660001 · 661200 · 662001) se calcula al guardar.
      </p>
    </div>
  );
}
