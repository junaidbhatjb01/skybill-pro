'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import { InvoiceFormValues } from '@/lib/schemas';

interface InvoiceContextType {
  invoices: (InvoiceFormValues & { id: number })[];
  addInvoice: (invoice: InvoiceFormValues) => void;
}

const InvoiceContext = createContext<InvoiceContextType | undefined>(undefined);

export const InvoiceProvider = ({ children }: { children: ReactNode }) => {
  const [invoices, setInvoices] = useState<(InvoiceFormValues & { id: number })[]>([]);
  const [nextId, setNextId] = useState(0);

  const addInvoice = (invoice: InvoiceFormValues) => {
    setInvoices(prevInvoices => [...prevInvoices, { ...invoice, id: nextId }]);
    setNextId(prevId => prevId + 1);
  };

  return (
    <InvoiceContext.Provider value={{ invoices, addInvoice }}>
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
