import type { Goal, Habit, HabitLog, Milestone } from '@/src/types/growth';
import type { Workout } from '@/src/types/health';
import type { PlannerTask } from '@/src/types/planner';
import type { NotificationSettingsData } from '@/src/types/user';
import { isValidHHMM, normalizeNotificationSettings } from '@/src/utils/validation';

export type NotificationSourceType =
  | 'task'
  | 'schedule'
  | 'reminder'
  | 'habit'
  | 'workout'
  | 'goal';

export interface ScheduledReminderCandidate {
  dispatchId: string;
  sourceType: NotificationSourceType;
  sourceId: string;
  occurrenceKey: string;
  triggerAtEpochMin: number;
  eventLabelTime: string;
  title: string;
  body: string;
  targetUrl: string;
}

export interface LocalZonedClock {
  dateStr: string; // YYYY-MM-DD
  timeStr: string; // HH:mm
  weekday: number; // 0=Sun..6=Sat
  epochMinutes: number; // minutes since 1970-01-01 in the target local calendar
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export function sanitizeDispatchId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}

export function dateAndTimeToLocalEpochMinutes(dateStr: string, timeStr: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !isValidHHMM(timeStr)) {
    return null;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const utcMs = Date.UTC(y, m - 1, d, hh, mm, 0, 0);
  return Math.floor(utcMs / 60000);
}

export function getZonedLocalClock(date: Date = new Date(), timeZone = 'Asia/Jakarta'): LocalZonedClock {
  let effectiveTz = timeZone || 'Asia/Jakarta';
  try {
    Intl.DateTimeFormat('en-US', { timeZone: effectiveTz }).format(date);
  } catch {
    effectiveTz = 'Asia/Jakarta';
  }

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: effectiveTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  }

  const year = map.year || '1970';
  const month = map.month || '01';
  const day = map.day || '01';
  const hour = map.hour === '24' ? '00' : map.hour || '00';
  const minute = map.minute || '00';
  const weekday = WEEKDAY_MAP[map.weekday ?? 'Sun'] ?? 0;

  const dateStr = `${year}-${month}-${day}`;
  const timeStr = `${hour}:${minute}`;
  const epochMinutes = dateAndTimeToLocalEpochMinutes(dateStr, timeStr) ?? 0;

  return { dateStr, timeStr, weekday, epochMinutes };
}

function formatLeadTimeNotice(leadTimeMinutes: number): string {
  if (leadTimeMinutes <= 0) return 'Sekarang';
  if (leadTimeMinutes < 60) return `Dalam ${leadTimeMinutes} menit`;
  if (leadTimeMinutes === 60) return 'Dalam 1 jam';
  if (leadTimeMinutes === 120) return 'Dalam 2 jam';
  if (leadTimeMinutes === 1440) return 'Besok';
  const hours = Math.round(leadTimeMinutes / 60);
  return `Dalam ${hours} jam`;
}

export interface WorkspaceScheduleInput {
  tasks: PlannerTask[];
  habits: Habit[];
  habitLogs: HabitLog[];
  goals: Goal[];
  milestones: Milestone[];
  workouts: Workout[];
  settings?: NotificationSettingsData;
  legacyBrowserNotifications?: boolean;
  timeZone?: string;
  now?: Date;
  windowMinutes?: number;
  minAgeSeconds?: number;
}

export function collectDueNotificationCandidates(
  input: WorkspaceScheduleInput
): ScheduledReminderCandidate[] {
  const settings = normalizeNotificationSettings(input.settings, input.legacyBrowserNotifications);
  if (!settings.enabled) return [];

  const nowDate = input.now ?? new Date();
  const clock = getZonedLocalClock(nowDate, input.timeZone || 'Asia/Jakarta');
  const windowMinutes = input.windowMinutes ?? 10;
  const minDelayMinutes = input.minAgeSeconds ? Math.floor(input.minAgeSeconds / 60) : 0;
  const maxTriggerEpoch = clock.epochMinutes - minDelayMinutes;
  const minTriggerEpoch = clock.epochMinutes - windowMinutes;

  const candidates: ScheduledReminderCandidate[] = [];
  const seenKeys = new Set<string>();

  const pushCandidate = (candidate: ScheduledReminderCandidate, dedupeSlotKey: string) => {
    if (
      candidate.triggerAtEpochMin < minTriggerEpoch ||
      candidate.triggerAtEpochMin > maxTriggerEpoch
    ) {
      return;
    }
    if (seenKeys.has(dedupeSlotKey)) return;
    seenKeys.add(dedupeSlotKey);
    candidates.push(candidate);
  };

  // 1. Planner: Tasks & Deadlines, Calendar & Schedule, Personal Reminders
  for (const task of input.tasks) {
    if (task.status !== 'active') continue;

    const hasDueDate = /^\d{4}-\d{2}-\d{2}$/.test(task.dueDate || '');
    const hasScheduledTime = isValidHHMM(task.scheduledTime);
    const hasReminderTime = Boolean(task.reminderEnabled) && isValidHHMM(task.reminderTime);

    // Calendar & Schedule / Tasks & Deadlines
    if (hasDueDate) {
      if (hasScheduledTime && (settings.types.calendarSchedule || settings.types.tasks)) {
        const eventEpoch = dateAndTimeToLocalEpochMinutes(task.dueDate, task.scheduledTime);
        if (eventEpoch !== null) {
          const triggerAtEpochMin = eventEpoch - settings.leadTimeMinutes;
          const isSchedulePrimary = settings.types.calendarSchedule;
          const sourceType: NotificationSourceType = isSchedulePrimary ? 'schedule' : 'task';
          const leadSuffix = settings.leadTimeMinutes > 0 ? `lead${settings.leadTimeMinutes}` : 'ontime';
          const occurrenceKey = `${task.dueDate}_${task.scheduledTime.replace(':', '-')}_${leadSuffix}`;
          pushCandidate(
            {
              dispatchId: sanitizeDispatchId(`${sourceType}_${task.id}_${occurrenceKey}`),
              sourceType,
              sourceId: task.id,
              occurrenceKey,
              triggerAtEpochMin,
              eventLabelTime: task.scheduledTime,
              title: isSchedulePrimary ? `Jadwal: ${task.title}` : `Tugas: ${task.title}`,
              body: `${formatLeadTimeNotice(settings.leadTimeMinutes)} · Pukul ${task.scheduledTime}${task.durationMinutes > 0 ? ` (${task.durationMinutes} mnt)` : ''}`,
              targetUrl: isSchedulePrimary ? '/planner/schedule' : '/planner/tasks',
            },
            `task_slot_${task.id}_${triggerAtEpochMin}`
          );
        }
      } else if (!hasScheduledTime && settings.types.tasks) {
        const eventEpoch = dateAndTimeToLocalEpochMinutes(task.dueDate, settings.defaultReminderHour);
        if (eventEpoch !== null) {
          const triggerAtEpochMin = eventEpoch - settings.leadTimeMinutes;
          const leadSuffix = settings.leadTimeMinutes > 0 ? `lead${settings.leadTimeMinutes}` : 'ontime';
          const occurrenceKey = `${task.dueDate}_due_${leadSuffix}`;
          pushCandidate(
            {
              dispatchId: sanitizeDispatchId(`task_${task.id}_${occurrenceKey}`),
              sourceType: 'task',
              sourceId: task.id,
              occurrenceKey,
              triggerAtEpochMin,
              eventLabelTime: settings.defaultReminderHour,
              title: `Tenggat Tugas: ${task.title}`,
              body: `${formatLeadTimeNotice(settings.leadTimeMinutes)} · Jatuh tempo ${task.dueDate}`,
              targetUrl: '/planner/tasks',
            },
            `task_slot_${task.id}_${triggerAtEpochMin}`
          );
        }
      }
    }

    // Personal Reminders
    if (hasReminderTime && settings.types.reminders) {
      const targetDate = hasDueDate ? task.dueDate : clock.dateStr;
      const eventEpoch = dateAndTimeToLocalEpochMinutes(targetDate, task.reminderTime);
      if (eventEpoch !== null) {
        const occurrenceKey = `${targetDate}_${task.reminderTime.replace(':', '-')}_rem`;
        pushCandidate(
          {
            dispatchId: sanitizeDispatchId(`reminder_${task.id}_${occurrenceKey}`),
            sourceType: 'reminder',
            sourceId: task.id,
            occurrenceKey,
            triggerAtEpochMin: eventEpoch,
            eventLabelTime: task.reminderTime,
            title: `Pengingat: ${task.title}`,
            body: `Waktunya mengerjakan pengingat pribadi (${task.reminderTime})`,
            targetUrl: '/planner/reminders',
          },
          `task_slot_${task.id}_${eventEpoch}`
        );
      }
    }
  }

  // 2. Habit Tracker
  if (settings.types.habits) {
    const completedHabitToday = new Set(
      input.habitLogs
        .filter((log) => log.status === 'completed' && log.date === clock.dateStr)
        .map((log) => log.habitId)
    );

    for (const habit of input.habits) {
      if (habit.status !== 'active') continue;
      const isScheduledToday =
        habit.scheduleType === 'daily' || habit.scheduledDays.includes(clock.weekday);
      if (!isScheduledToday) continue;
      if (completedHabitToday.has(habit.id)) continue;

      const habitHour =
        habit.reminderEnabled && isValidHHMM(habit.reminderTime)
          ? habit.reminderTime
          : settings.habitReminderHour;

      const eventEpoch = dateAndTimeToLocalEpochMinutes(clock.dateStr, habitHour);
      if (eventEpoch !== null) {
        const occurrenceKey = `${clock.dateStr}_${habitHour.replace(':', '-')}`;
        pushCandidate(
          {
            dispatchId: sanitizeDispatchId(`habit_${habit.id}_${occurrenceKey}`),
            sourceType: 'habit',
            sourceId: habit.id,
            occurrenceKey,
            triggerAtEpochMin: eventEpoch,
            eventLabelTime: habitHour,
            title: `Kebiasaan Hari Ini: ${habit.title}`,
            body: `Jangan lupa catat progres kebiasaan (${habit.category}) pukul ${habitHour}.`,
            targetUrl: `/growth/habits/${habit.id}`,
          },
          `habit_${habit.id}_${occurrenceKey}`
        );
      }
    }
  }

  // 3. Workout Planner
  if (settings.types.workouts) {
    for (const workout of input.workouts) {
      if (workout.status !== 'active') continue;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(workout.date || '')) continue;

      const workoutTime =
        workout.reminderEnabled && isValidHHMM(workout.reminderTime)
          ? workout.reminderTime
          : isValidHHMM(workout.scheduledTime)
            ? workout.scheduledTime
            : settings.defaultReminderHour;

      const eventEpoch = dateAndTimeToLocalEpochMinutes(workout.date, workoutTime);
      if (eventEpoch !== null) {
        const triggerAtEpochMin = eventEpoch - settings.leadTimeMinutes;
        const leadSuffix = settings.leadTimeMinutes > 0 ? `lead${settings.leadTimeMinutes}` : 'ontime';
        const occurrenceKey = `${workout.date}_${workoutTime.replace(':', '-')}_${leadSuffix}`;
        pushCandidate(
          {
            dispatchId: sanitizeDispatchId(`workout_${workout.id}_${occurrenceKey}`),
            sourceType: 'workout',
            sourceId: workout.id,
            occurrenceKey,
            triggerAtEpochMin,
            eventLabelTime: workoutTime,
            title: `Latihan: ${workout.title}`,
            body: `${formatLeadTimeNotice(settings.leadTimeMinutes)} · ${workout.category} (${workout.durationMinutes} mnt) pukul ${workoutTime}`,
            targetUrl: '/health/workouts',
          },
          `workout_${workout.id}_${occurrenceKey}`
        );
      }
    }
  }

  // 4. Goals & Milestones
  if (settings.types.goals) {
    for (const goal of input.goals) {
      if (goal.status !== 'active') continue;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(goal.targetDate || '')) continue;

      const goalTime =
        goal.reminderEnabled && isValidHHMM(goal.reminderTime)
          ? goal.reminderTime
          : settings.defaultReminderHour;

      const eventEpoch = dateAndTimeToLocalEpochMinutes(goal.targetDate, goalTime);
      if (eventEpoch !== null) {
        const triggerAtEpochMin = eventEpoch - settings.leadTimeMinutes;
        const leadSuffix = settings.leadTimeMinutes > 0 ? `lead${settings.leadTimeMinutes}` : 'ontime';
        const occurrenceKey = `${goal.targetDate}_${goalTime.replace(':', '-')}_${leadSuffix}`;
        pushCandidate(
          {
            dispatchId: sanitizeDispatchId(`goal_${goal.id}_${occurrenceKey}`),
            sourceType: 'goal',
            sourceId: goal.id,
            occurrenceKey,
            triggerAtEpochMin,
            eventLabelTime: goalTime,
            title: `Target Tujuan: ${goal.title}`,
            body: `${formatLeadTimeNotice(settings.leadTimeMinutes)} · Tenggat ${goal.targetDate}`,
            targetUrl: `/growth/goals/${goal.id}`,
          },
          `goal_${goal.id}_${occurrenceKey}`
        );
      }
    }

    for (const ms of input.milestones) {
      if (ms.status !== 'active') continue;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(ms.dueDate || '')) continue;

      const eventEpoch = dateAndTimeToLocalEpochMinutes(ms.dueDate, settings.defaultReminderHour);
      if (eventEpoch !== null) {
        const triggerAtEpochMin = eventEpoch - settings.leadTimeMinutes;
        const leadSuffix = settings.leadTimeMinutes > 0 ? `lead${settings.leadTimeMinutes}` : 'ontime';
        const occurrenceKey = `${ms.dueDate}_${leadSuffix}`;
        pushCandidate(
          {
            dispatchId: sanitizeDispatchId(`goal_ms_${ms.id}_${occurrenceKey}`),
            sourceType: 'goal',
            sourceId: ms.id,
            occurrenceKey,
            triggerAtEpochMin,
            eventLabelTime: settings.defaultReminderHour,
            title: `Milestone Tujuan: ${ms.title}`,
            body: `${formatLeadTimeNotice(settings.leadTimeMinutes)} · Jatuh tempo ${ms.dueDate}`,
            targetUrl: `/growth/goals/${ms.goalId}`,
          },
          `goal_ms_${ms.id}_${occurrenceKey}`
        );
      }
    }
  }

  return candidates;
}
