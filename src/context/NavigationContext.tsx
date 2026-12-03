import React, { createContext, useContext, useState } from 'react';

export interface PrimaryAction {
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
}

interface NavigationContextType {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  primaryAction: PrimaryAction | null;
  setPrimaryAction: (action: PrimaryAction | null) => void;
  isSidebarCollapsed: boolean;
  setIsSidebarCollapsed: (collapsed: boolean | ((prev: boolean) => boolean)) => void;
  toggleSidebar: () => void;
}

const SIDEBAR_STORAGE_KEY = 'hostel_sidebar_collapsed';

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

export const NavigationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<string>('home');
  const [primaryAction, setPrimaryAction] = useState<PrimaryAction | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsedState] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const setIsSidebarCollapsed = (value: boolean | ((prev: boolean) => boolean)) => {
    setIsSidebarCollapsedState((prev) => {
      const nextVal = typeof value === 'function' ? value(prev) : value;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(nextVal));
      } catch (e) {
        // ignore
      }
      return nextVal;
    });
  };

  const toggleSidebar = () => {
    setIsSidebarCollapsed((prev) => !prev);
  };

  return (
    <NavigationContext.Provider
      value={{
        activeTab,
        setActiveTab,
        primaryAction,
        setPrimaryAction,
        isSidebarCollapsed,
        setIsSidebarCollapsed,
        toggleSidebar,
      }}
    >
      {children}
    </NavigationContext.Provider>
  );
};

export const useNavigation = () => {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error('useNavigation must be used within a NavigationProvider');
  }
  return context;
};
