'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import { CustomerFormValues } from '@/lib/schemas';

interface CustomerContextType {
  customers: CustomerFormValues[];
  addCustomer: (customer: CustomerFormValues) => void;
}

const CustomerContext = createContext<CustomerContextType | undefined>(undefined);

export const CustomerProvider = ({ children }: { children: ReactNode }) => {
  const [customers, setCustomers] = useState<CustomerFormValues[]>([]);

  const addCustomer = (customer: CustomerFormValues) => {
    setCustomers(prevCustomers => [...prevCustomers, customer]);
  };

  return (
    <CustomerContext.Provider value={{ customers, addCustomer }}>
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
