'use client';

import { Toaster as Sonner } from 'sonner';

export function Toaster() {
  return (
    <Sonner
      position="top-right"
      richColors
      closeButton
      toastOptions={{
        className: 'rounded-md border-border bg-card text-card-foreground shadow-md',
      }}
    />
  );
}
