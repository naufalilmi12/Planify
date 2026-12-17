import type { Timestamp } from 'firebase/firestore';

export type WorkoutCategory = 'Strength' | 'Cardio' | 'Flexibility' | 'Other';
export type WorkoutStatus = 'active' | 'completed' | 'archived';

export interface Workout {
  id: string;
  userId: string;
  title: string;
  category: WorkoutCategory;
  date: string; // YYYY-MM-DD
  durationMinutes: number;
  notes: string;
  scheduledTime?: string; // HH:mm or ''
  reminderEnabled?: boolean;
  reminderTime?: string; // HH:mm or ''
  status: WorkoutStatus;
  completedAt: Timestamp | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface WorkoutFormValues {
  title: string;
  category: WorkoutCategory;
  date: string;
  durationMinutes: number;
  notes: string;
  scheduledTime?: string;
  reminderEnabled?: boolean;
  reminderTime?: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  activityType: string;
  durationMinutes: number;
  date: string; // YYYY-MM-DD
  notes: string;
  status: 'active' | 'archived';
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ActivityFormValues {
  activityType: string;
  durationMinutes: number;
  date: string;
  notes: string;
}

export type SleepQuality = 'sangat-baik' | 'baik' | 'cukup' | 'kurang';

export interface SleepLog {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD (wake date / entry date)
  bedTime: string; // HH:mm
  wakeTime: string; // HH:mm
  durationMinutes: number;
  quality: SleepQuality;
  notes: string;
  status: 'active' | 'archived';
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface SleepFormValues {
  date: string;
  bedTime: string;
  wakeTime: string;
  quality: SleepQuality;
  notes: string;
}
