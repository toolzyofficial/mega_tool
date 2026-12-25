import React, { createContext, useContext, useEffect, useState } from 'react';
import { ThemeMode } from '../types';
import { getTelegramColorScheme, getTelegramWebApp } from '../services/telegram';

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  themeSource: 'user-saved' | 'telegram' | 'system';
  resetToTelegramOrSystem: () => void;
}

const THEME_STORAGE_KEY = 'mega_tools_theme_preference';

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function detectInitialTheme(): { mode: ThemeMode; source: 'user-saved' | 'telegram' | 'system' } {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return { mode: saved, source: 'user-saved' };
    }
  } catch {
    // ignore
  }

  const tgScheme = getTelegramColorScheme();
  if (tgScheme) {
    return { mode: tgScheme, source: 'telegram' };
  }

  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return { mode: 'dark', source: 'system' };
  }

  return { mode: 'dark', source: 'system' };
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initial] = useState(detectInitialTheme);
  const [theme, setThemeState] = useState<ThemeMode>(initial.mode);
  const [themeSource, setThemeSource] = useState<'user-saved' | 'telegram' | 'system'>(initial.source);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    const tg = getTelegramWebApp();
    if (!tg?.onEvent) return;

    const handleThemeChanged = () => {
      // Only auto-sync if user hasn't explicitly saved a manual override
      try {
        const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (saved === 'dark' || saved === 'light') return;
      } catch {
        // ignore
      }
      const next = getTelegramColorScheme();
      if (next) {
        setThemeState(next);
        setThemeSource('telegram');
      }
    };

    tg.onEvent('themeChanged', handleThemeChanged);
    return () => {
      tg.offEvent?.('themeChanged', handleThemeChanged);
    };
  }, []);

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    setThemeSource('user-saved');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // ignore
    }
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const resetToTelegramOrSystem = () => {
    try {
      window.localStorage.removeItem(THEME_STORAGE_KEY);
    } catch {
      // ignore
    }
    const tgScheme = getTelegramColorScheme();
    if (tgScheme) {
      setThemeState(tgScheme);
      setThemeSource('telegram');
      return;
    }
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    setThemeState(prefersDark ? 'dark' : 'light');
    setThemeSource('system');
  };

  return (
    <ThemeContext.Provider
      value={{ theme, setTheme, toggleTheme, themeSource, resetToTelegramOrSystem }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
