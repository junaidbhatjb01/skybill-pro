
'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect, useCallback, useMemo } from 'react';
import type { StaffFormValues } from '@/lib/schemas';
import { useDebouncedCallback } from 'use-debounce';

const USERS_STORAGE_KEY = 'skybill_users';

export type StoredUser = {
  id: string;
  name: string;
  email: string;
  password?: string; // It's not secure to store passwords in local storage in a real app
  role: 'admin' | 'staff';
  salary?: number;
  agencyId: string;
  createdAt: string;
};

interface UserContextType {
  users: StoredUser[];
  currentUser: StoredUser | null;
  isLoading: boolean;
  addUser: (user: StaffFormValues) => void;
  updateUser: (userId: string, updatedData: Partial<StoredUser>) => void;
  deleteUser: (userId: string) => void;
  login: (email: string, password: string) => StoredUser | null;
  logout: () => void;
  setCurrentUser: (user: StoredUser | null) => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

const defaultAdminUser: StoredUser = {
    id: 'admin-user',
    name: 'Agency Admin',
    email: 'admin@example.com',
    password: 'password',
    role: 'admin',
    agencyId: 'local-user',
    createdAt: new Date().toISOString(),
};

export const UserProvider = ({ children }: { children: ReactNode }) => {
  const [users, setUsers] = useState<StoredUser[]>([]);
  const [currentUser, setCurrentUser] = useState<StoredUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load data from storage on mount
  useEffect(() => {
    let initialUsers = [defaultAdminUser];
    try {
      const storedUsers = window.localStorage.getItem(USERS_STORAGE_KEY);
      if (storedUsers) {
        const parsedUsers = JSON.parse(storedUsers);
        if (Array.isArray(parsedUsers) && parsedUsers.length > 0) {
          initialUsers = parsedUsers;
        }
      }
    } catch (error) {
      console.error("Failed to load users from localStorage", error);
    }
    setUsers(initialUsers);

    try {
        const storedCurrentUser = window.sessionStorage.getItem('currentUser');
        if (storedCurrentUser) {
            setCurrentUser(JSON.parse(storedCurrentUser));
        }
    } catch (error) {
        console.error("Failed to load current user from sessionStorage", error);
    } finally {
        setIsLoading(false);
    }
  }, []);

  const debouncedSaveUsers = useDebouncedCallback((usersToSave: StoredUser[]) => {
    try {
      window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(usersToSave));
    } catch (error) {
      console.error("Failed to save users to localStorage", error);
    }
  }, 500);

  useEffect(() => {
    if (!isLoading) {
      debouncedSaveUsers(users);
    }
  }, [users, isLoading, debouncedSaveUsers]);

  useEffect(() => {
    try {
        if (currentUser) {
            window.sessionStorage.setItem('currentUser', JSON.stringify(currentUser));
        } else {
            window.sessionStorage.removeItem('currentUser');
        }
    } catch(error) {
        console.error("Failed to save current user to sessionStorage", error);
    }
  }, [currentUser]);

  const addUser = useCallback((user: StaffFormValues) => {
    const newUser: StoredUser = {
      ...user,
      id: crypto.randomUUID(),
      agencyId: 'local-user',
      createdAt: new Date().toISOString(),
    };
    setUsers(prev => [...prev, newUser]);
  }, []);

  const updateUser = useCallback((userId: string, updatedData: Partial<StoredUser>) => {
    setUsers(prevUsers =>
      prevUsers.map(user =>
        user.id === userId ? { ...user, ...updatedData } : user
      )
    );
  }, []);

  const deleteUser = useCallback((userId: string) => {
    if (userId === currentUser?.id) {
        console.warn("User attempted to delete themselves.");
        return;
    }
    setUsers(prevUsers => prevUsers.filter(user => user.id !== userId));
  }, [currentUser?.id]);


  const login = useCallback((email: string, password: string): StoredUser | null => {
    const user = users.find(u => u.email === email && u.password === password);
    if (user) {
      setCurrentUser(user);
      return user;
    }
    return null;
  }, [users]);
  
  const logout = useCallback(() => {
    setCurrentUser(null);
  }, []);
  
  const value = useMemo(() => ({
    users,
    currentUser,
    isLoading,
    addUser,
    updateUser,
    deleteUser,
    login,
    logout,
    setCurrentUser,
  }), [users, currentUser, isLoading, addUser, updateUser, deleteUser, login, logout]);

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
};

export const useUsers = () => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUsers must be used within a UserProvider');
  }
  return context;
};
