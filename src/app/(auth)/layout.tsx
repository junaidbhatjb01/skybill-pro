
'use client';
import { SettingsProvider } from '@/context/SettingsContext';
import { UserProvider } from '@/context/UserContext';


export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
      <UserProvider>
        <SettingsProvider>
          <main className="flex min-h-screen flex-col items-center justify-center p-4">
              {children}
          </main>
        </SettingsProvider>
      </UserProvider>
  );
}
