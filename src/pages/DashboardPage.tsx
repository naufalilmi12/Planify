import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  Plus,
  Target,
} from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import { Card } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';
import { SkeletonBlock } from '@/src/components/feedback/Skeleton';
import { AnimatedCheckbox } from '@/src/components/planner/AnimatedCheckbox';
import { AnimatedProgressBar } from '@/src/components/planner/AnimatedProgressBar';
import { TaskFormModal } from '@/src/components/planner/TaskFormModal';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import { createTask, toggleTaskCompletion } from '@/src/services/taskService';
import type { TaskFormValues } from '@/src/types/planner';
import {
  formatDateByPreference,
  formatShortIndonesianDate,
  formatTimePreference,
  getTimeBasedGreeting,
  getTodayDateString,
} from '@/src/utils/date';

export function DashboardPage() {
  const { user, userAccount } = useAuth();
  const {
    tasks,
    goals,
    milestones,
    loading,
    growthLoading,
    dataError,
    todayStats,
    todayHabitStats,
  } = useWorkspaceData();
  const { showToast } = useToast();

  const [quickTaskOpen, setQuickTaskOpen] = useState(false);

  const profile = userAccount?.profile;
  const preferences = userAccount?.preferences;
  const timeFormat = preferences?.timeFormat ?? '24h';
  const dateFormat = preferences?.dateFormat ?? 'id-long';
  const displayName = profile?.displayName || user?.displayName || 'Pengguna';
  const greeting = getTimeBasedGreeting();
  const todayFormatted = formatDateByPreference(new Date(), dateFormat);
  const todayStr = getTodayDateString();

  // Real Firestore slices
  const todayTasks = tasks
    .filter((t) => t.dueDate === todayStr || (t.status === 'active' && !t.dueDate))
    .slice(0, 5);
  const upcomingSchedule = tasks
    .filter(
      (t) =>
        t.status === 'active' &&
        (Boolean(t.scheduledTime) || (Boolean(t.dueDate) && t.dueDate >= todayStr))
    )
    .slice(0, 4);

  const activeGoals = goals.filter((g) => g.status === 'active');

  const handleCreateQuickTask = async (values: TaskFormValues) => {
    if (!user) return;
    await createTask(user.uid, values);
    showToast({
      type: 'success',
      title: 'Tugas ditambahkan',
      description: `"${values.title.trim()}" tersimpan ke Firestore.`,
    });
  };

  const handleToggleTask = async (taskId: string) => {
    if (!user) return;
    const found = tasks.find((t) => t.id === taskId);
    if (!found) return;
    try {
      await toggleTaskCompletion(user.uid, found);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Gagal memperbarui tugas',
        description: err instanceof Error ? err.message : 'Coba lagi.',
      });
    }
  };

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Personalized Greeting + Date + Quick Actions */}
        <section className="flex flex-col gap-5 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-6 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]/75 tabular-nums">
              {todayFormatted}
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF] text-balance">
              {greeting}, {displayName}.
            </h1>
            <p className="text-sm text-[#29242A]/68 dark:text-[#F7F3EF]/72 max-w-2xl">
              {profile?.dailyRoutineGoal
                ? `Target harian: ${profile.dailyRoutineGoal}`
                : profile?.bio || 'Kelola prioritas harian dan ritme hidup Anda dari satu tempat.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button variant="primary" onClick={() => setQuickTaskOpen(true)}>
              <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
              Tugas Baru
            </Button>
            <Link to="/planner/calendar">
              <Button variant="outline">Kalender</Button>
            </Link>
            <Link to="/planner/schedule">
              <Button variant="outline">Jadwal</Button>
            </Link>
          </div>
        </section>

        {dataError && (
          <div
            role="alert"
            className="rounded-xl border border-[#783B4B]/30 dark:border-[#783B4B]/60 bg-[#783B4B]/8 dark:bg-[#783B4B]/30 p-4 text-xs text-[#29242A] dark:text-[#F7F3EF]"
          >
            <p className="font-semibold text-[#783B4B] dark:text-[#F7F3EF]">
              Kendala memuat data Firestore
            </p>
            <p className="mt-1 text-[#29242A]/75 dark:text-[#F7F3EF]/80">{dataError}</p>
          </div>
        )}

        {/* Daily Productivity Overview + Key Summary Strip */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <Card tone="charcoal" className="lg:col-span-7 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs font-medium text-[#F7F3EF]/72">
                  Daily Productivity Overview
                </p>
                <span className="text-xs font-medium text-[#F7F3EF]/72 tabular-nums">
                  {todayStats.totalForToday > 0 ? 'Tugas hari ini' : 'Semua tugas'}
                </span>
              </div>

              {loading ? (
                <SkeletonBlock className="h-10 w-32" />
              ) : (
                <div className="flex items-baseline gap-3">
                  <span className="text-4xl font-semibold tracking-tight text-[#F7F3EF] tabular-nums">
                    {todayStats.completionPercent}%
                  </span>
                  <span className="text-xs text-[#F7F3EF]/72 tabular-nums">
                    {todayStats.completedToday} selesai · {todayStats.activeTotal} aktif
                    {todayStats.overdueCount > 0 ? ` · ${todayStats.overdueCount} terlambat` : ''}
                  </span>
                </div>
              )}

              <AnimatedProgressBar
                value={todayStats.completionPercent}
                tone="charcoal"
                label="Persentase penyelesaian tugas"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F7F3EF]/12 pt-4 text-xs text-[#F7F3EF]/78">
              <span>
                {profile?.focusAreas?.length
                  ? `Fokus: ${profile.focusAreas.slice(0, 3).join(' · ')}`
                  : 'Sinkronisasi real-time Cloud Firestore aktif'}
              </span>
              <Link
                to="/planner/tasks"
                className="inline-flex items-center gap-1 font-medium text-[#F7F3EF] hover:underline underline-offset-4 whitespace-nowrap"
              >
                <span>Kelola di Planner</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </Card>

          <Card className="lg:col-span-5 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                  <Compass className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF]/85" aria-hidden="true" />
                  <span>Habit Progress</span>
                </div>
                <Link
                  to="/growth/habits"
                  className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF] hover:underline underline-offset-4"
                >
                  Detail
                </Link>
              </div>

              {growthLoading ? (
                <div className="space-y-3">
                  <SkeletonBlock className="h-8 w-24" />
                  <SkeletonBlock className="h-2 w-full" />
                </div>
              ) : todayHabitStats.totalActive > 0 ? (
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-2xl font-semibold text-[#29242A] dark:text-[#F7F3EF] tabular-nums">
                      {todayHabitStats.completionPercent}%
                    </span>
                    <span className="text-xs text-[#29242A]/65 dark:text-[#F7F3EF]/70 tabular-nums">
                      {todayHabitStats.scheduledTodayCount > 0
                        ? `${todayHabitStats.completedTodayCount} dari ${todayHabitStats.scheduledTodayCount} terjadwal hari ini`
                        : `${todayHabitStats.totalActive} kebiasaan aktif (tidak ada jadwal hari ini)`}
                    </span>
                  </div>
                  <AnimatedProgressBar
                    value={todayHabitStats.completionPercent}
                    label="Progres kebiasaan hari ini"
                  />
                </div>
              ) : (
                <div className="space-y-2 py-1">
                  <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
                    Belum ada kebiasaan tercatat
                  </p>
                  <p className="text-xs leading-relaxed text-[#29242A]/65 dark:text-[#F7F3EF]/70">
                    Mulai bangun rutinitas harian Anda melalui{' '}
                    <Link
                      to="/growth/habits"
                      className="font-medium text-[#783B4B] dark:text-[#F7F3EF] hover:underline underline-offset-4"
                    >
                      Habit Tracker
                    </Link>
                    .
                  </p>
                </div>
              )}
            </div>

            <div className="border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12 pt-3 flex items-center justify-between text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/70">
              <span>Pengingat aktif</span>
              <Link
                to="/planner/reminders"
                className="font-semibold text-[#783B4B] dark:text-[#F7F3EF] tabular-nums hover:underline"
              >
                {todayStats.reminderCount} pengingat
              </Link>
            </div>
          </Card>
        </section>

        {/* Main 2-Column Content Grid: Daily Task Summary + Upcoming Schedule & Active Goals */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Daily Task Summary */}
          <Card className="lg:col-span-7 p-0 overflow-hidden">
            <div className="flex items-center justify-between gap-4 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF]/85" aria-hidden="true" />
                <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                  Ringkasan Tugas Harian
                </h2>
              </div>
              <Link
                to="/planner/tasks"
                className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF] hover:underline underline-offset-4 whitespace-nowrap"
              >
                Lihat semua
              </Link>
            </div>

            {loading ? (
              <div className="p-6 space-y-3">
                <SkeletonBlock className="h-12 w-full" />
                <SkeletonBlock className="h-12 w-full" />
                <SkeletonBlock className="h-12 w-full" />
              </div>
            ) : todayTasks.length > 0 ? (
              <div className="divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12">
                {todayTasks.map((task) => {
                  const isDone = task.status === 'completed';
                  return (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-3 px-6 py-3 hover:bg-[#F7F3EF]/60 dark:hover:bg-[#F7F3EF]/5 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AnimatedCheckbox
                          checked={isDone}
                          onChange={() => handleToggleTask(task.id)}
                          label={`Ubah status ${task.title}`}
                        />
                        <div className="min-w-0">
                          <p
                            className={[
                              'text-sm font-medium truncate',
                              isDone
                                ? 'line-through text-[#29242A]/45 dark:text-[#F7F3EF]/45'
                                : 'text-[#29242A] dark:text-[#F7F3EF]',
                            ].join(' ')}
                          >
                            {task.title}
                          </p>
                          <p className="text-xs text-[#29242A]/55 dark:text-[#F7F3EF]/60 tabular-nums">
                            {task.dueDate === todayStr
                              ? 'Hari ini'
                              : formatShortIndonesianDate(task.dueDate)}
                            {task.scheduledTime
                              ? ` · ${formatTimePreference(task.scheduledTime, timeFormat)}`
                              : ''}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
                  Belum ada tugas untuk hari ini
                </p>
                <p className="text-xs text-[#29242A]/65 dark:text-[#F7F3EF]/70 max-w-sm mx-auto leading-relaxed">
                  Buat tugas pertama Anda untuk mulai melihat progres harian langsung dari Firestore.
                </p>
                <Button variant="primary" onClick={() => setQuickTaskOpen(true)}>
                  <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
                  Tambah Tugas Pertama
                </Button>
              </div>
            )}
          </Card>

          {/* Right Column: Upcoming Schedule + Active Goals */}
          <div className="lg:col-span-5 space-y-6">
            {/* Upcoming Schedule */}
            <Card className="p-0 overflow-hidden">
              <div className="flex items-center justify-between gap-4 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 px-6 py-4">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF]/85" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                    Jadwal Mendatang
                  </h2>
                </div>
                <Link
                  to="/planner/schedule"
                  className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF] hover:underline underline-offset-4"
                >
                  Schedule
                </Link>
              </div>

              {loading ? (
                <div className="p-5 space-y-3">
                  <SkeletonBlock className="h-11 w-full" />
                  <SkeletonBlock className="h-11 w-full" />
                </div>
              ) : upcomingSchedule.length > 0 ? (
                <div className="divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12">
                  {upcomingSchedule.map((item) => (
                    <Link
                      key={item.id}
                      to="/planner/schedule"
                      className="flex items-center justify-between gap-3 px-6 py-3.5 hover:bg-[#F7F3EF]/60 dark:hover:bg-[#F7F3EF]/5 transition-colors"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF] truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-[#29242A]/58 dark:text-[#F7F3EF]/62 tabular-nums">
                          {item.dueDate === todayStr
                            ? 'Hari ini'
                            : formatShortIndonesianDate(item.dueDate)}
                          {item.durationMinutes > 0 ? ` · ${item.durationMinutes} mnt` : ''}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[#783B4B] dark:text-[#F7F3EF] tabular-nums shrink-0">
                        {item.scheduledTime
                          ? formatTimePreference(item.scheduledTime, timeFormat)
                          : 'Terjadwal'}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="p-6 space-y-2">
                  <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
                    Belum ada jadwal mendatang
                  </p>
                  <p className="text-xs text-[#29242A]/65 dark:text-[#F7F3EF]/70 leading-relaxed">
                    Tambahkan tanggal dan jam mulai pada tugas untuk menampilkannya di lini waktu.
                  </p>
                </div>
              )}
            </Card>

            {/* Active Goals */}
            <Card>
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF]/85" aria-hidden="true" />
                    <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                      Tujuan Aktif
                    </h2>
                  </div>
                  <Link
                    to="/growth/goals"
                    className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF] hover:underline underline-offset-4"
                  >
                    Goals
                  </Link>
                </div>

                {growthLoading ? (
                  <div className="space-y-3">
                    <SkeletonBlock className="h-10 w-full" />
                    <SkeletonBlock className="h-10 w-full" />
                  </div>
                ) : activeGoals.length > 0 ? (
                  <ul className="divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12">
                    {activeGoals.slice(0, 4).map((goal) => {
                      const goalMilestones = milestones.filter((m) => m.goalId === goal.id);
                      const completedMilestones = goalMilestones.filter(
                        (m) => m.status === 'completed'
                      ).length;
                      const goalPercent =
                        goalMilestones.length > 0
                          ? Math.round((completedMilestones / goalMilestones.length) * 100)
                          : 0;

                      return (
                        <li key={goal.id} className="py-3 first:pt-0 last:pb-0">
                          <Link
                            to={`/growth/goals/${goal.id}`}
                            className="block space-y-1.5 group"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF] group-hover:text-[#783B4B] dark:group-hover:text-[#F7F3EF]/80 transition-colors truncate">
                                {goal.title}
                              </p>
                              <span className="text-xs font-semibold text-[#783B4B] dark:text-[#F7F3EF] tabular-nums shrink-0">
                                {goalMilestones.length > 0 ? `${goalPercent}%` : 'Aktif'}
                              </span>
                            </div>
                            {goalMilestones.length > 0 ? (
                              <AnimatedProgressBar
                                value={goalPercent}
                                label={`Progres ${goal.title}`}
                              />
                            ) : goal.targetDate ? (
                              <p className="text-xs text-[#29242A]/60 dark:text-[#F7F3EF]/62 tabular-nums">
                                Target {formatShortIndonesianDate(goal.targetDate)}
                              </p>
                            ) : null}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
                      Belum ada tujuan aktif
                    </p>
                    <p className="text-xs text-[#29242A]/65 dark:text-[#F7F3EF]/70 leading-relaxed">
                      Tetapkan target dan milestone terukur melalui halaman{' '}
                      <Link
                        to="/growth/goals"
                        className="font-medium text-[#783B4B] dark:text-[#F7F3EF] hover:underline underline-offset-4"
                      >
                        Goals
                      </Link>
                      .
                    </p>
                  </div>
                )}

                <div className="border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12 pt-3 flex items-center justify-between text-xs text-[#29242A]/55 dark:text-[#F7F3EF]/65">
                  <Link
                    to="/insights"
                    className="inline-flex items-center gap-1.5 hover:text-[#783B4B] dark:hover:text-[#F7F3EF] transition-colors"
                  >
                    <CalendarDays className="h-3.5 w-3.5 text-[#783B4B] dark:text-[#F7F3EF]/85" aria-hidden="true" />
                    <span>Lihat analisis produktivitas di Insights</span>
                  </Link>
                </div>
              </div>
            </Card>
          </div>
        </section>
      </div>

      <TaskFormModal
        open={quickTaskOpen}
        onClose={() => setQuickTaskOpen(false)}
        onSubmit={handleCreateQuickTask}
      />
    </AppShell>
  );
}
