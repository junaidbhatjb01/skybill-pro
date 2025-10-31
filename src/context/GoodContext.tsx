
'use client';

import React, { createContext, useContext, ReactNode } from 'react';
import { collection, addDoc, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
import { useFirestore, useUser, useCollection, useMemoFirebase, errorEmitter, FirestorePermissionError } from '@/firebase';
import type { GoodFormValues } from '@/lib/schemas';

export type StoredGood = GoodFormValues & {
  id: string;
  agencyId: string;
  createdAt: any;
};

interface GoodContextType {
  goods: StoredGood[] | null;
  isLoading: boolean;
  addGood: (good: GoodFormValues) => Promise<void>;
  updateGoodQuantity: (goodId: string, newQuantity: number) => Promise<void>;
}

const GoodContext = createContext<GoodContextType | undefined>(undefined);

export const GoodProvider = ({ children }: { children: ReactNode }) => {
  const firestore = useFirestore();
  const { user } = useUser();

  const goodsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'agencies', user.uid, 'goods');
  }, [firestore, user]);

  const { data: goods, isLoading } = useCollection<StoredGood>(goodsQuery);

  const addGood = async (good: GoodFormValues) => {
    if (!firestore || !user) {
      throw new Error('User or Firestore is not available.');
    }
    const collectionRef = collection(firestore, 'agencies', user.uid, 'goods');
    const data = {
      ...good,
      agencyId: user.uid,
      createdAt: serverTimestamp(),
    };
    
    // This now returns a promise that will reject on error,
    // which the UI will catch.
    await addDoc(collectionRef, data).catch(error => {
      errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
          path: collectionRef.path,
          operation: 'create',
          requestResourceData: data,
        })
      );
      // Re-throw the error to be caught by the calling function's async/await
      throw error;
    });
  };

  const updateGoodQuantity = async (goodId: string, newQuantity: number) => {
    if (!firestore || !user) {
      throw new Error('User or Firestore is not available.');
    }
    const docRef = doc(firestore, 'agencies', user.uid, 'goods', goodId);
    const data = {
      quantity: newQuantity,
      updatedAt: serverTimestamp(),
    };
    await updateDoc(docRef, data).catch(error => {
      errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
          path: docRef.path,
          operation: 'update',
          requestResourceData: data,
        })
      );
       // Re-throw the error to be caught by the calling function's async/await
      throw error;
    });
  };

  return (
    <GoodContext.Provider value={{ goods, isLoading, addGood, updateGoodQuantity }}>
      {children}
    </GoodContext.Provider>
  );
};

export const useGoods = () => {
  const context = useContext(GoodContext);
  if (context === undefined) {
    throw new Error('useGoods must be used within a GoodProvider');
  }
  return context;
};
