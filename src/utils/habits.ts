import type { Habit } from '@/src/types/growth';
import { getTodayDateString } from '@/src/utils/date';

export const HABIT_CATEGORIES = [
  'Kesehatan',
  'Fokus',
  'Pembelajaran',
  'Mindfulness',
  'Kebugaran',
  'Pribadi',
] as const;

export const GOAL_CATEGORIES = [
  'Karier & Karya',
  'Pengembangan Diri',
  'Kesehatan',
  'Pendidikan',
  'Relasi',
  'Pribadi',
] as const;

export const WEEKDAY_OPTIONS: { day: number; short: string; full: string }[] = [
  { day: 1, short: 'Sen', full: 'Senin' },
  { day: 2, short: 'Sel', full: 'Selasa' },
  { day: 3, short: 'Rab', full: 'Rabu' },
  { day: 4, short: 'Kam', full: 'Kamis' },
  { day: 5, short: 'Jum', full: 'Jumat' },
  { day: 6, short: 'Sab', full: 'Sabtu' },
  { day: 0, short: 'Min', full: 'Minggu' },
];

export function parseDateString(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function isHabitScheduledOnDate(habit: Habit, dateStr: string): boolean {
  if (habit.scheduleType === 'daily') return true;
  const day = parseDateString(dateStr).getDay();
  return habit.scheduledDays.includes(day);
}

export function formatHabitScheduleLabel(habit: Habit): string {
  if (habit.scheduleType === 'daily' || habit.scheduledDays.length === 7) {
    return 'Setiap hari';
  }
  const map = new Map(WEEKDAY_OPTIONS.map((o) => [o.day, o.short]));
  const ordered = WEEKDAY_OPTIONS.map((o) => o.day).filter((d) =>
    habit.scheduledDays.includes(d)
  );
  return ordered.map((d) => map.get(d)).filter(Boolean).join(', ');
}

export function getRecentDaysList(count: number = 7): {
  dateStr: string;
  shortDay: string;
  dayNum: number;
  isToday: boolean;
}[] {
  const todayStr = getTodayDateString();
  const today = parseDateString(todayStr);
  const shortMap = new Map(WEEKDAY_OPTIONS.map((w) => [w.day, w.short]));
  const result: { dateStr: string; shortDay: string; dayNum: number; isToday: boolean }[] = [];

  for (let offset = count - 1; offset >= 0; offset--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const ds = getTodayDateString(d);
    result.push({
      dateStr: ds,
      shortDay: shortMap.get(d.getDay()) ?? '',
      dayNum: d.getDate(),
      isToday: ds === todayStr,
    });
  }
  return result;
}

export function calculateHabitStreaks(
  habit: Habit,
  completedDates: Set<string>,
  todayStr: string = getTodayDateString()
): {
  currentStreak: number;
  longestStreak: number;
  totalCompletions: number;
} {
  const totalCompletions = completedDates.size;
  if (totalCompletions === 0) {
    return { currentStreak: 0, longestStreak: 0, totalCompletions: 0 };
  }

  const todayDate = parseDateString(todayStr);

  // Current streak: walk backward from today (if today isn't completed yet, start from yesterday)
  let currentStreak = 0;
  let cursor = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate());
  const todayScheduled = isHabitScheduledOnDate(habit, todayStr);
  const todayCompleted = completedDates.has(todayStr);

  if (todayScheduled && !todayCompleted) {
    cursor.setDate(cursor.getDate() - 1);
  }

  for (let guard = 0; guard < 730; guard++) {
    const ds = getTodayDateString(cursor);
    if (isHabitScheduledOnDate(habit, ds)) {
      if (completedDates.has(ds)) {
        currentStreak += 1;
      } else {
        break;
      }
    }
    cursor.setDate(cursor.getDate() - 1);
  }

  // Longest streak: walk forward from earliest completed date (or created date) up to today
  const sortedDates = Array.from(completedDates).sort();
  const earliestStr = sortedDates[0];
  const startDate = earliestStr < todayStr ? parseDateString(earliestStr) : todayDate;

  let longestStreak = 0;
  let running = 0;
  const walk = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());

  for (let guard = 0; guard < 1460; guard++) {
    const ds = getTodayDateString(walk);
    if (ds > todayStr) break;

    if (isHabitScheduledOnDate(habit, ds)) {
      if (completedDates.has(ds)) {
        running += 1;
        if (running > longestStreak) longestStreak = running;
      } else {
        running = 0;
      }
    }
    walk.setDate(walk.getDate() + 1);
  }

  if (currentStreak > longestStreak) {
    longestStreak = currentStreak;
  }

  return { currentStreak, longestStreak, totalCompletions };
}

export function calculateMonthlyHabitStats(
  habit: Habit,
  completedDates: Set<string>,
  year: number,
  monthIndex: number
): { scheduledCount: number; completedCount: number; ratePercent: number } {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const todayStr = getTodayDateString();
  let scheduledCount = 0;
  let completedCount = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const ds = getTodayDateString(new Date(year, monthIndex, day));
    if (ds > todayStr) break;
    if (isHabitScheduledOnDate(habit, ds)) {
      scheduledCount += 1;
      if (completedDates.has(ds)) {
        completedCount += 1;
      }
    }
  }

  const ratePercent =
    scheduledCount > 0 ? Math.round((completedCount / scheduledCount) * 100) : 0;
  return { scheduledCount, completedCount, ratePercent };
}
