
'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { CustomerFormValues } from '@/lib/schemas';

const CUSTOMERS_STORAGE_KEY = 'skybill_customers';

export type StoredCustomer = CustomerFormValues & {
  id: string;
  agencyId: string;
  creatorId: string; // ID of the user who created it
  createdAt: string; // Stored as ISO string
};

interface CustomerContextType {
  customers: StoredCustomer[];
  isLoading: boolean;
  addCustomer: (customer: CustomerFormValues) => void;
  deleteCustomer: (customerId: string) => void;
}

const CustomerContext = createContext<CustomerContextType | undefined>(undefined);

export const CustomerProvider = ({ children }: { children: ReactNode }) => {
  const [customers, setCustomers] = useState<StoredCustomer[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const storedCustomers = window.localStorage.getItem(CUSTOMERS_STORAGE_KEY);
      if (storedCustomers) {
        setCustomers(JSON.parse(storedCustomers));
      }
    } catch (error) {
      console.error("Failed to load customers from localStorage", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if(!isLoading) {
        try {
            window.localStorage.setItem(CUSTOMERS_STORAGE_KEY, JSON.stringify(customers));
        } catch (error) {
            console.error("Failed to save customers to localStorage", error);
        }
    }
  }, [customers, isLoading]);


  const addCustomer = (customer: CustomerFormValues) => {
    const newCustomer: StoredCustomer = {
      ...customer,
      id: crypto.randomUUID(),
      agencyId: 'local-user', // This should be replaced with the actual agencyId from the user's profile
      creatorId: 'local-user', // Set the creator's ID
      createdAt: new Date().toISOString(),
    };
    setCustomers(prev => [...prev, newCustomer]);
  };

  const deleteCustomer = (customerId: string) => {
    setCustomers(prev => prev.filter(c => c.id !== customerId));
  };

  return (
    <CustomerContext.Provider value={{ customers, isLoading, addCustomer, deleteCustomer }}>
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
