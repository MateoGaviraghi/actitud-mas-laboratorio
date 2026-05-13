import { Beaker, FileText, LayoutDashboard, Settings, Users } from 'lucide-react';
import Link from 'next/link';

import { cn } from '@/lib/cn';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/ordenes', label: 'Órdenes', icon: FileText },
  { href: '/pacientes', label: 'Pacientes', icon: Users },
  { href: '/practicas', label: 'Prácticas', icon: Beaker },
  { href: '/admin', label: 'Administración', icon: Settings },
] as const;

export function Sidebar() {
  return (
    <aside className="hidden w-60 shrink-0 border-border border-r bg-card md:flex md:flex-col">
      <div className="flex h-14 items-center border-border border-b px-6">
        <span className="font-semibold">Lab Bioquímico</span>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent hover:text-accent-foreground',
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
