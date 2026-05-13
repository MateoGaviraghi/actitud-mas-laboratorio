'use client';

import { ChevronDown, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { AppRole, SessionUser } from '@/lib/auth/session';
import { getSupabase } from '@/lib/supabase-browser';

const ROLE_LABEL: Record<AppRole, string> = {
  admin: 'Administrador',
  recepcion: 'Recepción',
  bioquimico: 'Bioquímico',
};

export function Topbar({ user }: { user: SessionUser }) {
  const router = useRouter();
  const display = user.displayName ?? user.email;
  const initials = display
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? '')
    .join('');

  async function handleLogout() {
    const supabase = getSupabase();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <header className="flex h-14 items-center justify-end gap-4 border-[var(--color-border)] border-b bg-[var(--color-bg-elevated)] px-6">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="h-9 gap-2.5 px-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-primary-soft)] font-semibold text-[var(--color-primary-hover)] text-xs">
              {initials || '?'}
            </span>
            <span className="hidden flex-col items-start leading-tight sm:flex">
              <span className="font-medium text-[var(--color-fg)] text-sm">{display}</span>
              <span className="text-[10px] text-[var(--color-fg-subtle)] uppercase tracking-wide">
                {ROLE_LABEL[user.role]}
              </span>
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-[var(--color-fg-subtle)]" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-[12rem]">
          <div className="px-2 py-1.5">
            <p className="font-medium text-[var(--color-fg)] text-sm">{display}</p>
            <p className="text-[var(--color-fg-muted)] text-xs">{user.email}</p>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
            <LogOut className="mr-2 h-4 w-4" />
            Cerrar sesión
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
