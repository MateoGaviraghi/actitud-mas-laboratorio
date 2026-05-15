'use client';

import {
  ClipboardList,
  FlaskConical,
  Home,
  Settings,
  ShieldCheck,
  Stethoscope,
  TrendingUp,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { cn } from '@/lib/cn';

import type { AppRole } from '@/lib/auth/session';

type Branding = {
  legalName: string;
  shortName: string | null;
  city: string;
  province: string;
  logoUrl: string | null;
};

type NavItem = { href: string; label: string; icon: typeof Home };

const PRIMARY: NavItem[] = [
  { href: '/', label: 'Inicio', icon: Home },
  { href: '/ordenes', label: 'Órdenes', icon: ClipboardList },
  { href: '/pacientes', label: 'Pacientes', icon: Users },
  { href: '/medicos', label: 'Médicos', icon: Stethoscope },
  { href: '/practicas', label: 'Prácticas', icon: FlaskConical },
  { href: '/obras-sociales', label: 'Obras sociales', icon: ShieldCheck },
  { href: '/reportes', label: 'Reportes', icon: TrendingUp },
];

const ADMIN: NavItem[] = [{ href: '/admin', label: 'Administración', icon: Settings }];

export function Sidebar({ userRole, branding }: { userRole: AppRole; branding: Branding }) {
  const pathname = usePathname();
  const displayName = branding.shortName || branding.legalName;
  const logoSrc = branding.logoUrl || '/lab-logo.jpg';

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-[var(--color-border)] border-r bg-[var(--color-bg-elevated)] md:flex">
      <div className="flex h-14 items-center gap-2.5 border-[var(--color-border)] border-b px-5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[var(--color-border)] bg-white">
          {/* biome-ignore lint/performance/noImgElement: branding URL is user-provided, not bundled */}
          <img
            src={logoSrc}
            alt={displayName}
            width={32}
            height={32}
            className="h-full w-full object-contain"
          />
        </div>
        <div className="min-w-0 leading-tight">
          <p className="truncate font-semibold text-[var(--color-fg)] text-sm">{displayName}</p>
          <p className="truncate text-[10px] text-[var(--color-fg-subtle)] uppercase tracking-wide">
            Laboratorio · {branding.city}
          </p>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 py-4">
        <p className="px-2 pb-1 font-medium text-[10px] text-[var(--color-fg-subtle)] uppercase tracking-wide">
          Operación
        </p>
        {PRIMARY.map((item) => (
          <NavLink key={item.href} item={item} pathname={pathname} />
        ))}
        {userRole === 'admin' && (
          <>
            <p className="px-2 pt-4 pb-1 font-medium text-[10px] text-[var(--color-fg-subtle)] uppercase tracking-wide">
              Sistema
            </p>
            {ADMIN.map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} />
            ))}
          </>
        )}
      </nav>

      <div className="border-[var(--color-border)] border-t px-4 py-3">
        <p className="text-[10px] text-[var(--color-fg-subtle)]">v0.1 · Phase 1</p>
      </div>
    </aside>
  );
}

function NavLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const Icon = item.icon;
  const isActive =
    item.href === '/'
      ? pathname === '/'
      : pathname === item.href || pathname.startsWith(`${item.href}/`);
  return (
    <Link
      href={item.href}
      className={cn(
        'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors',
        isActive
          ? 'bg-[var(--color-primary-soft)] font-medium text-[var(--color-primary-hover)]'
          : 'text-[var(--color-fg-muted)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-fg)]',
      )}
    >
      <Icon className="h-4 w-4 shrink-0" strokeWidth={2} />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}
