import type { Timestamp } from 'firebase/firestore';

export type HabitScheduleType = 'daily' | 'custom';

export interface Habit {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: string;
  scheduleType: HabitScheduleType;
  scheduledDays: number[]; // 0=Sun..6=Sat
  status: 'active' | 'archived';
  reminderEnabled?: boolean;
  reminderTime?: string; // HH:mm or ''
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface HabitFormValues {
  title: string;
  description: string;
  category: string;
  scheduleType: HabitScheduleType;
  scheduledDays: number[];
  reminderEnabled?: boolean;
  reminderTime?: string;
}

export interface HabitLog {
  id: string;
  userId: string;
  habitId: string;
  title: string;
  date: string; // YYYY-MM-DD
  status: 'completed' | 'archived';
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type GoalStatus = 'active' | 'completed' | 'archived';

export interface Goal {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: string;
  targetDate: string; // YYYY-MM-DD or ''
  status: GoalStatus;
  reminderEnabled?: boolean;
  reminderTime?: string; // HH:mm or ''
  completedAt: Timestamp | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface GoalFormValues {
  title: string;
  description: string;
  category: string;
  targetDate: string;
  reminderEnabled?: boolean;
  reminderTime?: string;
}

export interface Milestone {
  id: string;
  userId: string;
  goalId: string;
  title: string;
  dueDate: string; // YYYY-MM-DD or ''
  order: number;
  status: 'active' | 'completed' | 'archived';
  completedAt: Timestamp | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface MilestoneFormValues {
  title: string;
  dueDate: string;
}

export type JournalMood =
  | 'tenang'
  | 'bersemangat'
  | 'fokus'
  | 'lelah'
  | 'bersyukur'
  | 'reflektif';

export interface JournalEntry {
  id: string;
  userId: string;
  title: string;
  content: string;
  entryDate: string; // YYYY-MM-DD
  mood: JournalMood;
  status: 'active' | 'archived';
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface JournalFormValues {
  title: string;
  content: string;
  entryDate: string;
  mood: JournalMood;
}
