'use client';

import { Plane } from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { useSettings } from '@/context/SettingsContext';
import { useEffect, useState } from 'react';

export function AppLogo({ className }: { className?: string }) {
  const { settings } = useSettings();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const logo = isMounted ? settings?.logo : null;
  const companyName = isMounted ? settings?.companyName : 'SkyBill Pro';

  return (
    <div className={cn("flex items-center gap-2 text-primary font-semibold", className)}>
      {logo ? (
        <Image src={logo} alt={companyName || 'Logo'} width={24} height={24} className="h-6 w-6 object-contain" />
      ) : (
        <Plane className="h-6 w-6" />
      )}
      <span className="text-xl">{companyName || 'SkyBill Pro'}</span>
    </div>
  );
}
