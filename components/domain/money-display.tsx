import { cn } from '@/lib/cn';
import { Money } from '@/lib/money';

type Props = {
  value: string | number | null | undefined;
  emphasis?: boolean;
  className?: string;
};

export function MoneyDisplay({ value, emphasis, className }: Props) {
  if (value === null || value === undefined || value === '') {
    return <span className={cn('text-[var(--color-fg-subtle)]', className)}>—</span>;
  }
  const display = Money.toDisplay(typeof value === 'number' ? value.toString() : value);
  return (
    <span
      className={cn(
        'tabular font-mono text-[var(--color-fg)]',
        emphasis && 'font-semibold text-base',
        className,
      )}
    >
      {display}
    </span>
  );
}
