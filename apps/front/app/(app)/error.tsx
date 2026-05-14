'use client';

import { AlertTriangle, RotateCw } from 'lucide-react';
import { useEffect } from 'react';

import { Button } from '@/components/ui/button';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // biome-ignore lint/suspicious/noConsoleLog: surface error to browser devtools
    console.error('AppError boundary:', error);
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl">
      <section className="rounded-lg border border-[var(--color-danger)]/15 bg-[var(--color-danger-soft)] p-6">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-[var(--color-danger)]" />
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-[var(--color-danger)]">
              Error al renderizar la página
            </h2>
            <p className="mt-2 break-words font-mono text-[var(--color-fg)] text-xs">
              <span className="text-[var(--color-danger)]">message:</span> {error.message}
            </p>
            {error.digest && (
              <p className="mt-1 font-mono text-[var(--color-fg-muted)] text-xs">
                <span className="text-[var(--color-danger)]">digest:</span> {error.digest}
              </p>
            )}
            {error.stack && (
              <details className="mt-3">
                <summary className="cursor-pointer text-[var(--color-fg-muted)] text-xs">
                  Stack trace
                </summary>
                <pre className="mt-2 max-h-64 overflow-auto rounded border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3 text-[10px] text-[var(--color-fg-muted)]">
                  {error.stack}
                </pre>
              </details>
            )}
            <div className="mt-4 flex gap-2">
              <Button onClick={reset} variant="outline" size="sm">
                <RotateCw className="h-3.5 w-3.5" />
                Reintentar
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
