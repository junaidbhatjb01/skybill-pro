
'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  type AgencySettingsFormValues, 
  type StoredSeriesTicket, 
  type StoredInvoice, 
  type StoredCustomer, 
  type StaffFormValues, 
  type StoredUser,
  type StoredBooking,
  type StoredExpense,
  type StoredInventoryItem
} from '@/lib/schemas';

// Define a union type for all kinds of data we might store
type StorableData = AgencySettingsFormValues | StoredSeriesTicket | StoredInvoice | StoredCustomer | StoredUser | StoredBooking | StoredExpense | StoredInventoryItem;

// Custom hook for managing state with localStorage
function useStickyState<T extends StorableData>(defaultValue: T, key: string): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === 'undefined') {
      return defaultValue;
    }
    const stickyValue = window.localStorage.getItem(key);
    return stickyValue !== null ? JSON.parse(stickyValue) : defaultValue;
  });

  useEffect(() => {
    window.localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue];
}

interface DataContextType {
  settings: AgencySettingsFormValues;
  setSettings: (settings: AgencySettingsFormValues) => void;
  tickets: StoredSeriesTicket[];
  addTicket: (ticket: Omit<StoredSeriesTicket, 'id' | 'createdAt'>) => void;
  updateTicket: (id: string, updates: Partial<StoredSeriesTicket>) => void;
  deleteTicket: (id: string) => void;
  invoices: StoredInvoice[];
  addInvoice: (invoice: Omit<StoredInvoice, 'id'>) => void;
  updateInvoice: (id: string, updates: Partial<StoredInvoice>) => void;
  deleteInvoice: (id: string) => void;
  customers: StoredCustomer[];
  addCustomer: (customer: Omit<StoredCustomer, 'id'>) => void;
  updateCustomer: (id: string, updates: Partial<StoredCustomer>) => void;
  deleteCustomer: (id: string) => void;
  users: StoredUser[];
  addUser: (user: StaffFormValues) => StoredUser;
  updateUser: (id: string, updates: Partial<StoredUser>) => void;
  deleteUser: (id: string) => void;
  currentUser: StoredUser | null;
  setCurrentUser: (user: StoredUser | null) => void;
  login: (email: string, pass: string) => StoredUser | null;
  logout: () => void;
  isLoading: boolean;
  backupAllData: () => Record<string, any>;
  restoreAllData: (data: Record<string, any>) => void;
  bookings: StoredBooking[];
  addBooking: (booking: Omit<StoredBooking, 'id'>) => void;
  expenses: StoredExpense[];
  addExpense: (expense: Omit<StoredExpense, 'id'>) => void;
  deleteExpense: (id: string) => void;
  goods: StoredInventoryItem[];
  addGood: (item: Omit<StoredInventoryItem, 'id'>) => void;
  updateGood: (id: string, updates: Partial<StoredInventoryItem>) => void;
  deleteGood: (id: string) => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useStickyState<AgencySettingsFormValues>({
    companyName: 'SkyBill Pro',
    companyEmail: '',
    companyPhone: '',
    companyAddress: '',
    logo: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    qrCodeImage: '',
    theme: 'forest',
    template: 'modern',
  }, 'skybill-settings');
  
  const [tickets, setTickets] = useStickyState<StoredSeriesTicket[]>([], 'skybill-tickets');
  const [invoices, setInvoices] = useStickyState<StoredInvoice[]>([], 'skybill-invoices');
  const [customers, setCustomers] = useStickyState<StoredCustomer[]>([], 'skybill-customers');
  const [users, setUsers] = useStickyState<StoredUser[]>([], 'skybill-users');
  const [currentUser, setCurrentUser] = useStickyState<StoredUser | null>(null, 'skybill-currentUser');
  const [isLoading, setIsLoading] = useState(true);
  const [bookings, setBookings] = useStickyState<StoredBooking[]>([], 'skybill-bookings');
  const [expenses, setExpenses] = useStickyState<StoredExpense[]>([], 'skybill-expenses');
  const [goods, setGoods] = useStickyState<StoredInventoryItem[]>([], 'skybill-goods');

  useEffect(() => {
    // On initial load, create a default admin if no users exist
    if (users.length === 0) {
      const defaultAdmin: StoredUser = {
        id: 'admin-' + Date.now(),
        name: 'Admin',
        email: 'admin@example.com',
        password: 'password', // In a real app, hash passwords!
        role: 'admin'
      };
      setUsers([defaultAdmin]);
    }
    setIsLoading(false);
  }, []); // Run only once on mount

  const generateId = () => Date.now().toString();
  
  // Ticket actions
  const addTicket = (ticket: Omit<StoredSeriesTicket, 'id' | 'createdAt'>) => {
    const newTicket = { ...ticket, id: generateId(), createdAt: new Date() };
    setTickets(prev => [...prev, newTicket]);
  };
  const updateTicket = (id: string, updates: Partial<StoredSeriesTicket>) => {
    setTickets(prev => prev.map(t => (t.id === id ? { ...t, ...updates } : t)));
  };
  const deleteTicket = (id: string) => {
    setTickets(prev => prev.filter(t => t.id !== id));
  };
  
  // Invoice actions
  const addInvoice = (invoice: Omit<StoredInvoice, 'id'>) => {
    const newInvoice = { ...invoice, id: generateId() };
    setInvoices(prev => [...prev, newInvoice]);
  };
  const updateInvoice = (id: string, updates: Partial<StoredInvoice>) => {
    setInvoices(prev => prev.map(i => (i.id === id ? { ...i, ...updates } : i)));
  };
  const deleteInvoice = (id: string) => {
    setInvoices(prev => prev.filter(i => i.id !== id));
  };
  
  // Customer actions
  const addCustomer = (customer: Omit<StoredCustomer, 'id'>) => {
    const newCustomer = { ...customer, id: generateId() };
    setCustomers(prev => [...prev, newCustomer]);
  };
  const updateCustomer = (id: string, updates: Partial<StoredCustomer>) => {
    setCustomers(prev => prev.map(c => (c.id === id ? { ...c, ...updates } : c)));
  };
  const deleteCustomer = (id: string) => {
    setCustomers(prev => prev.filter(c => c.id !== id));
  };

  // User/Staff actions
  const addUser = (user: StaffFormValues) => {
    const newUser = { ...user, id: 'user-' + generateId() };
    setUsers(prev => [...prev, newUser]);
    return newUser;
  };
  const updateUser = (id: string, updates: Partial<StoredUser>) => {
    setUsers(prev => prev.map(u => (u.id === id ? { ...u, ...updates } : u)));
  };
  const deleteUser = (id: string) => {
    setUsers(prev => prev.filter(u => u.id !== id));
  };

  // Auth actions
  const login = (email: string, pass: string): StoredUser | null => {
    const user = users.find(u => u.email === email && u.password === pass);
    if (user) {
      setCurrentUser(user);
      return user;
    }
    return null;
  };
  const logout = () => {
    setCurrentUser(null);
  };
  
  // Booking actions
  const addBooking = (booking: Omit<StoredBooking, 'id'>) => {
    const newBooking = { ...booking, id: generateId() };
    setBookings(prev => [...prev, newBooking]);
  };

  // Expense actions
  const addExpense = (expense: Omit<StoredExpense, 'id'>) => {
    const newExpense = { ...expense, id: generateId() };
    setExpenses(prev => [...prev, newExpense]);
  };
  const deleteExpense = (id: string) => {
    setExpenses(prev => prev.filter(e => e.id !== id));
  };
  
  // Goods actions
  const addGood = (item: Omit<StoredInventoryItem, 'id'>) => {
    const newItem = { ...item, id: generateId() };
    setGoods(prev => [...prev, newItem]);
  };
  const updateGood = (id: string, updates: Partial<StoredInventoryItem>) => {
    setGoods(prev => prev.map(item => (item.id === id ? { ...item, ...updates } : item)));
  };
  const deleteGood = (id: string) => {
    setGoods(prev => prev.filter(item => item.id !== id));
  };

  // Backup & Restore
  const backupAllData = () => {
    return {
      settings,
      tickets,
      invoices,
      customers,
      users,
      bookings,
      expenses,
      goods
    };
  };

  const restoreAllData = (data: Record<string, any>) => {
    setSettings(data.settings || {});
    setTickets(data.tickets || []);
    setInvoices(data.invoices || []);
    setCustomers(data.customers || []);
    setUsers(data.users || []);
    setBookings(data.bookings || []);
    setExpenses(data.expenses || []);
    setGoods(data.goods || []);
  };

  return (
    <DataContext.Provider value={{ 
      settings, setSettings, 
      tickets, addTicket, updateTicket, deleteTicket,
      invoices, addInvoice, updateInvoice, deleteInvoice,
      customers, addCustomer, updateCustomer, deleteCustomer,
      users, addUser, updateUser, deleteUser,
      currentUser, setCurrentUser,
      login, logout,
      isLoading,
      backupAllData, restoreAllData,
      bookings, addBooking,
      expenses, addExpense, deleteExpense,
      goods, addGood, updateGood, deleteGood
    }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};
