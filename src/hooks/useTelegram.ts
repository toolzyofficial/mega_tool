import { useEffect, useState } from 'react';
import { TelegramUserProfile } from '../types';
import { getTelegramUser, initTelegramMiniApp } from '../services/telegram';

export function useTelegram() {
  const [user] = useState<TelegramUserProfile>(() => getTelegramUser());

  useEffect(() => {
    initTelegramMiniApp();
  }, []);

  return {
    user,
    isInsideTelegram: user.source === 'telegram-webapp',
  };
}
