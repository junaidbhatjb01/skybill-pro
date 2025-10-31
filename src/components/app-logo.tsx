'use client';

import { Plane } from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { useSettings } from '@/context/SettingsContext';

export function AppLogo({ className }: { className?: string }) {
  const { settings } = useSettings();

  return (
    <div className={cn("flex items-center gap-2 text-primary font-semibold", className)}>
      {settings?.logo ? (
        <Image src={settings.logo} alt={settings.companyName || 'Logo'} width={24} height={24} className="h-6 w-6 object-contain" />
      ) : (
        <Plane className="h-6 w-6" />
      )}
      <span className="text-xl">{settings?.companyName || 'SkyBill Pro'}</span>
    </div>
  );
}
