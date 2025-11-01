
'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { ExpenseFormValues } from '@/lib/schemas';
import { useUsers } from './UserContext';

const EXPENSES_STORAGE_KEY = 'skybill_expenses';

export type StoredExpense = ExpenseFormValues & {
  id: string;
  creatorId: string;
  agencyId: string;
  createdAt: string; // ISO string
  expenseDate: string; // ISO string
};

interface ExpenseContextType {
  expenses: StoredExpense[];
  isLoading: boolean;
  addExpense: (expense: ExpenseFormValues) => void;
  deleteExpense: (expenseId: string) => void;
}

const ExpenseContext = createContext<ExpenseContextType | undefined>(undefined);

export const ExpenseProvider = ({ children }: { children: ReactNode }) => {
  const [expenses, setExpenses] = useState<StoredExpense[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { currentUser } = useUsers();

  useEffect(() => {
    try {
      const storedExpenses = window.localStorage.getItem(EXPENSES_STORAGE_KEY);
      if (storedExpenses) {
        setExpenses(JSON.parse(storedExpenses));
      }
    } catch (error) {
      console.error("Failed to load expenses from localStorage", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isLoading) {
      try {
        window.localStorage.setItem(EXPENSES_STORAGE_KEY, JSON.stringify(expenses));
      } catch (error) {
        console.error("Failed to save expenses to localStorage", error);
      }
    }
  }, [expenses, isLoading]);

  const addExpense = (expense: ExpenseFormValues) => {
    if (!currentUser) {
      console.error("Cannot add expense: no user logged in.");
      return;
    }
    const newExpense: StoredExpense = {
      ...expense,
      id: crypto.randomUUID(),
      creatorId: currentUser.id,
      agencyId: currentUser.agencyId,
      createdAt: new Date().toISOString(),
      expenseDate: expense.expenseDate.toISOString(),
    };
    setExpenses(prev => [...prev, newExpense].sort((a, b) => new Date(b.expenseDate).getTime() - new Date(a.expenseDate).getTime()));
  };

  const deleteExpense = (expenseId: string) => {
    setExpenses(prev => prev.filter(exp => exp.id !== expenseId));
  };


  return (
    <ExpenseContext.Provider value={{ expenses, isLoading, addExpense, deleteExpense }}>
      {children}
    </ExpenseContext.Provider>
  );
};

export const useExpenses = () => {
  const context = useContext(ExpenseContext);
  if (context === undefined) {
    throw new Error('useExpenses must be used within an ExpenseProvider');
  }
  return context;
};
