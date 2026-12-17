import type { Timestamp } from 'firebase/firestore';

export type WeekStartOption = 'monday' | 'sunday';
export type TimeFormatOption = '24h' | '12h';
export type ThemeMode = 'light' | 'dark';
export type DateFormatOption = 'id-long' | 'dd-mm-yyyy' | 'yyyy-mm-dd';

export interface UserProfileData {
  fullName: string;
  displayName: string;
  bio: string;
  focusAreas: string[];
  dailyRoutineGoal: string;
  timezone: string;
  photoUrl?: string;
  onboardingCompleted: boolean;
  profileCompleted: boolean;
}

export type NotificationModuleKey =
  | 'tasks'
  | 'calendarSchedule'
  | 'reminders'
  | 'habits'
  | 'workouts'
  | 'goals';

export interface NotificationTypePreferences {
  tasks: boolean;
  calendarSchedule: boolean;
  reminders: boolean;
  habits: boolean;
  workouts: boolean;
  goals: boolean;
}

export interface NotificationSettingsData {
  enabled: boolean;
  leadTimeMinutes: number;
  defaultReminderHour: string; // HH:mm
  habitReminderHour: string; // HH:mm
  types: NotificationTypePreferences;
}

export interface UserPreferencesData {
  weekStartsOn: WeekStartOption;
  timeFormat: TimeFormatOption;
  emailReminders: boolean;
  compactDensity: boolean;
  theme?: ThemeMode;
  dateFormat?: DateFormatOption;
  browserNotifications?: boolean;
  notificationSettings?: NotificationSettingsData;
}

export type DevicePlatformType =
  | 'android-pwa'
  | 'android-web'
  | 'ios-pwa'
  | 'desktop-web'
  | 'unknown';

export interface FcmTokenDocument {
  id: string;
  userId: string;
  token: string;
  platform: DevicePlatformType;
  deviceLabel: string;
  userAgent: string;
  timezone: string;
  permission: 'granted' | 'default' | 'denied';
  active: boolean;
  lastSeenAt: Timestamp | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface UserAccountDocument {
  uid: string;
  email: string;
  profile: UserProfileData;
  preferences: UserPreferencesData;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ProfileSetupPayload {
  fullName: string;
  displayName: string;
  bio: string;
  focusAreas: string[];
  dailyRoutineGoal: string;
  timezone: string;
  photoUrl?: string;
  preferences: UserPreferencesData;
}
