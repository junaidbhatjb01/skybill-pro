'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import type { InventoryItemFormValues } from '@/lib/schemas';

export type StoredInventoryItem = InventoryItemFormValues & {
  id: string;
  agencyId: string;
  createdAt: Date;
};

interface InventoryContextType {
  inventory: StoredInventoryItem[];
  isLoading: boolean;
  addInventoryItem: (item: InventoryItemFormValues) => void;
  updateInventoryItemQuantity: (itemId: string, newQuantity: number) => void;
}

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

export const InventoryProvider = ({ children }: { children: ReactNode }) => {
  const [inventory, setInventory] = useState<StoredInventoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const addInventoryItem = (item: InventoryItemFormValues) => {
    const newItem: StoredInventoryItem = {
      ...item,
      id: crypto.randomUUID(),
      agencyId: 'local-user',
      createdAt: new Date(),
    };
    setInventory(prev => [...prev, newItem]);
  };

  const updateInventoryItemQuantity = (itemId: string, newQuantity: number) => {
     setInventory(prev => 
      prev.map(item => 
        item.id === itemId 
          ? { ...item, quantity: newQuantity } 
          : item
      )
    );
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
