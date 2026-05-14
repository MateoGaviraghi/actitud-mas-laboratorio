import type { ReactNode } from 'react';

import { Label } from '@/components/ui/label';
import { cn } from '@/lib/cn';

type FormFieldProps = {
  label: string;
  htmlFor: string;
  hint?: string | undefined;
  error?: string | undefined;
  required?: boolean | undefined;
  className?: string | undefined;
  children: ReactNode;
};

export function FormField({
  label,
  htmlFor,
  hint,
  error,
  required,
  className,
  children,
}: FormFieldProps) {
  const describedById = error ? `${htmlFor}-error` : hint ? `${htmlFor}-hint` : undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={htmlFor}>
        {label}
        {required && (
          <span className="ml-1 font-normal text-[var(--color-danger)]" aria-hidden>
            *
          </span>
        )}
      </Label>
      <div aria-describedby={describedById}>{children}</div>
      {error && (
        <p id={`${htmlFor}-error`} className="text-[var(--color-danger)] text-xs">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={`${htmlFor}-hint`} className="text-[var(--color-fg-muted)] text-xs">
          {hint}
        </p>
      )}
    </div>
  );
}
