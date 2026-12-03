import type { Timestamp } from 'firebase/firestore';

export type InsightsPeriodDays = 7 | 30 | 90;

export interface WeeklyReview {
  id: string;
  userId: string;
  weekStart: string;
  weekEnd: string;
  title: string;
  reflection: string;
  highlights: string;
  nextWeekFocus: string;
  tasksCompletedCount: number;
  habitCompletionRate: number;
  topHabitTitle: string;
  goalsProgressedCount: number;
  activityMinutes: number;
  avgSleepMinutes: number;
  status: 'active' | 'archived';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface WeeklyReviewFormValues {
  weekStart: string;
  weekEnd: string;
  title: string;
  reflection: string;
  highlights: string;
  nextWeekFocus: string;
  tasksCompletedCount: number;
  habitCompletionRate: number;
  topHabitTitle: string;
  goalsProgressedCount: number;
  activityMinutes: number;
  avgSleepMinutes: number;
}

export interface MonthlyReview {
  id: string;
  userId: string;
  monthKey: string;
  title: string;
  highlights: string;
  improvements: string;
  nextMonthTargets: string;
  summaryNotes: string;
  tasksCompletedCount: number;
  taskCompletionRate: number;
  habitCompletionsCount: number;
  activityMinutes: number;
  avgSleepMinutes: number;
  status: 'active' | 'archived';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface MonthlyReviewFormValues {
  monthKey: string;
  title: string;
  highlights: string;
  improvements: string;
  nextMonthTargets: string;
  summaryNotes: string;
  tasksCompletedCount: number;
  taskCompletionRate: number;
  habitCompletionsCount: number;
  activityMinutes: number;
  avgSleepMinutes: number;
}
