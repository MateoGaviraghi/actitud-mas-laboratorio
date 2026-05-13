import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { TrpcProvider } from '@/components/providers/trpc-provider';

import './globals.css';

export const metadata: Metadata = {
  title: 'Lab Bioquímico',
  description: 'Sistema de gestión para laboratorio bioquímico',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-AR">
      <body>
        <TrpcProvider>{children}</TrpcProvider>
      </body>
    </html>
  );
}
