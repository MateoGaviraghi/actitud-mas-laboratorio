import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';

import { Sidebar } from '@/components/layout/sidebar';
import { Topbar } from '@/components/layout/topbar';
import { getSessionUser } from '@/lib/auth/session';
import { getServerTrpc } from '@/lib/trpc-server';

type LabBranding = {
  legalName: string;
  shortName: string | null;
  city: string;
  province: string;
  logoUrl: string | null;
};

const FALLBACK_BRANDING: LabBranding = {
  legalName: 'Laboratorio',
  shortName: null,
  city: 'Santa Fe',
  province: 'Santa Fe',
  logoUrl: null,
};

async function loadBranding(): Promise<LabBranding> {
  try {
    const trpc = await getServerTrpc();
    // biome-ignore lint/suspicious/noExplicitAny: vanilla client typing pending
    const cfg = (await (trpc as any).labConfig.get.query()) as {
      legalName: string;
      shortName: string | null;
      city: string;
      province: string;
      logoUrl: string | null;
    } | null;
    if (!cfg) return FALLBACK_BRANDING;
    return {
      legalName: cfg.legalName,
      shortName: cfg.shortName,
      city: cfg.city,
      province: cfg.province,
      logoUrl: cfg.logoUrl,
    };
  } catch {
    // First-load case: lab_config not seeded yet, or back unreachable.
    // Sidebar renders with a generic label rather than crashing the whole app.
    return FALLBACK_BRANDING;
  }
}

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect('/login');

  const branding = await loadBranding();

  return (
    <div className="flex min-h-screen bg-[var(--color-bg)]">
      <Sidebar userRole={user.role} branding={branding} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar user={user} />
        <main className="flex-1 overflow-auto">
          <div className="mx-auto w-full max-w-[1440px] px-6 py-8 lg:px-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
