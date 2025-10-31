'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import { InvoiceFormValues } from '@/lib/schemas';

interface InvoiceContextType {
  invoices: InvoiceFormValues[];
  addInvoice: (invoice: InvoiceFormValues) => void;
}

const InvoiceContext = createContext<InvoiceContextType | undefined>(undefined);

export const InvoiceProvider = ({ children }: { children: ReactNode }) => {
  const [invoices, setInvoices] = useState<InvoiceFormValues[]>([]);

  const addInvoice = (invoice: InvoiceFormValues) => {
    setInvoices(prevInvoices => [...prevInvoices, invoice]);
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
