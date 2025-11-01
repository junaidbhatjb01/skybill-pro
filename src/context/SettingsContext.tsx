
'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { AgencySettingsFormValues } from '@/lib/schemas';

export type ThemeName = 'forest' | 'ocean' | 'sunset' | 'midnight';
export type TemplateName = 'modern' | 'classic' | 'creative';

interface SettingsContextType {
  settings: AgencySettingsFormValues;
  setSettings: React.Dispatch<React.SetStateAction<AgencySettingsFormValues>>;
  backupData: () => void;
  restoreData: (file: File) => Promise<void>;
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

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

const LOCAL_STORAGE_KEYS = [
  'agencySettings',
  'skybill_tickets',
  'skybill_customers',
  'skybill_goods',
  'skybill_invoices',
  'skybill_bookings',
  'skybill_users',
  'skybill_expenses',
];

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<AgencySettingsFormValues>(defaultSettings);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    try {
      const item = window.localStorage.getItem('agencySettings');
      setSettings(item ? { ...defaultSettings, ...JSON.parse(item) } : defaultSettings);
    } catch (error) {
      console.error(error);
      setSettings(defaultSettings);
    } finally {
      setIsInitialized(true);
    }
  }, []);

  useEffect(() => {
    if (isInitialized) {
        try {
            window.localStorage.setItem('agencySettings', JSON.stringify(settings));
        } catch (error) {
            console.error(error);
        }
    }
  }, [settings, isInitialized]);

  const backupData = () => {
    if (typeof window === 'undefined') return;

    const backup: { [key: string]: any } = {};
    LOCAL_STORAGE_KEYS.forEach(key => {
      const data = window.localStorage.getItem(key);
      if (data) {
        try {
            backup[key] = JSON.parse(data);
        } catch (e) {
            console.error(`Could not parse JSON for key: ${key}`, e);
            backup[key] = data;
        }
      }
    });

    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skybill-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const restoreData = (file: File): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (typeof window === 'undefined') return reject(new Error('Window not found.'));
      
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const backup = JSON.parse(event.target?.result as string);
          if (typeof backup !== 'object' || backup === null) {
            throw new Error('Invalid backup file format.');
          }

          // Clear existing data
          LOCAL_STORAGE_KEYS.forEach(key => {
            window.localStorage.removeItem(key);
          });
          
          // Import new data
          Object.keys(backup).forEach(key => {
            if (LOCAL_STORAGE_KEYS.includes(key)) {
              window.localStorage.setItem(key, JSON.stringify(backup[key]));
            }
          });
          
          resolve();

        } catch (error) {
          console.error('Failed to parse or restore backup file:', error);
          reject(error);
        }
      };
      reader.onerror = (error) => {
        console.error('Failed to read backup file:', error);
        reject(error);
      };
      reader.readAsText(file);
    });
  };

  return (
    <SettingsContext.Provider value={{ settings, setSettings, backupData, restoreData }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};


// Client-side component to apply the theme
function ThemeInjector() {
  const { settings } = useSettings();
  useEffect(() => {
    const root = document.documentElement;
    // Remove any existing theme classes
    root.classList.remove('theme-forest', 'theme-ocean', 'theme-sunset', 'theme-midnight');
    // Add the new theme class
    root.classList.add(`theme-${settings.theme}`);
  }, [settings.theme]);

  return null;
}

export function SettingsWrapper({ children }: { children: React.ReactNode }) {
  return (
    <SettingsProvider>
      <ThemeInjector />
      {children}
    </SettingsProvider>
  )
}
