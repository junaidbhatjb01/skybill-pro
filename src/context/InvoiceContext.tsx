
'use client';

import React, { createContext, useContext, ReactNode } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import type { InvoiceFormValues, InvoiceItemFormValues } from '@/lib/schemas';
import { useGoods } from './GoodContext';

export type StoredInvoice = InvoiceFormValues & { 
  id: string;
  agencyId: string;
  createdAt: any;
};

interface InvoiceContextType {
  invoices: StoredInvoice[] | null;
  isLoading: boolean;
  addInvoice: (invoice: InvoiceFormValues) => Promise<void>;
}

const InvoiceContext = createContext<InvoiceContextType | undefined>(undefined);

export const InvoiceProvider = ({ children }: { children: ReactNode }) => {
  const firestore = useFirestore();
  const { user } = useUser();
  const { goods, updateGoodQuantity } = useGoods();

  const invoicesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'agencies', user.uid, 'invoices');
  }, [firestore, user]);

  const { data: invoices, isLoading } = useCollection<StoredInvoice>(invoicesQuery);

  const addInvoice = async (invoice: InvoiceFormValues) => {
    if (!firestore || !user || !goods) {
      throw new Error('Required context is not available.');
    }
    const collectionRef = collection(firestore, 'agencies', user.uid, 'invoices');
    
    // Decrease stock for goods
    for (const item of invoice.items) {
      if (item.goodId) {
        const good = goods.find(g => g.id === item.goodId);
        if (good && good.quantity >= item.quantity) {
          const newQuantity = good.quantity - item.quantity;
          await updateGoodQuantity(item.goodId, newQuantity);
        } else {
          throw new Error(`Not enough stock for ${item.description}`);
        }
      }
    }

    await addDoc(collectionRef, {
      ...invoice,
      agencyId: user.uid,
      createdAt: serverTimestamp(),
    });
  };

  return (
    <InvoiceContext.Provider value={{ invoices, isLoading, addInvoice }}>
      {children}
    </InvoiceContext.Provider>
  );
};

export const useInvoices = () => {
  const context = useContext(InvoiceContext);
  if (context === undefined) {
    throw new Error('useInvoices must be used within an InvoiceProvider');
  }
  return context;
};
