import type { Timestamp } from 'firebase/firestore';

export type TaskStatus = 'active' | 'completed' | 'archived';
export type TaskPriority = 'low' | 'medium' | 'high';
export type PlannerTab = 'tasks' | 'calendar' | 'schedule' | 'reminders';

export interface PlannerTask {
  id: string;
  userId: string;
  title: string;
  notes: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string; // YYYY-MM-DD or ''
  scheduledTime: string; // HH:mm or ''
  durationMinutes: number;
  reminderEnabled: boolean;
  reminderTime: string; // HH:mm or ''
  completedAt: Timestamp | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface TaskFormValues {
  title: string;
  notes: string;
  priority: TaskPriority;
  dueDate: string;
  scheduledTime: string;
  durationMinutes: number;
  reminderEnabled: boolean;
  reminderTime: string;
}

export interface UserScopedRecord {
  id: string;
  userId: string;
  title: string;
  status: TaskStatus;
  notes?: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}
