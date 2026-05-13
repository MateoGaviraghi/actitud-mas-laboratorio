'use client';

import { Download } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { getSupabase } from '@/lib/supabase-browser';
import { getTrpc } from '@/lib/trpc';

export function DownloadPdfButton({ orderId }: { orderId: number }) {
  const [loading, setLoading] = useState(false);

  async function onClick() {
    setLoading(true);
    try {
      const supabase = getSupabase();
      const { data } = await supabase.auth.getSession();
      const trpc = getTrpc(data.session?.access_token ?? null);
      // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
      const res = (await (trpc as any).reports.signedUrl.query({
        orderId,
        ttlSeconds: 900,
      })) as { url: string };
      window.open(res.url, '_blank', 'noreferrer,noopener');
    } catch (err) {
      const e = err as { message?: string };
      toast.error(e.message ?? 'No se pudo generar el enlace');
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      title="Descargar PDF"
      className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-2 text-[var(--color-fg)] text-xs transition-colors hover:bg-[var(--color-bg-subtle)] disabled:opacity-50"
    >
      <Download className="h-3.5 w-3.5" />
      {loading ? '…' : 'PDF'}
    </button>
  );
}
