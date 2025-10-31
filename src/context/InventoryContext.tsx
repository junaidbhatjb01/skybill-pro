'use client';

import React, { createContext, useContext, ReactNode } from 'react';
import { collection, serverTimestamp, doc } from 'firebase/firestore';
import { useFirestore, useUser, useCollection, useMemoFirebase, addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import type { InventoryItemFormValues } from '@/lib/schemas';

export type StoredInventoryItem = InventoryItemFormValues & {
  id: string;
  agencyId: string;
  createdAt: any;
};

interface InventoryContextType {
  inventory: StoredInventoryItem[] | null;
  isLoading: boolean;
  addInventoryItem: (item: InventoryItemFormValues) => Promise<void>;
  updateInventoryItemQuantity: (itemId: string, newQuantity: number) => Promise<void>;
}

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

export const InventoryProvider = ({ children }: { children: ReactNode }) => {
  const firestore = useFirestore();
  const { user } = useUser();

  const inventoryQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'agencies', user.uid, 'inventory');
  }, [firestore, user]);

  const { data: inventory, isLoading } = useCollection<StoredInventoryItem>(inventoryQuery);

  const addInventoryItem = async (item: InventoryItemFormValues) => {
    if (!firestore || !user) {
      throw new Error('User or Firestore is not available.');
    }
    const collectionRef = collection(firestore, 'agencies', user.uid, 'inventory');
    const data = {
      ...item,
      agencyId: user.uid,
      createdAt: serverTimestamp(),
    };
    addDocumentNonBlocking(collectionRef, data);
  };

  const updateInventoryItemQuantity = async (itemId: string, newQuantity: number) => {
    if (!firestore || !user) {
      throw new Error('User or Firestore is not available.');
    }
    const docRef = doc(firestore, 'agencies', user.uid, 'inventory', itemId);
    const data = {
      quantity: newQuantity,
      updatedAt: serverTimestamp(),
    };
    updateDocumentNonBlocking(docRef, data);
  };

  return (
    <InventoryContext.Provider value={{ inventory, isLoading, addInventoryItem, updateInventoryItemQuantity }}>
      {children}
    </InventoryContext.Provider>
  );
};

export const useInventory = () => {
  const context = useContext(InventoryContext);
  if (context === undefined) {
    throw new Error('useInventory must be used within a InventoryProvider');
  }
  return context;
};
