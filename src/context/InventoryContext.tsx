
'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { InventoryItemFormValues } from '@/lib/schemas';

const GOODS_STORAGE_KEY = 'skybill_goods';

export type StoredInventoryItem = InventoryItemFormValues & {
  id: string;
  agencyId: string;
  createdAt: string; // Stored as ISO string
};

interface InventoryContextType {
  inventory: StoredInventoryItem[];
  isLoading: boolean;
  addInventoryItem: (item: InventoryItemFormValues) => void;
  deleteInventoryItem: (itemId: string) => void;
  updateInventoryItemQuantity: (itemId: string, newQuantity: number) => void;
}

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

export const InventoryProvider = ({ children }: { children: ReactNode }) => {
  const [inventory, setInventory] = useState<StoredInventoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const storedInventory = window.localStorage.getItem(GOODS_STORAGE_KEY);
      if (storedInventory) {
        setInventory(JSON.parse(storedInventory));
      }
    } catch (error) {
      console.error("Failed to load goods from localStorage", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if(!isLoading) {
        try {
            window.localStorage.setItem(GOODS_STORAGE_KEY, JSON.stringify(inventory));
        } catch (error) {
            console.error("Failed to save goods to localStorage", error);
        }
    }
  }, [inventory, isLoading]);

  const addInventoryItem = (item: InventoryItemFormValues) => {
    const newItem: StoredInventoryItem = {
      ...item,
      id: crypto.randomUUID(),
      agencyId: 'local-user',
      createdAt: new Date().toISOString(),
    };
    setInventory(prev => [...prev, newItem]);
  };

  const deleteInventoryItem = (itemId: string) => {
    setInventory(prev => prev.filter(i => i.id !== itemId));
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
    <InventoryContext.Provider value={{ inventory, isLoading, addInventoryItem, deleteInventoryItem, updateInventoryItemQuantity }}>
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
