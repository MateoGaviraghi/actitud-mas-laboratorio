import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  cta?: ReactNode;
};

export function EmptyState({ icon: Icon, title, description, cta }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-bg-subtle)]">
        <Icon className="h-5 w-5 text-[var(--color-fg-muted)]" strokeWidth={1.75} />
      </div>
      <h2 className="font-medium text-[var(--color-fg)] text-sm">{title}</h2>
      <p className="mt-1 max-w-sm text-[var(--color-fg-muted)] text-sm leading-relaxed">
        {description}
      </p>
      {cta && <div className="mt-5">{cta}</div>}
    </div>
  );
}
