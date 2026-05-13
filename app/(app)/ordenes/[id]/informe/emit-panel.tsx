'use client';

import { CheckCircle2, Download, FileText } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { getSupabase } from '@/lib/supabase-browser';
import { getTrpc } from '@/lib/trpc';

export function EmitirInformePanel({
  orderId,
  emitted,
  canEmit,
}: {
  orderId: number;
  emitted: boolean;
  canEmit: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  async function getSignedUrl(): Promise<string | null> {
    try {
      const supabase = getSupabase();
      const { data } = await supabase.auth.getSession();
      const trpc = getTrpc(data.session?.access_token ?? null);
      // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
      const res = (await (trpc as any).reports.signedUrl.query({
        orderId,
        ttlSeconds: 900,
      })) as { url: string };
      return res.url;
    } catch (err) {
      const e = err as { message?: string };
      toast.error(e.message ?? 'No se pudo generar el enlace');
      return null;
    }
  }

  function onEmit() {
    startTransition(async () => {
      try {
        const supabase = getSupabase();
        const { data } = await supabase.auth.getSession();
        const trpc = getTrpc(data.session?.access_token ?? null);
        // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
        await (trpc as any).reports.emit.mutate({ orderId });
        toast.success('Informe emitido y firmado');
        // Open the PDF in a new tab.
        const url = await getSignedUrl();
        if (url) window.open(url, '_blank', 'noreferrer,noopener');
        router.refresh();
      } catch (err) {
        const e = err as { message?: string };
        toast.error(e.message ?? 'No se pudo emitir el informe');
      }
    });
  }

  async function onDownload() {
    const url = await getSignedUrl();
    if (url) window.open(url, '_blank', 'noreferrer,noopener');
  }

  if (emitted) {
    return (
      <div className="space-y-4 rounded-lg border border-[var(--color-success)]/20 bg-[var(--color-success-soft)] p-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[var(--color-success)]" />
          <div>
            <h3 className="font-semibold text-[var(--color-success)] text-sm">
              Informe emitido y firmado
            </h3>
            <p className="mt-0.5 text-[var(--color-fg-muted)] text-sm">
              La orden está bloqueada para edición. Podés descargar el PDF cuantas veces necesites.
            </p>
          </div>
        </div>
        <Button onClick={onDownload}>
          <Download className="h-4 w-4" />
          Descargar PDF
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-6 shadow-[var(--shadow-xs)]">
      <div>
        <h3 className="font-semibold text-[var(--color-fg)] text-sm">Listo para emitir</h3>
        <p className="mt-1 text-[var(--color-fg-muted)] text-sm">
          Al emitir se genera el PDF, se firma con tus datos y la orden queda bloqueada. El PDF se
          abre automáticamente al terminar.
        </p>
      </div>
      {canEmit ? (
        <Button onClick={onEmit} disabled={pending}>
          <FileText className="h-4 w-4" />
          {pending ? 'Emitiendo…' : 'Emitir y firmar'}
        </Button>
      ) : (
        <p className="text-[var(--color-warning)] text-sm">
          Solo administradores y bioquímicos pueden emitir el informe.
        </p>
      )}
    </div>
  );
}
