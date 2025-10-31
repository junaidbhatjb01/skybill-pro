
'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import type { InvoiceFormValues } from '@/lib/schemas';
import { useInventory } from '@/context/InventoryContext';

export type StoredInvoice = InvoiceFormValues & { 
  id: string;
  agencyId: string;
  createdAt: { seconds: number };
};

interface InvoiceContextType {
  invoices: StoredInvoice[];
  isLoading: boolean;
  addInvoice: (invoice: InvoiceFormValues) => Promise<void>;
}

const InvoiceContext = createContext<InvoiceContextType | undefined>(undefined);

export const InvoiceProvider = ({ children }: { children: ReactNode }) => {
  const [invoices, setInvoices] = useState<StoredInvoice[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { inventory, updateInventoryItemQuantity } = useInventory();

  const addInvoice = async (invoice: InvoiceFormValues) => {
    if (!inventory) {
      throw new Error('Inventory is not available.');
    }
    
    // Decrease stock for inventory items
    for (const item of invoice.items) {
      if (item.inventoryItemId) {
        const inventoryItem = inventory.find(i => i.id === item.inventoryItemId);
        if (inventoryItem && inventoryItem.quantity >= item.quantity) {
          const newQuantity = inventoryItem.quantity - item.quantity;
          updateInventoryItemQuantity(item.inventoryItemId, newQuantity);
        } else {
          throw new Error(`Not enough stock for ${item.description}`);
        }
      }
    }
    
    const newInvoice: StoredInvoice = {
      ...invoice,
      id: crypto.randomUUID(),
      agencyId: 'local-user',
      createdAt: { seconds: Math.floor(Date.now() / 1000) },
    };

    setInvoices(prev => [...prev, newInvoice].sort((a, b) => new Date(b.invoiceDate).getTime() - new Date(a.invoiceDate).getTime()));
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
