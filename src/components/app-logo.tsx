'use client';

import { Plane } from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { useAuth, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';

export function AppLogo({ className }: { className?: string }) {
  const firestore = useFirestore();
  const { user } = useAuth();
  
  const agencyRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, 'agencies', user.uid);
  }, [firestore, user]);
  
  const { data: settings } = useDoc(agencyRef);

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
