
'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { InvoiceFormValues } from '@/lib/schemas';
import { useInventory } from '@/context/InventoryContext';

const INVOICES_STORAGE_KEY = 'skybill_invoices';

export type StoredInvoice = InvoiceFormValues & { 
  id: string;
  agencyId: string;
  creatorId: string; // ID of the user who created it
  createdAt: string; // Stored as ISO string
  invoiceDate: string; // Stored as ISO string
  dueDate?: string; // Stored as ISO string
};

interface InvoiceContextType {
  invoices: StoredInvoice[];
  isLoading: boolean;
  addInvoice: (invoice: InvoiceFormValues) => Promise<void>;
  deleteInvoice: (invoiceId: string) => void;
}

const InvoiceContext = createContext<InvoiceContextType | undefined>(undefined);

export const InvoiceProvider = ({ children }: { children: ReactNode }) => {
  const [invoices, setInvoices] = useState<StoredInvoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { inventory, updateInventoryItemQuantity } = useInventory();

  useEffect(() => {
    try {
      const storedInvoices = window.localStorage.getItem(INVOICES_STORAGE_KEY);
      if (storedInvoices) {
        setInvoices(JSON.parse(storedInvoices));
      }
    } catch (error) {
      console.error("Failed to load invoices from localStorage", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if(!isLoading) {
        try {
            window.localStorage.setItem(INVOICES_STORAGE_KEY, JSON.stringify(invoices));
        } catch (error) {
            console.error("Failed to save invoices to localStorage", error);
        }
    }
  }, [invoices, isLoading]);

  const addInvoice = async (invoice: InvoiceFormValues) => {
    if (!inventory) {
      throw new Error('Goods are not available.');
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
      agencyId: 'local-user', // This should be replaced with the actual agencyId
      creatorId: 'local-user', // Set the creator's ID
      createdAt: new Date().toISOString(),
      invoiceDate: invoice.invoiceDate.toISOString(),
      dueDate: invoice.dueDate?.toISOString(),
    };

    setInvoices(prev => [...prev, newInvoice].sort((a, b) => new Date(b.invoiceDate).getTime() - new Date(a.invoiceDate).getTime()));
  };
  
  const deleteInvoice = (invoiceId: string) => {
    setInvoices(prev => prev.filter(inv => inv.id !== invoiceId));
  };


  return (
    <InvoiceContext.Provider value={{ invoices, isLoading, addInvoice, deleteInvoice }}>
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
