import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Flame,
  Moon,
  Target,
} from 'lucide-react';
import { InsightsLayout } from '@/src/components/insights/InsightsLayout';
import { ProductivityTrendChart } from '@/src/components/insights/ProductivityTrendChart';
import { AnimatedProgressBar } from '@/src/components/planner/AnimatedProgressBar';
import { SkeletonBlock } from '@/src/components/feedback/Skeleton';
import { Button } from '@/src/components/ui/Button';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import type { InsightsPeriodDays } from '@/src/types/insights';
import { formatDurationHoursMinutes } from '@/src/utils/health';
import { computeInsightsOverview } from '@/src/utils/insights';

const PERIOD_OPTIONS: { days: InsightsPeriodDays; label: string }[] = [
  { days: 7, label: '7 Hari' },
  { days: 30, label: '30 Hari' },
  { days: 90, label: '90 Hari' },
];

export function InsightsDashboardPage() {
  const { userAccount } = useAuth();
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
    insightsLoading,
    dataError,
  } = useWorkspaceData();

  const [periodDays, setPeriodDays] = useState<InsightsPeriodDays>(30);
  const weekStartsOn = userAccount?.preferences?.weekStartsOn ?? 'monday';

  const overview = useMemo(
    () =>
      computeInsightsOverview({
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
        weekStartsOn,
      }),
    [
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
      weekStartsOn,
    ]
  );

  return (
    <InsightsLayout>
      <div className="space-y-6">
        {dataError && (
          <div
            role="alert"
            className="rounded-xl border border-[#783B4B]/30 dark:border-[#F7F3EF]/20 bg-[#783B4B]/8 dark:bg-[#783B4B]/28 p-4 text-xs text-[#29242A] dark:text-[#F7F3EF]"
          >
            <p className="font-semibold text-[#783B4B] dark:text-[#F7F3EF]">
              Kendala memuat data Firestore
            </p>
            <p className="mt-1 text-[#29242A]/75 dark:text-[#F7F3EF]/85">{dataError}</p>
          </div>
        )}

        {/* Filter Period Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/16 bg-white dark:bg-[#322C33] p-1 self-start">
            {PERIOD_OPTIONS.map((opt) => {
              const active = periodDays === opt.days;
              return (
                <button
                  key={opt.days}
                  type="button"
                  onClick={() => setPeriodDays(opt.days)}
                  aria-pressed={active}
                  className={[
                    'rounded-lg px-3.5 py-2 text-xs font-medium transition-colors',
                    active
                      ? 'bg-[#783B4B] text-[#F7F3EF]'
                      : 'text-[#29242A]/72 dark:text-[#F7F3EF]/72 hover:text-[#29242A] dark:hover:text-[#F7F3EF]',
                  ].join(' ')}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link to="/insights/weekly">
              <Button variant="outline">Evaluasi Mingguan</Button>
            </Link>
            <Link to="/insights/monthly">
              <Button variant="outline">Evaluasi Bulanan</Button>
            </Link>
          </div>
        </div>

        {insightsLoading ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <SkeletonBlock className="h-36" />
              <SkeletonBlock className="h-36" />
              <SkeletonBlock className="h-36" />
              <SkeletonBlock className="h-36" />
            </div>
            <SkeletonBlock className="h-72 w-full" />
          </div>
        ) : !overview.hasAnyData ? (
          <div className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-10 text-center space-y-4">
            <h2 className="text-lg font-semibold text-[#29242A] dark:text-[#F7F3EF]">
              Belum ada aktivitas tercatat untuk dianalisis
            </h2>
            <p className="text-sm text-[#29242A]/68 dark:text-[#F7F3EF]/70 max-w-lg mx-auto leading-relaxed">
              Seluruh statistik di halaman Insights dihitung langsung dari data Firestore akun Anda.
              Mulai catat tugas di Planner, kebiasaan di Habit Tracker, atau aktivitas di Health
              untuk melihat perkembangan Anda di sini.
            </p>
            <div className="flex flex-wrap justify-center gap-2.5 pt-1">
              <Link to="/planner/tasks">
                <Button variant="primary">Buka Planner</Button>
              </Link>
              <Link to="/growth/habits">
                <Button variant="outline">Buka Habit Tracker</Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Core 4-Metric Architectural Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {/* Tasks */}
              <div className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-5 space-y-3">
                <div className="flex items-center justify-between text-xs font-medium text-[#29242A]/62 dark:text-[#F7F3EF]/65">
                  <span>Penyelesaian Tugas</span>
                  <CheckCircle2 className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF]" aria-hidden="true" />
                </div>
                <p className="text-2xl font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF] tabular-nums">
                  {overview.taskCompletionRate}%
                </p>
                <AnimatedProgressBar
                  value={overview.taskCompletionRate}
                  label="Tingkat penyelesaian tugas"
                />
                <p className="text-xs text-[#29242A]/65 dark:text-[#F7F3EF]/65 tabular-nums">
                  {overview.tasksCompletedTotal} selesai · {overview.tasksActiveTotal} belum selesai
                </p>
              </div>

              {/* Habits & Streaks */}
              <div className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-5 space-y-3">
                <div className="flex items-center justify-between text-xs font-medium text-[#29242A]/62 dark:text-[#F7F3EF]/65">
                  <span>Habit &amp; Konsistensi</span>
                  <Flame className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF]" aria-hidden="true" />
                </div>
                <div className="flex items-baseline justify-between gap-2 tabular-nums">
                  <p className="text-2xl font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF]">
                    {overview.habitDailyRate}%
                  </p>
                  <span className="text-xs font-semibold text-[#783B4B] dark:text-[#F7F3EF]">
                    Mingguan {overview.habitWeeklyRate}%
                  </span>
                </div>
                <p className="text-xs text-[#29242A]/68 dark:text-[#F7F3EF]/70 tabular-nums">
                  Hari ini {overview.habitDailyCompleted}/{overview.habitDailyScheduled} · 7 hari{' '}
                  {overview.habitWeeklyCompleted}/{overview.habitWeeklyScheduled}
                </p>
                <p className="text-xs text-[#29242A]/60 dark:text-[#F7F3EF]/60 tabular-nums border-t border-[#29242A]/8 dark:border-[#F7F3EF]/10 pt-2">
                  Streak aktif terbaik {overview.bestCurrentStreak} hr · Rekor{' '}
                  {overview.bestLongestStreak} hr
                </p>
              </div>

              {/* Goals Progress */}
              <div className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-5 space-y-3">
                <div className="flex items-center justify-between text-xs font-medium text-[#29242A]/62 dark:text-[#F7F3EF]/65">
                  <span>Progress Goals</span>
                  <Target className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF]" aria-hidden="true" />
                </div>
                <p className="text-2xl font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF] tabular-nums">
                  {overview.goalsAverageProgress}%
                </p>
                <AnimatedProgressBar
                  value={overview.goalsAverageProgress}
                  label="Rata-rata progress goals"
                />
                <p className="text-xs text-[#29242A]/65 dark:text-[#F7F3EF]/65 tabular-nums">
                  {overview.goalsActive} aktif · {overview.goalsCompleted} tercapai
                  {overview.goalsOverdue > 0 ? ` · ${overview.goalsOverdue} terlewat` : ''}
                </p>
              </div>

              {/* Health: Activity & Sleep */}
              <div className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-5 space-y-3">
                <div className="flex items-center justify-between text-xs font-medium text-[#29242A]/62 dark:text-[#F7F3EF]/65">
                  <span>Aktivitas &amp; Tidur</span>
                  <div className="flex items-center gap-1.5 text-[#783B4B] dark:text-[#F7F3EF]">
                    <Activity className="h-4 w-4" aria-hidden="true" />
                    <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                </div>
                <p className="text-xl font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF] tabular-nums">
                  {formatDurationHoursMinutes(overview.totalActivityMinutesAllTime)}
                </p>
                <p className="text-xs text-[#29242A]/68 dark:text-[#F7F3EF]/70 tabular-nums">
                  {periodDays} hr: {formatDurationHoursMinutes(overview.periodActivityMinutes)} (
                  {overview.periodWorkoutsCompleted} latihan)
                </p>
                <p className="text-xs text-[#29242A]/60 dark:text-[#F7F3EF]/60 tabular-nums border-t border-[#29242A]/8 dark:border-[#F7F3EF]/10 pt-2">
                  Rata-rata tidur:{' '}
                  <strong className="font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                    {overview.avgSleepMinutesAllTime > 0
                      ? formatDurationHoursMinutes(overview.avgSleepMinutesAllTime)
                      : 'Belum ada data'}
                  </strong>
                </p>
              </div>
            </div>

            {/* Development Chart */}
            <ProductivityTrendChart points={overview.chartPoints} periodDays={periodDays} />

            {/* Weekly & Monthly Summaries */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <section className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-5 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-3">
                  <div>
                    <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                      Ringkasan Mingguan
                    </h2>
                    <p className="text-xs text-[#29242A]/60 dark:text-[#F7F3EF]/60">
                      {overview.weeklySummary.label}
                    </p>
                  </div>
                  <Link
                    to="/insights/weekly"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#783B4B] dark:text-[#F7F3EF] hover:underline shrink-0"
                  >
                    <span>Tulis Review</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <dl className="grid grid-cols-2 gap-3 text-xs tabular-nums">
                  <div className="rounded-xl bg-[#F7F3EF]/80 dark:bg-[#231E24] p-3">
                    <dt className="text-[#29242A]/60 dark:text-[#F7F3EF]/60">Tugas Selesai</dt>
                    <dd className="mt-1 text-lg font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                      {overview.weeklySummary.tasksCompleted}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-[#F7F3EF]/80 dark:bg-[#231E24] p-3">
                    <dt className="text-[#29242A]/60 dark:text-[#F7F3EF]/60">Check-in Habit</dt>
                    <dd className="mt-1 text-lg font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                      {overview.weeklySummary.habitCompletions}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-[#F7F3EF]/80 dark:bg-[#231E24] p-3">
                    <dt className="text-[#29242A]/60 dark:text-[#F7F3EF]/60">Aktivitas Fisik</dt>
                    <dd className="mt-1 text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                      {formatDurationHoursMinutes(overview.weeklySummary.activityMinutes)}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-[#F7F3EF]/80 dark:bg-[#231E24] p-3">
                    <dt className="text-[#29242A]/60 dark:text-[#F7F3EF]/60">Rata-rata Tidur</dt>
                    <dd className="mt-1 text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                      {overview.weeklySummary.avgSleepMinutes > 0
                        ? formatDurationHoursMinutes(overview.weeklySummary.avgSleepMinutes)
                        : '—'}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-5 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-3">
                  <div>
                    <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                      Ringkasan Bulanan
                    </h2>
                    <p className="text-xs text-[#29242A]/60 dark:text-[#F7F3EF]/60 capitalize">
                      {overview.monthlySummary.label}
                    </p>
                  </div>
                  <Link
                    to="/insights/monthly"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#783B4B] dark:text-[#F7F3EF] hover:underline shrink-0"
                  >
                    <span>Bandingkan Bulan</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <dl className="grid grid-cols-2 gap-3 text-xs tabular-nums">
                  <div className="rounded-xl bg-[#F7F3EF]/80 dark:bg-[#231E24] p-3">
                    <dt className="text-[#29242A]/60 dark:text-[#F7F3EF]/60">Tugas Selesai</dt>
                    <dd className="mt-1 text-lg font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                      {overview.monthlySummary.tasksCompleted}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-[#F7F3EF]/80 dark:bg-[#231E24] p-3">
                    <dt className="text-[#29242A]/60 dark:text-[#F7F3EF]/60">Check-in Habit</dt>
                    <dd className="mt-1 text-lg font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                      {overview.monthlySummary.habitCompletions}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-[#F7F3EF]/80 dark:bg-[#231E24] p-3">
                    <dt className="text-[#29242A]/60 dark:text-[#F7F3EF]/60">Aktivitas Fisik</dt>
                    <dd className="mt-1 text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                      {formatDurationHoursMinutes(overview.monthlySummary.activityMinutes)}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-[#F7F3EF]/80 dark:bg-[#231E24] p-3">
                    <dt className="text-[#29242A]/60 dark:text-[#F7F3EF]/60">Rata-rata Tidur</dt>
                    <dd className="mt-1 text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                      {overview.monthlySummary.avgSleepMinutes > 0
                        ? formatDurationHoursMinutes(overview.monthlySummary.avgSleepMinutes)
                        : '—'}
                    </dd>
                  </div>
                </dl>
              </section>
            </div>
          </div>
        )}
      </div>
    </InsightsLayout>
  );
}
