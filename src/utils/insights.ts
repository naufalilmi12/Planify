import type { Goal, Habit, HabitLog, JournalEntry, Milestone } from '@/src/types/growth';
import type { ActivityLog, SleepLog, Workout } from '@/src/types/health';
import type { InsightsPeriodDays } from '@/src/types/insights';
import type { PlannerTask } from '@/src/types/planner';
import type { WeekStartOption } from '@/src/types/user';
import { getTodayDateString, getWeekRangeDates, getPreviousMonthKey } from '@/src/utils/date';
import { calculateHabitStreaks, isHabitScheduledOnDate, parseDateString } from '@/src/utils/habits';

export interface TrendBucketPoint {
  key: string;
  label: string;
  rangeLabel: string;
  tasksCompleted: number;
  habitCompletions: number;
  activityMinutes: number;
  avgSleepMinutes: number;
  sleepLogsCount: number;
  productivityScore: number;
}

export interface InsightsOverviewStats {
  tasksCompletedTotal: number;
  tasksActiveTotal: number;
  taskCompletionRate: number;
  habitDailyRate: number;
  habitDailyCompleted: number;
  habitDailyScheduled: number;
  habitWeeklyRate: number;
  habitWeeklyCompleted: number;
  habitWeeklyScheduled: number;
  bestCurrentStreak: number;
  bestLongestStreak: number;
  avgCurrentStreak: number;
  goalsTotal: number;
  goalsActive: number;
  goalsCompleted: number;
  goalsOverdue: number;
  goalsAverageProgress: number;
  totalActivityMinutesAllTime: number;
  periodActivityMinutes: number;
  periodWorkoutsCompleted: number;
  avgSleepMinutesAllTime: number;
  periodAvgSleepMinutes: number;
  weeklySummary: {
    label: string;
    tasksCompleted: number;
    habitCompletions: number;
    activityMinutes: number;
    avgSleepMinutes: number;
    journalCount: number;
  };
  monthlySummary: {
    label: string;
    tasksCompleted: number;
    habitCompletions: number;
    activityMinutes: number;
    avgSleepMinutes: number;
    journalCount: number;
  };
  chartPoints: TrendBucketPoint[];
  hasAnyData: boolean;
}

export interface WeeklySnapshotStats {
  tasksCompletedCount: number;
  completedTaskTitles: string[];
  habitCompletionRate: number;
  habitCompletionsCount: number;
  habitScheduledCount: number;
  topHabitTitle: string;
  topHabitCount: number;
  goalsProgressedCount: number;
  progressedGoalTitles: string[];
  activityMinutes: number;
  workoutsCompletedCount: number;
  avgSleepMinutes: number;
  sleepLogCount: number;
  journalCount: number;
}

export interface MonthlyComparisonMetricSet {
  tasksCompleted: number;
  tasksCreatedOrDue: number;
  taskCompletionRate: number;
  habitCompletions: number;
  activityMinutes: number;
  workoutsCompleted: number;
  avgSleepMinutes: number;
  sleepLogCount: number;
  goalsCompleted: number;
  journalCount: number;
}

export interface MonthlyComparisonStats {
  monthKey: string;
  prevMonthKey: string;
  prevMonthLabel: string;
  current: MonthlyComparisonMetricSet;
  previous: MonthlyComparisonMetricSet;
  deltas: {
    tasksCompleted: number;
    taskCompletionRate: number;
    habitCompletions: number;
    activityMinutes: number;
    avgSleepMinutes: number;
  };
}

export function getTaskCompletionDateStr(task: PlannerTask): string {
  if (task.status !== 'completed') return '';
  if (task.completedAt?.toDate) {
    return getTodayDateString(task.completedAt.toDate());
  }
  if (task.dueDate) return task.dueDate;
  if (task.updatedAt?.toDate) {
    return getTodayDateString(task.updatedAt.toDate());
  }
  return '';
}

function getGoalCompletionDateStr(goal: Goal): string {
  if (goal.status !== 'completed') return '';
  if (goal.completedAt?.toDate) {
    return getTodayDateString(goal.completedAt.toDate());
  }
  if (goal.updatedAt?.toDate) {
    return getTodayDateString(goal.updatedAt.toDate());
  }
  return '';
}

function getMilestoneCompletionDateStr(milestone: Milestone): string {
  if (milestone.status !== 'completed') return '';
  if (milestone.completedAt?.toDate) {
    return getTodayDateString(milestone.completedAt.toDate());
  }
  if (milestone.updatedAt?.toDate) {
    return getTodayDateString(milestone.updatedAt.toDate());
  }
  return '';
}

function getDateRangeStrings(startDate: Date, endDate: Date): string[] {
  const result: string[] = [];
  const cursor = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const endStr = getTodayDateString(endDate);
  for (let guard = 0; guard < 400; guard++) {
    const ds = getTodayDateString(cursor);
    result.push(ds);
    if (ds >= endStr) break;
    cursor.setDate(cursor.getDate() + 1);
  }
  return result;
}

export function computeInsightsOverview(params: {
  tasks: PlannerTask[];
  habits: Habit[];
  habitLogs: HabitLog[];
  goals: Goal[];
  milestones: Milestone[];
  workouts: Workout[];
  activities: ActivityLog[];
  sleepLogs: SleepLog[];
  journals: JournalEntry[];
  periodDays: InsightsPeriodDays;
  weekStartsOn?: WeekStartOption;
}): InsightsOverviewStats {
  const {
    tasks,
    habits,
    habitLogs,
    goals,
    milestones,
    workouts,
    activities,
    sleepLogs,
    journals,
    periodDays,
    weekStartsOn = 'monday',
  } = params;

  const today = new Date();
  const todayStr = getTodayDateString(today);
  const activeHabits = habits.filter((h) => h.status !== 'archived');
  const activeHabitIdSet = new Set(activeHabits.map((h) => h.id));

  // Tasks
  const completedTasks = tasks.filter((t) => t.status === 'completed');
  const activeTasks = tasks.filter((t) => t.status === 'active');
  const tasksTotal = completedTasks.length + activeTasks.length;
  const taskCompletionRate =
    tasksTotal > 0 ? Math.round((completedTasks.length / tasksTotal) * 100) : 0;

  // Daily habits
  const scheduledToday = activeHabits.filter((h) => isHabitScheduledOnDate(h, todayStr));
  const todayCompletedIds = new Set(
    habitLogs
      .filter((l) => l.status === 'completed' && l.date === todayStr && activeHabitIdSet.has(l.habitId))
      .map((l) => l.habitId)
  );
  const habitDailyCompleted = scheduledToday.filter((h) => todayCompletedIds.has(h.id)).length;
  const habitDailyScheduled = scheduledToday.length;
  const habitDailyRate =
    habitDailyScheduled > 0 ? Math.round((habitDailyCompleted / habitDailyScheduled) * 100) : 0;

  // Weekly (last 7 days) habit rate & streaks
  const last7Start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6);
  const last7Days = getDateRangeStrings(last7Start, today);
  const logsByHabitId = new Map<string, Set<string>>();
  for (const log of habitLogs) {
    if (log.status !== 'completed' || !activeHabitIdSet.has(log.habitId)) continue;
    const set = logsByHabitId.get(log.habitId) ?? new Set<string>();
    set.add(log.date);
    logsByHabitId.set(log.habitId, set);
  }

  let habitWeeklyScheduled = 0;
  let habitWeeklyCompleted = 0;
  for (const ds of last7Days) {
    for (const h of activeHabits) {
      if (isHabitScheduledOnDate(h, ds)) {
        habitWeeklyScheduled += 1;
        if (logsByHabitId.get(h.id)?.has(ds)) {
          habitWeeklyCompleted += 1;
        }
      }
    }
  }
  const habitWeeklyRate =
    habitWeeklyScheduled > 0 ? Math.round((habitWeeklyCompleted / habitWeeklyScheduled) * 100) : 0;

  let bestCurrentStreak = 0;
  let bestLongestStreak = 0;
  let streakSum = 0;
  for (const h of activeHabits) {
    const streaks = calculateHabitStreaks(h, logsByHabitId.get(h.id) ?? new Set<string>(), todayStr);
    if (streaks.currentStreak > bestCurrentStreak) bestCurrentStreak = streaks.currentStreak;
    if (streaks.longestStreak > bestLongestStreak) bestLongestStreak = streaks.longestStreak;
    streakSum += streaks.currentStreak;
  }
  const avgCurrentStreak =
    activeHabits.length > 0 ? Math.round(streakSum / activeHabits.length) : 0;

  // Goals & Milestones
  const visibleGoals = goals.filter((g) => g.status !== 'archived');
  const goalsActive = visibleGoals.filter((g) => g.status === 'active').length;
  const goalsCompleted = visibleGoals.filter((g) => g.status === 'completed').length;
  const goalsOverdue = visibleGoals.filter(
    (g) => g.status === 'active' && Boolean(g.targetDate) && g.targetDate < todayStr
  ).length;

  const milestonesByGoal = new Map<string, Milestone[]>();
  for (const m of milestones) {
    if (m.status === 'archived') continue;
    const list = milestonesByGoal.get(m.goalId) ?? [];
    list.push(m);
    milestonesByGoal.set(m.goalId, list);
  }

  let goalProgressSum = 0;
  for (const g of visibleGoals) {
    const gMilestones = milestonesByGoal.get(g.id) ?? [];
    if (gMilestones.length > 0) {
      const done = gMilestones.filter((m) => m.status === 'completed').length;
      goalProgressSum += Math.round((done / gMilestones.length) * 100);
    } else {
      goalProgressSum += g.status === 'completed' ? 100 : 0;
    }
  }
  const goalsAverageProgress =
    visibleGoals.length > 0 ? Math.round(goalProgressSum / visibleGoals.length) : 0;

  // Physical activity & sleep all time
  const completedWorkouts = workouts.filter((w) => w.status === 'completed');
  const activeActivities = activities.filter((a) => a.status !== 'archived');
  const activeSleepLogs = sleepLogs.filter((s) => s.status !== 'archived');

  const totalActivityMinutesAllTime =
    activeActivities.reduce((sum, a) => sum + a.durationMinutes, 0) +
    completedWorkouts.reduce((sum, w) => sum + w.durationMinutes, 0);

  const avgSleepMinutesAllTime =
    activeSleepLogs.length > 0
      ? Math.round(
          activeSleepLogs.reduce((sum, s) => sum + s.durationMinutes, 0) / activeSleepLogs.length
        )
      : 0;

  // Period window
  const periodStartDate = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - (periodDays - 1)
  );
  const periodStartStr = getTodayDateString(periodStartDate);

  const periodActivities = activeActivities.filter(
    (a) => a.date >= periodStartStr && a.date <= todayStr
  );
  const periodWorkouts = completedWorkouts.filter(
    (w) => w.date >= periodStartStr && w.date <= todayStr
  );
  const periodActivityMinutes =
    periodActivities.reduce((sum, a) => sum + a.durationMinutes, 0) +
    periodWorkouts.reduce((sum, w) => sum + w.durationMinutes, 0);

  const periodSleepLogs = activeSleepLogs.filter(
    (s) => s.date >= periodStartStr && s.date <= todayStr
  );
  const periodAvgSleepMinutes =
    periodSleepLogs.length > 0
      ? Math.round(
          periodSleepLogs.reduce((sum, s) => sum + s.durationMinutes, 0) / periodSleepLogs.length
        )
      : 0;

  // Weekly Summary (calendar week)
  const currentWeek = getWeekRangeDates(0, weekStartsOn);
  const weekTasksCompleted = completedTasks.filter((t) => {
    const d = getTaskCompletionDateStr(t);
    return d >= currentWeek.weekStart && d <= currentWeek.weekEnd;
  }).length;
  const weekHabitCompletions = habitLogs.filter(
    (l) =>
      l.status === 'completed' &&
      l.date >= currentWeek.weekStart &&
      l.date <= currentWeek.weekEnd
  ).length;
  const weekActivityMinutes =
    activeActivities
      .filter((a) => a.date >= currentWeek.weekStart && a.date <= currentWeek.weekEnd)
      .reduce((sum, a) => sum + a.durationMinutes, 0) +
    completedWorkouts
      .filter((w) => w.date >= currentWeek.weekStart && w.date <= currentWeek.weekEnd)
      .reduce((sum, w) => sum + w.durationMinutes, 0);
  const weekSleep = activeSleepLogs.filter(
    (s) => s.date >= currentWeek.weekStart && s.date <= currentWeek.weekEnd
  );
  const weekAvgSleepMinutes =
    weekSleep.length > 0
      ? Math.round(weekSleep.reduce((sum, s) => sum + s.durationMinutes, 0) / weekSleep.length)
      : 0;
  const weekJournalCount = journals.filter(
    (j) =>
      j.status !== 'archived' &&
      j.entryDate >= currentWeek.weekStart &&
      j.entryDate <= currentWeek.weekEnd
  ).length;

  // Monthly Summary (current month)
  const monthPrefix = todayStr.slice(0, 7);
  const monthLabel = new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(today);
  const monthTasksCompleted = completedTasks.filter((t) =>
    getTaskCompletionDateStr(t).startsWith(monthPrefix)
  ).length;
  const monthHabitCompletions = habitLogs.filter(
    (l) => l.status === 'completed' && l.date.startsWith(monthPrefix)
  ).length;
  const monthActivityMinutes =
    activeActivities
      .filter((a) => a.date.startsWith(monthPrefix))
      .reduce((sum, a) => sum + a.durationMinutes, 0) +
    completedWorkouts
      .filter((w) => w.date.startsWith(monthPrefix))
      .reduce((sum, w) => sum + w.durationMinutes, 0);
  const monthSleep = activeSleepLogs.filter((s) => s.date.startsWith(monthPrefix));
  const monthAvgSleepMinutes =
    monthSleep.length > 0
      ? Math.round(monthSleep.reduce((sum, s) => sum + s.durationMinutes, 0) / monthSleep.length)
      : 0;
  const monthJournalCount = journals.filter(
    (j) => j.status !== 'archived' && j.entryDate.startsWith(monthPrefix)
  ).length;

  // Build Daily Map for Period Chart
  const allPeriodDays = getDateRangeStrings(periodStartDate, today);
  const dailyBucket = new Map<
    string,
    { tasks: number; habits: number; activityMin: number; sleepMinSum: number; sleepCount: number }
  >();
  for (const ds of allPeriodDays) {
    dailyBucket.set(ds, { tasks: 0, habits: 0, activityMin: 0, sleepMinSum: 0, sleepCount: 0 });
  }

  for (const t of completedTasks) {
    const ds = getTaskCompletionDateStr(t);
    const b = dailyBucket.get(ds);
    if (b) b.tasks += 1;
  }
  for (const l of habitLogs) {
    if (l.status !== 'completed') continue;
    const b = dailyBucket.get(l.date);
    if (b) b.habits += 1;
  }
  for (const a of activeActivities) {
    const b = dailyBucket.get(a.date);
    if (b) b.activityMin += a.durationMinutes;
  }
  for (const w of completedWorkouts) {
    const b = dailyBucket.get(w.date);
    if (b) b.activityMin += w.durationMinutes;
  }
  for (const s of activeSleepLogs) {
    const b = dailyBucket.get(s.date);
    if (b) {
      b.sleepMinSum += s.durationMinutes;
      b.sleepCount += 1;
    }
  }

  let chartPoints: TrendBucketPoint[] = [];
  const shortDayFmt = new Intl.DateTimeFormat('id-ID', { weekday: 'short' });
  const shortDateFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' });

  if (periodDays === 7 || periodDays === 30) {
    chartPoints = allPeriodDays.map((ds, index) => {
      const d = parseDateString(ds);
      const b = dailyBucket.get(ds)!;
      const avgSleepMinutes = b.sleepCount > 0 ? Math.round(b.sleepMinSum / b.sleepCount) : 0;
      const productivityScore = b.tasks + b.habits + (b.activityMin > 0 ? 1 : 0);
      const label =
        periodDays === 7
          ? shortDayFmt.format(d)
          : index === 0 || index === allPeriodDays.length - 1 || (index + 1) % 5 === 0
            ? String(d.getDate())
            : '';

      return {
        key: ds,
        label,
        rangeLabel: shortDateFmt.format(d),
        tasksCompleted: b.tasks,
        habitCompletions: b.habits,
        activityMinutes: b.activityMin,
        avgSleepMinutes,
        sleepLogsCount: b.sleepCount,
        productivityScore,
      };
    });
  } else {
    // 90 days -> 13 buckets (7 days each, last bucket may be <= 7 days)
    for (let i = 0; i < allPeriodDays.length; i += 7) {
      const slice = allPeriodDays.slice(i, i + 7);
      const startD = parseDateString(slice[0]);
      const endD = parseDateString(slice[slice.length - 1]);
      let tasksSum = 0;
      let habitsSum = 0;
      let activitySum = 0;
      let sleepSum = 0;
      let sleepCount = 0;

      for (const ds of slice) {
        const b = dailyBucket.get(ds)!;
        tasksSum += b.tasks;
        habitsSum += b.habits;
        activitySum += b.activityMin;
        sleepSum += b.sleepMinSum;
        sleepCount += b.sleepCount;
      }

      const avgSleepMinutes = sleepCount > 0 ? Math.round(sleepSum / sleepCount) : 0;
      const productivityScore = tasksSum + habitsSum + (activitySum > 0 ? 1 : 0);
      const weekNum = Math.floor(i / 7) + 1;
      chartPoints.push({
        key: `${slice[0]}_${slice[slice.length - 1]}`,
        label: weekNum % 2 === 1 || weekNum === 13 ? `M${weekNum}` : '',
        rangeLabel: `${shortDateFmt.format(startD)} – ${shortDateFmt.format(endD)}`,
        tasksCompleted: tasksSum,
        habitCompletions: habitsSum,
        activityMinutes: activitySum,
        avgSleepMinutes,
        sleepLogsCount: sleepCount,
        productivityScore,
      });
    }
  }

  const hasAnyData =
    tasks.length > 0 ||
    activeHabits.length > 0 ||
    visibleGoals.length > 0 ||
    activeActivities.length > 0 ||
    workouts.length > 0 ||
    activeSleepLogs.length > 0 ||
    journals.length > 0;

  return {
    tasksCompletedTotal: completedTasks.length,
    tasksActiveTotal: activeTasks.length,
    taskCompletionRate,
    habitDailyRate,
    habitDailyCompleted,
    habitDailyScheduled,
    habitWeeklyRate,
    habitWeeklyCompleted,
    habitWeeklyScheduled,
    bestCurrentStreak,
    bestLongestStreak,
    avgCurrentStreak,
    goalsTotal: visibleGoals.length,
    goalsActive,
    goalsCompleted,
    goalsOverdue,
    goalsAverageProgress,
    totalActivityMinutesAllTime,
    periodActivityMinutes,
    periodWorkoutsCompleted: periodWorkouts.length,
    avgSleepMinutesAllTime,
    periodAvgSleepMinutes,
    weeklySummary: {
      label: currentWeek.label,
      tasksCompleted: weekTasksCompleted,
      habitCompletions: weekHabitCompletions,
      activityMinutes: weekActivityMinutes,
      avgSleepMinutes: weekAvgSleepMinutes,
      journalCount: weekJournalCount,
    },
    monthlySummary: {
      label: monthLabel,
      tasksCompleted: monthTasksCompleted,
      habitCompletions: monthHabitCompletions,
      activityMinutes: monthActivityMinutes,
      avgSleepMinutes: monthAvgSleepMinutes,
      journalCount: monthJournalCount,
    },
    chartPoints,
    hasAnyData,
  };
}

export function computeWeeklySnapshot(params: {
  weekStart: string;
  weekEnd: string;
  days: string[];
  tasks: PlannerTask[];
  habits: Habit[];
  habitLogs: HabitLog[];
  goals: Goal[];
  milestones: Milestone[];
  workouts: Workout[];
  activities: ActivityLog[];
  sleepLogs: SleepLog[];
  journals: JournalEntry[];
}): WeeklySnapshotStats {
  const {
    weekStart,
    weekEnd,
    days,
    tasks,
    habits,
    habitLogs,
    goals,
    milestones,
    workouts,
    activities,
    sleepLogs,
    journals,
  } = params;

  const completedInWeek = tasks.filter((t) => {
    const d = getTaskCompletionDateStr(t);
    return Boolean(d) && d >= weekStart && d <= weekEnd;
  });

  const activeHabits = habits.filter((h) => h.status !== 'archived');
  const activeHabitMap = new Map(activeHabits.map((h) => [h.id, h]));
  const weekLogs = habitLogs.filter(
    (l) => l.status === 'completed' && l.date >= weekStart && l.date <= weekEnd
  );

  let habitScheduledCount = 0;
  let habitCompletionsCount = 0;
  const countsPerHabit = new Map<string, number>();

  for (const ds of days) {
    for (const h of activeHabits) {
      if (isHabitScheduledOnDate(h, ds)) {
        habitScheduledCount += 1;
      }
    }
  }
  for (const l of weekLogs) {
    if (activeHabitMap.has(l.habitId)) {
      habitCompletionsCount += 1;
      countsPerHabit.set(l.habitId, (countsPerHabit.get(l.habitId) ?? 0) + 1);
    }
  }

  let topHabitTitle = 'Belum ada';
  let topHabitCount = 0;
  for (const [habitId, count] of countsPerHabit.entries()) {
    if (count > topHabitCount) {
      topHabitCount = count;
      topHabitTitle = activeHabitMap.get(habitId)?.title ?? 'Kebiasaan';
    }
  }

  const habitCompletionRate =
    habitScheduledCount > 0
      ? Math.min(100, Math.round((habitCompletionsCount / habitScheduledCount) * 100))
      : 0;

  // Goals progressed in week: completed goals OR goals with milestones completed in week
  const goalTitleMap = new Map(goals.filter((g) => g.status !== 'archived').map((g) => [g.id, g.title]));
  const progressedGoalIds = new Set<string>();
  for (const g of goals) {
    if (g.status === 'completed') {
      const ds = getGoalCompletionDateStr(g);
      if (ds >= weekStart && ds <= weekEnd) progressedGoalIds.add(g.id);
    }
  }
  for (const m of milestones) {
    if (m.status === 'completed' && goalTitleMap.has(m.goalId)) {
      const ds = getMilestoneCompletionDateStr(m);
      if (ds >= weekStart && ds <= weekEnd) progressedGoalIds.add(m.goalId);
    }
  }
  const progressedGoalTitles = Array.from(progressedGoalIds)
    .map((id) => goalTitleMap.get(id))
    .filter((t): t is string => Boolean(t));

  const workoutsCompleted = workouts.filter(
    (w) => w.status === 'completed' && w.date >= weekStart && w.date <= weekEnd
  );
  const weekActivities = activities.filter(
    (a) => a.status !== 'archived' && a.date >= weekStart && a.date <= weekEnd
  );
  const activityMinutes =
    workoutsCompleted.reduce((sum, w) => sum + w.durationMinutes, 0) +
    weekActivities.reduce((sum, a) => sum + a.durationMinutes, 0);

  const weekSleep = sleepLogs.filter(
    (s) => s.status !== 'archived' && s.date >= weekStart && s.date <= weekEnd
  );
  const avgSleepMinutes =
    weekSleep.length > 0
      ? Math.round(weekSleep.reduce((sum, s) => sum + s.durationMinutes, 0) / weekSleep.length)
      : 0;

  const journalCount = journals.filter(
    (j) => j.status !== 'archived' && j.entryDate >= weekStart && j.entryDate <= weekEnd
  ).length;

  return {
    tasksCompletedCount: completedInWeek.length,
    completedTaskTitles: completedInWeek.map((t) => t.title),
    habitCompletionRate,
    habitCompletionsCount,
    habitScheduledCount,
    topHabitTitle,
    topHabitCount,
    goalsProgressedCount: progressedGoalTitles.length,
    progressedGoalTitles,
    activityMinutes,
    workoutsCompletedCount: workoutsCompleted.length,
    avgSleepMinutes,
    sleepLogCount: weekSleep.length,
    journalCount,
  };
}

function computeSingleMonthMetrics(
  monthKey: string,
  params: {
    tasks: PlannerTask[];
    habitLogs: HabitLog[];
    goals: Goal[];
    workouts: Workout[];
    activities: ActivityLog[];
    sleepLogs: SleepLog[];
    journals: JournalEntry[];
  }
): MonthlyComparisonMetricSet {
  const { tasks, habitLogs, goals, workouts, activities, sleepLogs, journals } = params;

  const tasksCompletedList = tasks.filter((t) =>
    getTaskCompletionDateStr(t).startsWith(monthKey)
  );
  const tasksInMonth = tasks.filter((t) => {
    if (t.status === 'archived') return false;
    if (t.dueDate?.startsWith(monthKey)) return true;
    if (getTaskCompletionDateStr(t).startsWith(monthKey)) return true;
    if (t.createdAt?.toDate && getTodayDateString(t.createdAt.toDate()).startsWith(monthKey)) {
      return true;
    }
    return false;
  });

  const taskCompletionRate =
    tasksInMonth.length > 0
      ? Math.min(100, Math.round((tasksCompletedList.length / tasksInMonth.length) * 100))
      : 0;

  const habitCompletions = habitLogs.filter(
    (l) => l.status === 'completed' && l.date.startsWith(monthKey)
  ).length;

  const monthWorkouts = workouts.filter(
    (w) => w.status === 'completed' && w.date.startsWith(monthKey)
  );
  const monthActivities = activities.filter(
    (a) => a.status !== 'archived' && a.date.startsWith(monthKey)
  );
  const activityMinutes =
    monthWorkouts.reduce((sum, w) => sum + w.durationMinutes, 0) +
    monthActivities.reduce((sum, a) => sum + a.durationMinutes, 0);

  const monthSleep = sleepLogs.filter(
    (s) => s.status !== 'archived' && s.date.startsWith(monthKey)
  );
  const avgSleepMinutes =
    monthSleep.length > 0
      ? Math.round(monthSleep.reduce((sum, s) => sum + s.durationMinutes, 0) / monthSleep.length)
      : 0;

  const goalsCompleted = goals.filter((g) =>
    getGoalCompletionDateStr(g).startsWith(monthKey)
  ).length;

  const journalCount = journals.filter(
    (j) => j.status !== 'archived' && j.entryDate.startsWith(monthKey)
  ).length;

  return {
    tasksCompleted: tasksCompletedList.length,
    tasksCreatedOrDue: tasksInMonth.length,
    taskCompletionRate,
    habitCompletions,
    activityMinutes,
    workoutsCompleted: monthWorkouts.length,
    avgSleepMinutes,
    sleepLogCount: monthSleep.length,
    goalsCompleted,
    journalCount,
  };
}

export function computeMonthlyComparison(params: {
  monthKey: string;
  tasks: PlannerTask[];
  habitLogs: HabitLog[];
  goals: Goal[];
  workouts: Workout[];
  activities: ActivityLog[];
  sleepLogs: SleepLog[];
  journals: JournalEntry[];
}): MonthlyComparisonStats {
  const prev = getPreviousMonthKey(params.monthKey);
  const current = computeSingleMonthMetrics(params.monthKey, params);
  const previous = computeSingleMonthMetrics(prev.monthKey, params);

  return {
    monthKey: params.monthKey,
    prevMonthKey: prev.monthKey,
    prevMonthLabel: prev.label,
    current,
    previous,
    deltas: {
      tasksCompleted: current.tasksCompleted - previous.tasksCompleted,
      taskCompletionRate: current.taskCompletionRate - previous.taskCompletionRate,
      habitCompletions: current.habitCompletions - previous.habitCompletions,
      activityMinutes: current.activityMinutes - previous.activityMinutes,
      avgSleepMinutes: current.avgSleepMinutes - previous.avgSleepMinutes,
    },
  };
}
