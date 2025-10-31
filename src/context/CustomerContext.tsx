'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import { CustomerFormValues } from '@/lib/schemas';

export type StoredCustomer = CustomerFormValues & {
  id: string;
  agencyId: string;
  createdAt: Date;
};

interface CustomerContextType {
  customers: StoredCustomer[];
  isLoading: boolean;
  addCustomer: (customer: CustomerFormValues) => void;
}

const CustomerContext = createContext<CustomerContextType | undefined>(undefined);

export const CustomerProvider = ({ children }: { children: ReactNode }) => {
  const [customers, setCustomers] = useState<StoredCustomer[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const addCustomer = (customer: CustomerFormValues) => {
    const newCustomer: StoredCustomer = {
      ...customer,
      id: crypto.randomUUID(),
      agencyId: 'local-user', // Placeholder
      createdAt: new Date(),
    };
    setCustomers(prev => [...prev, newCustomer]);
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
