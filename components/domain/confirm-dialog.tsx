'use client';

import { AlertTriangle } from 'lucide-react';
import { type ReactNode, useState } from 'react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/cn';

type Tone = 'warning' | 'danger' | 'info';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: Tone;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
};

const TONE_STYLE: Record<Tone, { icon: string; ring: string }> = {
  warning: {
    icon: 'text-[var(--color-warning)]',
    ring: 'bg-[var(--color-warning-soft)]',
  },
  danger: {
    icon: 'text-[var(--color-danger)]',
    ring: 'bg-[var(--color-danger)]/10',
  },
  info: {
    icon: 'text-[var(--color-primary)]',
    ring: 'bg-[var(--color-primary-soft)]',
  },
};

/**
 * Confirmation dialog for destructive or wide-impact admin actions. Wraps
 * the action's submit so the user has to explicitly acknowledge before
 * anything mutates. Use for lab-config edits, role changes, UB updates.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'warning',
  loading = false,
  onConfirm,
}: Props) {
  const style = TONE_STYLE[tone];

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <div className="flex items-start gap-3">
          <div
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
              style.ring,
            )}
          >
            <AlertTriangle className={cn('h-5 w-5', style.icon)} strokeWidth={2} />
          </div>
          <AlertDialogHeader className="flex-1">
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div>{description}</div>
            </AlertDialogDescription>
          </AlertDialogHeader>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            disabled={loading}
            onClick={(e) => {
              e.preventDefault();
              void onConfirm();
            }}
          >
            {loading ? 'Aplicando…' : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/**
 * Hook helper for components that need to open/close a confirm dialog by
 * hand. Avoids repeating the useState boilerplate.
 */
export function useConfirm() {
  const [open, setOpen] = useState(false);
  return { open, setOpen };
}
