
'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { AgencySettingsFormValues } from '@/lib/schemas';

interface SettingsContextType {
  settings: AgencySettingsFormValues;
  setSettings: (settings: AgencySettingsFormValues) => void;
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
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<AgencySettingsFormValues>(() => {
    if (typeof window === 'undefined') {
      return defaultSettings;
    }
    try {
      const item = window.localStorage.getItem('agencySettings');
      return item ? JSON.parse(item) : defaultSettings;
    } catch (error) {
      console.error(error);
      return defaultSettings;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('agencySettings', JSON.stringify(settings));
    } catch (error) {
      console.error(error);
    }
  }, [settings]);

  return (
    <SettingsContext.Provider value={{ settings, setSettings }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    // This can happen on pages that don't have the provider, like auth pages.
    // We return default settings so the app doesn't crash.
    return { settings: defaultSettings, setSettings: () => {} };
  }
  return context;
};
