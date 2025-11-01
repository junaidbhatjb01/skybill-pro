
'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect, useCallback, useMemo } from 'react';
import { 
  type CustomerFormValues,
  type SeriesTicketFormValues,
  type InventoryItemFormValues,
  type InvoiceFormValues,
  type BookingFormValues,
  type ExpenseFormValues,
  type PassengerDetailsFormValues,
  type AgencySettingsFormValues,
  type StaffFormValues
} from '@/lib/schemas';
import { useDebouncedCallback } from 'use-debounce';

// --- TYPE DEFINITIONS ---
export type StoredCustomer = CustomerFormValues & { id: string; agencyId: string; creatorId: string; createdAt: string; };
export type StoredSeriesTicket = SeriesTicketFormValues & { id: string; createdAt: string; updatedAt: string; agencyId: string; creatorId: string; initialSeats?: number; purchaseDate: string; };
export type StoredInventoryItem = InventoryItemFormValues & { id: string; agencyId: string; createdAt: string; };
export type StoredInvoice = InvoiceFormValues & { id: string; agencyId: string; creatorId: string; createdAt: string; invoiceDate: string; dueDate?: string; };
export type StoredBooking = BookingFormValues & { id: string; bookingDate: string; };
export type StoredExpense = ExpenseFormValues & { id: string; creatorId: string; agencyId: string; createdAt: string; expenseDate: string; };
export type StoredUser = { id: string; name: string; email: string; password?: string; role: 'admin' | 'staff'; salary?: number; agencyId: string; createdAt: string; };
export type PopulatedBooking = { id: string; bookingDate: Date; ticket: StoredSeriesTicket; passengers: PassengerDetailsFormValues[]; searchData: StoredBooking['searchData']; };

export type ThemeName = 'forest' | 'ocean' | 'sunset' | 'midnight';
export type TemplateName = 'modern' | 'classic' | 'creative';

// Main Data structure for local storage
interface AppData {
  customers: StoredCustomer[];
  tickets: StoredSeriesTicket[];
  inventory: StoredInventoryItem[];
  invoices: StoredInvoice[];
  bookings: StoredBooking[];
  expenses: StoredExpense[];
  users: StoredUser[];
  settings: AgencySettingsFormValues;
}

const defaultSettings: AgencySettingsFormValues = {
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
};

const defaultAdminUser: StoredUser = {
    id: 'admin-user',
    name: 'Agency Admin',
    email: 'admin@example.com',
    password: 'password',
    role: 'admin',
    agencyId: 'local-user',
    createdAt: new Date().toISOString(),
};

// --- CONTEXT TYPE ---
interface DataContextType {
  // State
  customers: StoredCustomer[];
  tickets: StoredSeriesTicket[];
  inventory: StoredInventoryItem[];
  invoices: StoredInvoice[];
  bookings: StoredBooking[];
  expenses: StoredExpense[];
  users: StoredUser[];
  currentUser: StoredUser | null;
  settings: AgencySettingsFormValues;
  isLoading: boolean;

  // Actions
  addCustomer: (customer: CustomerFormValues) => void;
  deleteCustomer: (customerId: string) => void;
  
  addTicket: (ticket: SeriesTicketFormValues) => void;
  deleteTicket: (ticketId: string) => void;
  bookSeats: (ticketId: string, seatCount: number) => boolean;

  addInventoryItem: (item: InventoryItemFormValues) => void;
  deleteInventoryItem: (itemId: string) => void;
  updateInventoryItemQuantity: (itemId: string, newQuantity: number) => void;

  addInvoice: (invoice: InvoiceFormValues) => Promise<void>;
  deleteInvoice: (invoiceId: string) => void;

  addBooking: (booking: BookingFormValues) => Promise<string>;
  getBookingById: (id: string) => PopulatedBooking | undefined;

  addExpense: (expense: ExpenseFormValues) => void;
  deleteExpense: (expenseId: string) => void;

  addUser: (user: StaffFormValues) => void;
  updateUser: (userId: string, updatedData: Partial<StoredUser>) => void;
  deleteUser: (userId: string) => void;
  login: (email: string, password: string) => StoredUser | null;
  logout: () => void;

  setSettings: React.Dispatch<React.SetStateAction<AgencySettingsFormValues>>;

  // Backup & Restore
  backupAllData: () => AppData;
  restoreAllData: (data: AppData) => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

// --- PROVIDER COMPONENT ---
export const DataProvider = ({ children }: { children: ReactNode }) => {
  const [data, setData] = useState<AppData>({
    customers: [],
    tickets: [],
    inventory: [],
    invoices: [],
    bookings: [],
    expenses: [],
    users: [defaultAdminUser],
    settings: defaultSettings,
  });
  const [currentUser, setCurrentUser] = useState<StoredUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load data from localStorage on initial mount
  useEffect(() => {
    try {
      const storedData = window.localStorage.getItem('skybill_app_data');
      if (storedData) {
        const parsed = JSON.parse(storedData);
        // Ensure all keys exist to prevent errors from old data structures
        const sanitizedData: AppData = {
          customers: [], tickets: [], inventory: [], invoices: [], bookings: [], expenses: [], users: [defaultAdminUser], settings: defaultSettings,
          ...parsed
        };
        // Ensure there's at least one admin user if users array is empty
        if (!sanitizedData.users || sanitizedData.users.length === 0) {
          sanitizedData.users = [defaultAdminUser];
        }
        setData(sanitizedData);
      }
    } catch (error) {
      console.error("Failed to load data from localStorage", error);
    } 

    try {
        const storedCurrentUser = window.sessionStorage.getItem('skybill_current_user');
        if (storedCurrentUser) {
            setCurrentUser(JSON.parse(storedCurrentUser));
        }
    } catch (error) {
        console.error("Failed to load current user from sessionStorage", error);
    }

    setIsLoading(false);
  }, []);
  
  // Debounce saving to localStorage to improve performance
  const debouncedSave = useDebouncedCallback((dataToSave: AppData) => {
    try {
      window.localStorage.setItem('skybill_app_data', JSON.stringify(dataToSave));
    } catch (error) {
      console.error("Failed to save data to localStorage", error);
    }
  }, 500);

  useEffect(() => {
    if (!isLoading) {
      debouncedSave(data);
    }
  }, [data, isLoading, debouncedSave]);
  
  useEffect(() => {
    if (!isLoading) {
      try {
          if (currentUser) {
              window.sessionStorage.setItem('skybill_current_user', JSON.stringify(currentUser));
          } else {
              window.sessionStorage.removeItem('skybill_current_user');
          }
      } catch(error) {
          console.error("Failed to save current user to sessionStorage", error);
      }
    }
  }, [currentUser, isLoading]);

  // --- ACTIONS ---
  const setSettings = useCallback((newSettings: AgencySettingsFormValues | ((prev: AgencySettingsFormValues) => AgencySettingsFormValues)) => {
    setData(prev => ({ ...prev, settings: typeof newSettings === 'function' ? newSettings(prev.settings) : newSettings }));
  }, []);

  // Customers
  const addCustomer = useCallback((customer: CustomerFormValues) => {
    const newCustomer: StoredCustomer = { ...customer, id: crypto.randomUUID(), agencyId: currentUser?.agencyId || 'local-user', creatorId: currentUser?.id || 'local-user', createdAt: new Date().toISOString() };
    setData(prev => ({ ...prev, customers: [...prev.customers, newCustomer] }));
  }, [currentUser]);
  const deleteCustomer = useCallback((customerId: string) => {
    setData(prev => ({ ...prev, customers: prev.customers.filter(c => c.id !== customerId) }));
  }, []);

  // Tickets
  const addTicket = useCallback((ticket: SeriesTicketFormValues) => {
    const newTicket: StoredSeriesTicket = { ...ticket, id: crypto.randomUUID(), agencyId: currentUser?.agencyId || 'local-user', creatorId: currentUser?.id || 'local-user', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), purchaseDate: ticket.purchaseDate.toISOString(), initialSeats: ticket.seats };
    setData(prev => ({ ...prev, tickets: [...prev.tickets, newTicket] }));
  }, [currentUser]);
  const deleteTicket = useCallback((ticketId: string) => {
    setData(prev => ({ ...prev, tickets: prev.tickets.filter(t => t.id !== ticketId) }));
  }, []);
  const bookSeats = useCallback((ticketId: string, seatCount: number): boolean => {
    let success = false;
    setData(prev => {
        const ticket = prev.tickets.find(t => t.id === ticketId);
        if (!ticket || ticket.seats < seatCount) {
            success = false;
            return prev;
        }
        
        const updatedSeats = ticket.seats - seatCount;
        const newStatus = updatedSeats === 0 ? 'sold' : ticket.status;
        success = true;
        
        return {
            ...prev,
            tickets: prev.tickets.map(t => 
                t.id === ticketId 
                ? { ...t, seats: updatedSeats, status: newStatus, updatedAt: new Date().toISOString() } 
                : t
            )
        };
    });
    return success;
  }, []);

  // Inventory
  const addInventoryItem = useCallback((item: InventoryItemFormValues) => {
    const newItem: StoredInventoryItem = { ...item, id: crypto.randomUUID(), agencyId: currentUser?.agencyId || 'local-user', createdAt: new Date().toISOString() };
    setData(prev => ({ ...prev, inventory: [...prev.inventory, newItem] }));
  }, [currentUser]);
  const deleteInventoryItem = useCallback((itemId: string) => {
    setData(prev => ({ ...prev, inventory: prev.inventory.filter(i => i.id !== itemId) }));
  }, []);
  const updateInventoryItemQuantity = useCallback((itemId: string, newQuantity: number) => {
    setData(prev => ({
      ...prev,
      inventory: prev.inventory.map(item =>
        item.id === itemId ? { ...item, quantity: newQuantity } : item
      )
    }));
  }, []);
  
  // Invoices
  const addInvoice = useCallback(async (invoice: InvoiceFormValues): Promise<void> => {
    for (const item of invoice.items) {
      if (item.inventoryItemId) {
        const inventoryItem = data.inventory.find(i => i.id === item.inventoryItemId);
        if (!inventoryItem || inventoryItem.quantity < item.quantity) {
          throw new Error(`Not enough stock for ${item.description}`);
        }
      }
    }
    setData(prev => {
        const newInventory = [...prev.inventory];
        for (const item of invoice.items) {
            if (item.inventoryItemId) {
                const index = newInventory.findIndex(i => i.id === item.inventoryItemId);
                if (index !== -1) {
                    newInventory[index] = { ...newInventory[index], quantity: newInventory[index].quantity - item.quantity };
                }
            }
        }
        const newInvoice: StoredInvoice = { ...invoice, id: crypto.randomUUID(), agencyId: currentUser?.agencyId || 'local-user', creatorId: currentUser?.id || 'local-user', createdAt: new Date().toISOString(), invoiceDate: invoice.invoiceDate.toISOString(), dueDate: invoice.dueDate?.toISOString() };
        return { ...prev, invoices: [...prev.invoices, newInvoice].sort((a, b) => new Date(b.invoiceDate).getTime() - new Date(a.invoiceDate).getTime()), inventory: newInventory };
    });
  }, [data.inventory, currentUser]);
  const deleteInvoice = useCallback((invoiceId: string) => {
    setData(prev => ({ ...prev, invoices: prev.invoices.filter(inv => inv.id !== invoiceId) }));
  }, []);

  // Bookings
  const addBooking = useCallback(async (booking: BookingFormValues): Promise<string> => {
    const newBookingId = crypto.randomUUID();
    const newBooking: StoredBooking = { ...booking, id: newBookingId, bookingDate: new Date().toISOString() };
    setData(prev => ({ ...prev, bookings: [newBooking, ...prev.bookings] }));
    return newBookingId;
  }, []);
  const getBookingById = useCallback((id: string): PopulatedBooking | undefined => {
    const booking = data.bookings.find(b => b.id === id);
    if (!booking) return undefined;
    const ticket = data.tickets.find(t => t.id === booking.ticketId);
    if (!ticket) return undefined;
    return { id: booking.id, bookingDate: new Date(booking.bookingDate), ticket, passengers: booking.passengers, searchData: booking.searchData };
  }, [data.bookings, data.tickets]);

  // Expenses
  const addExpense = useCallback((expense: ExpenseFormValues) => {
    if (!currentUser) return;
    const newExpense: StoredExpense = { ...expense, id: crypto.randomUUID(), creatorId: currentUser.id, agencyId: currentUser.agencyId, createdAt: new Date().toISOString(), expenseDate: expense.expenseDate.toISOString() };
    setData(prev => ({ ...prev, expenses: [...prev.expenses, newExpense].sort((a, b) => new Date(b.expenseDate).getTime() - new Date(a.expenseDate).getTime()) }));
  }, [currentUser]);
  const deleteExpense = useCallback((expenseId: string) => {
    setData(prev => ({ ...prev, expenses: prev.expenses.filter(exp => exp.id !== expenseId) }));
  }, []);
  
  // Users
  const addUser = useCallback((user: StaffFormValues) => {
    const newUser: StoredUser = {
      ...user,
      id: crypto.randomUUID(),
      agencyId: 'local-user', // Simplified for local-only version
      createdAt: new Date().toISOString(),
    };
    setData(prev => ({...prev, users: [...prev.users, newUser]}));
  }, []);
  const updateUser = useCallback((userId: string, updatedData: Partial<StoredUser>) => {
    setData(prev => ({...prev, users: prev.users.map(user =>
        user.id === userId ? { ...user, ...updatedData } : user
      )}));
  }, []);
  const deleteUser = useCallback((userId: string) => {
    if (userId === currentUser?.id) {
        console.warn("User attempted to delete themselves.");
        return;
    }
    setData(prev => ({...prev, users: prev.users.filter(user => user.id !== userId)}));
  }, [currentUser?.id]);
  const login = useCallback((email: string, password: string): StoredUser | null => {
    const user = data.users.find(u => u.email === email && u.password === password);
    if (user) {
      setCurrentUser(user);
      return user;
    }
    return null;
  }, [data.users]);
  const logout = useCallback(() => {
    setCurrentUser(null);
  }, []);


  // Backup & Restore
  const backupAllData = useCallback(() => data, [data]);
  const restoreAllData = useCallback((restoredData: AppData) => {
    if (restoredData) {
      setData(restoredData);
    }
  }, []);

  // Theme application
  useEffect(() => {
    if (!isLoading) {
      const root = document.documentElement;
      root.classList.remove('theme-forest', 'theme-ocean', 'theme-sunset', 'theme-midnight');
      root.classList.add(`theme-${data.settings.theme}`);
    }
  }, [data.settings.theme, isLoading]);


  const contextValue = useMemo(() => ({
    ...data,
    currentUser,
    isLoading,
    addCustomer, deleteCustomer,
    addTicket, deleteTicket, bookSeats,
    addInventoryItem, deleteInventoryItem, updateInventoryItemQuantity,
    addInvoice, deleteInvoice,
    addBooking, getBookingById,
    addExpense, deleteExpense,
    addUser, updateUser, deleteUser, login, logout,
    setSettings,
    backupAllData: backupAllData,
    restoreAllData: restoreAllData,
  }), [data, currentUser, isLoading, addCustomer, deleteCustomer, addTicket, deleteTicket, bookSeats, addInventoryItem, deleteInventoryItem, updateInventoryItemQuantity, addInvoice, deleteInvoice, addBooking, getBookingById, addExpense, deleteExpense, addUser, updateUser, deleteUser, login, logout, setSettings, backupAllData, restoreAllData]);

  return (
    <DataContext.Provider value={contextValue}>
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
