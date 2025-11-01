
'use client';

import { DataProvider } from '@/context/DataContext';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
      <DataProvider>
          <main className="flex min-h-screen flex-col items-center justify-center p-4">
              {children}
          </main>
      </DataProvider>
  );
}
