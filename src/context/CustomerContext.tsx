'use client';

import React, { createContext, useContext, ReactNode } from 'react';
import { collection, serverTimestamp } from 'firebase/firestore';
import { useFirestore, useUser, useCollection, useMemoFirebase, addDocumentNonBlocking } from '@/firebase';
import { CustomerFormValues } from '@/lib/schemas';

export type StoredCustomer = CustomerFormValues & {
  id: string;
  agencyId: string;
  createdAt: any;
};

interface CustomerContextType {
  customers: StoredCustomer[] | null;
  isLoading: boolean;
  addCustomer: (customer: CustomerFormValues) => void;
}

const CustomerContext = createContext<CustomerContextType | undefined>(undefined);

export const CustomerProvider = ({ children }: { children: ReactNode }) => {
  const firestore = useFirestore();
  const { user } = useUser();

  const customersQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    // Assuming customers are global for now, but linked to an agency on creation
    return collection(firestore, 'customers');
  }, [firestore, user]);

  const { data: customers, isLoading } = useCollection<StoredCustomer>(customersQuery);

  const addCustomer = (customer: CustomerFormValues) => {
    if (!firestore || !user) {
      throw new Error('User or Firestore is not available.');
    }
    const collectionRef = collection(firestore, 'customers');
    addDocumentNonBlocking(collectionRef, {
      ...customer,
      agencyId: user.uid, // Track which agency added the customer
      createdAt: serverTimestamp(),
    });
  };

  return (
    <CustomerContext.Provider value={{ customers, isLoading, addCustomer }}>
      {children}
    </CustomerContext.Provider>
  );
};

export const useCustomers = () => {
  const context = useContext(CustomerContext);
  if (context === undefined) {
    throw new Error('useCustomers must be used within a CustomerProvider');
  }
  return context;
};
