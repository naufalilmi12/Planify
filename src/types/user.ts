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

export interface UserPreferencesData {
  weekStartsOn: WeekStartOption;
  timeFormat: TimeFormatOption;
  emailReminders: boolean;
  compactDensity: boolean;
  theme?: ThemeMode;
  dateFormat?: DateFormatOption;
  browserNotifications?: boolean;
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
