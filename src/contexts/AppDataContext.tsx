import React, { createContext, useCallback, useContext, useEffect } from 'react';
import {
  AdminSession,
  Advertisement,
  AnnouncementItem,
  AppSettings,
  DemoDownloadRecord,
  DemoUserRecord,
  RecentActivityItem,
  ToolCategory,
  ToolItem,
} from '../types';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  DEFAULT_TOOLS,
  DEMO_ADVERTISEMENTS,
  DEMO_ANNOUNCEMENTS,
  DEMO_DOWNLOADS,
  DEMO_USERS,
} from '../services/api';
import { useLocalStorage } from '../hooks/useLocalStorage';

interface AppDataContextValue {
  categories: ToolCategory[];
  setCategories: React.Dispatch<React.SetStateAction<ToolCategory[]>>;
  tools: ToolItem[];
  setTools: React.Dispatch<React.SetStateAction<ToolItem[]>>;
  favorites: string[];
  toggleFavorite: (toolId: string) => void;
  recentActivity: RecentActivityItem[];
  recordToolVisit: (toolId: string, actionSummary?: string) => void;
  clearHistory: () => void;
  advertisements: Advertisement[];
  setAdvertisements: React.Dispatch<React.SetStateAction<Advertisement[]>>;
  trackAdImpression: (adId: string) => void;
  trackAdClick: (adId: string) => void;
  users: DemoUserRecord[];
  setUsers: React.Dispatch<React.SetStateAction<DemoUserRecord[]>>;
  downloads: DemoDownloadRecord[];
  recordDownload: (toolName: string, fileName: string, fileSizeBytes: number, format: string) => void;
  announcements: AnnouncementItem[];
  setAnnouncements: React.Dispatch<React.SetStateAction<AnnouncementItem[]>>;
  settings: AppSettings;
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
  adminSession: AdminSession;
  setAdminSession: (session: AdminSession) => void;
  logoutAdmin: () => void;
}

const AppDataContext = createContext<AppDataContextValue | undefined>(undefined);

const DEFAULT_ADMIN_SESSION: AdminSession = {
  isAuthenticated: false,
  username: '',
  authMethod: 'demo-credentials',
  rememberSession: false,
  note: 'Frontend demo state only. Real admin authentication must be verified by backend.',
};

export const AppDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [categories, setCategories] = useLocalStorage<ToolCategory[]>(
    'mt_categories_v1',
    DEFAULT_CATEGORIES
  );
  const [tools, setTools] = useLocalStorage<ToolItem[]>('mt_tools_v1', DEFAULT_TOOLS);
  const [favorites, setFavorites] = useLocalStorage<string[]>('mt_favorites_v1', [
    'resume-builder',
    'pdf-merge',
    'calc-bmi',
  ]);
  const [recentActivity, setRecentActivity] = useLocalStorage<RecentActivityItem[]>(
    'mt_recent_v1',
    [
      {
        id: 'act-init-1',
        toolId: 'resume-builder',
        toolName: 'Resume Maker',
        categoryId: 'resume-maker',
        route: '/resume',
        timestamp: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
        actionSummary: 'Opened workspace',
      },
      {
        id: 'act-init-2',
        toolId: 'calc-bmi',
        toolName: 'BMI Calculator',
        categoryId: 'scientific-calculators',
        route: '/calculators/bmi',
        timestamp: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
        actionSummary: 'Calculated BMI',
      },
    ]
  );
  const [advertisements, setAdvertisements] = useLocalStorage<Advertisement[]>(
    'mt_ads_v1',
    DEMO_ADVERTISEMENTS
  );
  const [users, setUsers] = useLocalStorage<DemoUserRecord[]>('mt_demo_users_v1', DEMO_USERS);
  const [downloads, setDownloads] = useLocalStorage<DemoDownloadRecord[]>(
    'mt_demo_downloads_v1',
    DEMO_DOWNLOADS
  );
  const [announcements, setAnnouncements] = useLocalStorage<AnnouncementItem[]>(
    'mt_announcements_v1',
    DEMO_ANNOUNCEMENTS
  );
  const [settings, setSettings] = useLocalStorage<AppSettings>('mt_settings_v1', DEFAULT_SETTINGS);
  const [adminSession, setAdminSessionState] = useLocalStorage<AdminSession>(
    'mt_admin_session_v1',
    DEFAULT_ADMIN_SESSION
  );

  // Merge newly added default categories/tools into existing localStorage state without overwriting user edits
  useEffect(() => {
    setCategories((prev) => {
      const existingIds = new Set(prev.map((c) => c.id));
      const missing = DEFAULT_CATEGORIES.filter((c) => !existingIds.has(c.id));
      const updated = prev.map((c) =>
        c.id === 'video-tools' && c.route === '/video'
          ? {
              ...c,
              name: 'Media Downloader',
              description: 'Download permitted videos, reels, audio & images from links',
              iconName: 'Download',
              route: '/downloader',
            }
          : c
      );
      if (missing.length === 0 && updated.every((c, i) => c === prev[i])) return prev;
      return [...updated, ...missing];
    });

    setTools((prev) => {
      const existingIds = new Set(prev.map((t) => t.id));
      const missing = DEFAULT_TOOLS.filter((t) => !existingIds.has(t.id));
      if (missing.length === 0) return prev;
      const migrated = prev.map((t) =>
        t.id === 'video-inspector' || t.id === 'audio-studio' ? { ...t, enabled: false } : t
      );
      return [...migrated, ...missing];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleFavorite = useCallback(
    (toolId: string) => {
      setFavorites((prev) =>
        prev.includes(toolId) ? prev.filter((id) => id !== toolId) : [toolId, ...prev]
      );
    },
    [setFavorites]
  );

  const recordToolVisit = useCallback(
    (toolId: string, actionSummary?: string) => {
      const tool = tools.find((t) => t.id === toolId);
      if (!tool) return;
      setRecentActivity((prev) => {
        const filtered = prev.filter((item) => item.toolId !== toolId);
        const entry: RecentActivityItem = {
          id: `act-${Date.now()}`,
          toolId: tool.id,
          toolName: tool.name,
          categoryId: tool.categoryId,
          route: tool.route,
          timestamp: new Date().toISOString(),
          actionSummary,
        };
        return [entry, ...filtered].slice(0, 15);
      });
      setTools((prev) =>
        prev.map((t) => (t.id === toolId ? { ...t, usageCount: t.usageCount + 1 } : t))
      );
    },
    [setRecentActivity, setTools, tools]
  );

  const clearHistory = useCallback(() => {
    setRecentActivity([]);
  }, [setRecentActivity]);

  const trackAdImpression = useCallback(
    (adId: string) => {
      setAdvertisements((prev) =>
        prev.map((ad) => (ad.id === adId ? { ...ad, impressions: ad.impressions + 1 } : ad))
      );
    },
    [setAdvertisements]
  );

  const trackAdClick = useCallback(
    (adId: string) => {
      setAdvertisements((prev) =>
        prev.map((ad) => (ad.id === adId ? { ...ad, clicks: ad.clicks + 1 } : ad))
      );
    },
    [setAdvertisements]
  );

  const recordDownload = useCallback(
    (toolName: string, fileName: string, fileSizeBytes: number, format: string) => {
      const rec: DemoDownloadRecord = {
        id: `dl-${Date.now()}`,
        userId: 'usr-1',
        userName: 'Current Preview User',
        toolName,
        fileName,
        fileSizeBytes,
        format,
        timestamp: new Date().toISOString(),
      };
      setDownloads((prev) => [rec, ...prev].slice(0, 50));
    },
    [setDownloads]
  );

  const setAdminSession = useCallback(
    (session: AdminSession) => {
      setAdminSessionState(session);
    },
    [setAdminSessionState]
  );

  const logoutAdmin = useCallback(() => {
    setAdminSessionState(DEFAULT_ADMIN_SESSION);
  }, [setAdminSessionState]);

  return (
    <AppDataContext.Provider
      value={{
        categories,
        setCategories,
        tools,
        setTools,
        favorites,
        toggleFavorite,
        recentActivity,
        recordToolVisit,
        clearHistory,
        advertisements,
        setAdvertisements,
        trackAdImpression,
        trackAdClick,
        users,
        setUsers,
        downloads,
        recordDownload,
        announcements,
        setAnnouncements,
        settings,
        setSettings,
        adminSession,
        setAdminSession,
        logoutAdmin,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
};

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used within AppDataProvider');
  return ctx;
}
