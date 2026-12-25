import { TelegramUserProfile, ThemeMode } from '../types';

interface TelegramWebAppUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
  photo_url?: string;
}

interface TelegramWebAppInstance {
  initData?: string;
  initDataUnsafe?: {
    user?: TelegramWebAppUser;
    auth_date?: number;
  };
  colorScheme?: 'light' | 'dark';
  themeParams?: Record<string, string>;
  ready?: () => void;
  expand?: () => void;
  onEvent?: (eventType: string, callback: () => void) => void;
  offEvent?: (eventType: string, callback: () => void) => void;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebAppInstance;
    };
  }
}

export function getTelegramWebApp(): TelegramWebAppInstance | null {
  if (typeof window === 'undefined') return null;
  return window.Telegram?.WebApp ?? null;
}

export function initTelegramMiniApp(): void {
  const tg = getTelegramWebApp();
  if (!tg) return;
  try {
    tg.ready?.();
    tg.expand?.();
  } catch {
    // Ignore when running outside Telegram container
  }
}

export function getTelegramColorScheme(): ThemeMode | null {
  const tg = getTelegramWebApp();
  if (!tg?.colorScheme) return null;
  return tg.colorScheme === 'dark' ? 'dark' : 'light';
}

export function getTelegramUser(): TelegramUserProfile {
  const tg = getTelegramWebApp();
  const tgUser = tg?.initDataUnsafe?.user;

  if (tgUser && typeof tgUser.id === 'number') {
    const authDate = tg?.initDataUnsafe?.auth_date;
    return {
      id: tgUser.id,
      firstName: tgUser.first_name,
      lastName: tgUser.last_name,
      username: tgUser.username,
      photoUrl: tgUser.photo_url,
      languageCode: tgUser.language_code,
      isPremium: tgUser.is_premium,
      accountCreatedAt: authDate ? new Date(authDate * 1000).toISOString() : undefined,
      source: 'telegram-webapp',
    };
  }

  // Clearly labeled fallback profile when previewing outside Telegram
  return {
    id: 842910452,
    firstName: 'Alex',
    lastName: 'Morgan',
    username: 'alex_morgan_demo',
    languageCode: 'en',
    isPremium: true,
    accountCreatedAt: '2024-03-14T10:00:00.000Z',
    source: 'demo-preview',
  };
}
