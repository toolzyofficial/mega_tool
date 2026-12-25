export type ThemeMode = 'dark' | 'light';

export type ToolCategoryId =
  | 'resume-maker'
  | 'pdf-tools'
  | 'image-tools'
  | 'video-tools'
  | 'audio-tools'
  | 'scientific-calculators'
  | 'unit-converters'
  | 'other-utilities'
  | 'time-tools'
  | 'festival-calendar';

export interface ToolCategory {
  id: ToolCategoryId;
  name: string;
  description: string;
  iconName: string;
  accentGradient: string;
  route: string;
  order: number;
}

export interface ToolItem {
  id: string;
  name: string;
  description: string;
  categoryId: ToolCategoryId;
  iconName: string;
  route: string;
  enabled: boolean;
  order: number;
  usageCount: number;
  badge?: string;
}

export interface RecentActivityItem {
  id: string;
  toolId: string;
  toolName: string;
  categoryId: ToolCategoryId;
  route: string;
  timestamp: string;
  actionSummary?: string;
}

export interface Advertisement {
  id: string;
  title: string;
  bannerUrl: string;
  destinationUrl: string;
  startDate: string;
  expiryDate: string;
  enabled: boolean;
  impressions: number;
  clicks: number;
  createdAt: string;
}

export interface TelegramUserProfile {
  id: number;
  firstName: string;
  lastName?: string;
  username?: string;
  photoUrl?: string;
  languageCode?: string;
  isPremium?: boolean;
  accountCreatedAt?: string;
  source: 'telegram-webapp' | 'demo-preview';
}

export interface DemoUserRecord {
  id: string;
  telegramId: number;
  name: string;
  username: string;
  avatarUrl?: string;
  status: 'active' | 'blocked';
  joinedAt: string;
  lastActiveAt: string;
  toolsUsedCount: number;
  downloadsCount: number;
  recentTools: string[];
}

export interface DemoDownloadRecord {
  id: string;
  userId: string;
  userName: string;
  toolName: string;
  fileName: string;
  fileSizeBytes: number;
  format: string;
  timestamp: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success';
  active: boolean;
  createdAt: string;
}

export interface AppSettings {
  appName: string;
  logoSubtitle: string;
  logoColor: 'purple-blue' | 'indigo-cyan' | 'emerald-blue';
  defaultTheme: 'system' | ThemeMode;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  announcementBannerEnabled: boolean;
  announcementBannerText: string;
  maxUploadSizeMb: number;
  allowedFileTypesLabel: string;
  privacyPolicyText: string;
  termsOfServiceText: string;
  adsenseEnabledPlaceholder: boolean;
  adsensePublisherIdPlaceholder: string;
}

export interface AdminSession {
  isAuthenticated: boolean;
  username: string;
  authMethod: 'demo-credentials' | 'telegram-id-pending';
  rememberSession: boolean;
  loggedInAt?: string;
  note: string;
}
