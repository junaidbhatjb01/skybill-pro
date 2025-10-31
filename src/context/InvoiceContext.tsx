'use client';

import React, { createContext, useContext, ReactNode } from 'react';
import { collection, serverTimestamp } from 'firebase/firestore';
import { useFirestore, useUser, useCollection, useMemoFirebase, addDocumentNonBlocking } from '@/firebase';
import type { InvoiceFormValues, InvoiceItemFormValues } from '@/lib/schemas';
import { useInventory } from '@/context/InventoryContext';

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
  const { inventory, updateInventoryItemQuantity } = useInventory();

  const invoicesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'agencies', user.uid, 'invoices');
  }, [firestore, user]);

  const { data: invoices, isLoading } = useCollection<StoredInvoice>(invoicesQuery);

  const addInvoice = async (invoice: InvoiceFormValues) => {
    if (!firestore || !user || !inventory) {
      throw new Error('Required context is not available.');
    }
    const collectionRef = collection(firestore, 'agencies', user.uid, 'invoices');
    
    // Decrease stock for inventory items
    for (const item of invoice.items) {
      if (item.inventoryItemId) {
        const inventoryItem = inventory.find(i => i.id === item.inventoryItemId);
        if (inventoryItem && inventoryItem.quantity >= item.quantity) {
          const newQuantity = inventoryItem.quantity - item.quantity;
          await updateInventoryItemQuantity(item.inventoryItemId, newQuantity);
        } else {
          throw new Error(`Not enough stock for ${item.description}`);
        }
      }
    }

    addDocumentNonBlocking(collectionRef, {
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
