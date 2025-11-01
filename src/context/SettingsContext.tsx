
'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect, useCallback } from 'react';
import { AgencySettingsFormValues } from '@/lib/schemas';
import { useDebouncedCallback } from 'use-debounce';

export type ThemeName = 'forest' | 'ocean' | 'sunset' | 'midnight';
export type TemplateName = 'modern' | 'classic' | 'creative';

interface SettingsContextType {
  settings: AgencySettingsFormValues;
  setSettings: React.Dispatch<React.SetStateAction<AgencySettingsFormValues>>;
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

  const debouncedSave = useDebouncedCallback((settingsToSave) => {
     try {
        window.localStorage.setItem('agencySettings', JSON.stringify(settingsToSave));
    } catch (error) {
        console.error(error);
    }
  }, 500);

  useEffect(() => {
    if (isInitialized) {
        debouncedSave(settings);
    }
  }, [settings, isInitialized, debouncedSave]);

  const value = React.useMemo(() => ({ settings, setSettings }), [settings]);

  return (
    <SettingsContext.Provider value={value}>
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
