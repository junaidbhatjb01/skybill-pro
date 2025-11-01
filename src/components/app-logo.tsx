
'use client';

import { Plane } from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { useData } from '@/context/DataContext';

export function AppLogo({ className }: { className?: string }) {
  const { settings } = useData();

  const logo = settings?.logo;
  const companyName = settings?.companyName || 'SkyBill Pro';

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
