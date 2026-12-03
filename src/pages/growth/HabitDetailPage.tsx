import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Pencil,
  Trash2,
  Trophy,
} from 'lucide-react';
import { GrowthLayout } from '@/src/components/growth/GrowthLayout';
import { HabitFormModal } from '@/src/components/growth/HabitFormModal';
import { AnimatedProgressBar } from '@/src/components/planner/AnimatedProgressBar';
import { SkeletonBlock } from '@/src/components/feedback/Skeleton';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Modal } from '@/src/components/ui/Modal';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import {
  deleteHabit,
  toggleHabitCompletion,
  updateHabit,
} from '@/src/services/habitService';
import type { HabitFormValues } from '@/src/types/growth';
import {
  getMonthGridDays,
  getTodayDateString,
  getWeekdayHeaders,
} from '@/src/utils/date';
import {
  calculateHabitStreaks,
  calculateMonthlyHabitStats,
  formatHabitScheduleLabel,
  getRecentDaysList,
  isHabitScheduledOnDate,
} from '@/src/utils/habits';

export function HabitDetailPage() {
  const { habitId } = useParams<{ habitId: string }>();
  const navigate = useNavigate();
  const { user, userAccount } = useAuth();
  const { habits, habitLogs, growthLoading } = useWorkspaceData();
  const { showToast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const weekStartsOn = userAccount?.preferences?.weekStartsOn ?? 'monday';
  const todayStr = getTodayDateString();
  const now = new Date();

  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [togglingDate, setTogglingDate] = useState<string | null>(null);

  const habit = useMemo(
    () => habits.find((h) => h.id === habitId) ?? null,
    [habits, habitId]
  );

  const completedDates = useMemo(() => {
    const set = new Set<string>();
    if (!habitId) return set;
    for (const log of habitLogs) {
      if (log.habitId === habitId) set.add(log.date);
    }
    return set;
  }, [habitLogs, habitId]);

  const recentDays = useMemo(() => getRecentDaysList(7), []);
  const weekdayHeaders = useMemo(() => getWeekdayHeaders(weekStartsOn), [weekStartsOn]);
  const monthCells = useMemo(
    () => getMonthGridDays(viewYear, viewMonth, weekStartsOn),
    [viewYear, viewMonth, weekStartsOn]
  );

  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('id-ID', {
        month: 'long',
        year: 'numeric',
      }).format(new Date(viewYear, viewMonth, 1)),
    [viewYear, viewMonth]
  );

  const streaks = useMemo(
    () =>
      habit
        ? calculateHabitStreaks(habit, completedDates, todayStr)
        : { currentStreak: 0, longestStreak: 0, totalCompletions: 0 },
    [habit, completedDates, todayStr]
  );

  const monthlyStats = useMemo(
    () =>
      habit
        ? calculateMonthlyHabitStats(habit, completedDates, viewYear, viewMonth)
        : { scheduledCount: 0, completedCount: 0, ratePercent: 0 },
    [habit, completedDates, viewYear, viewMonth]
  );

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleToggleDate = async (dateStr: string) => {
    if (!user || !habit || togglingDate) return;
    if (dateStr > todayStr) return;
    setTogglingDate(dateStr);
    try {
      await toggleHabitCompletion(user.uid, habit, dateStr, completedDates.has(dateStr));
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal memperbarui log kebiasaan',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setTogglingDate(null);
    }
  };

  const handleUpdateHabit = async (values: HabitFormValues) => {
    if (!user || !habit) return;
    try {
      await updateHabit(user.uid, habit.id, values);
      showToast({
        type: 'success',
        title: 'Kebiasaan diperbarui',
        description: `"${values.title.trim()}" berhasil disimpan.`,
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menyimpan perubahan',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
      throw error;
    }
  };

  const handleDeleteHabit = async () => {
    if (!user || !habit) return;
    setDeleting(true);
    try {
      const relatedLogs = habitLogs.filter((l) => l.habitId === habit.id);
      await deleteHabit(user.uid, habit.id, relatedLogs);
      showToast({
        type: 'info',
        title: 'Kebiasaan dihapus',
        description: `"${habit.title}" telah dihapus.`,
      });
      navigate('/growth/habits', { replace: true });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menghapus kebiasaan',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
      setDeleting(false);
    }
  };

  if (growthLoading) {
    return (
      <GrowthLayout>
        <div className="space-y-4">
          <SkeletonBlock className="h-24 w-full" />
          <SkeletonBlock className="h-64 w-full" />
        </div>
      </GrowthLayout>
    );
  }

  if (!habit) {
    return (
      <GrowthLayout>
        <Card className="p-8 text-center space-y-4">
          <p className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
            Kebiasaan tidak ditemukan
          </p>
          <p className="text-sm text-[#29242A]/65 dark:text-[#F7F3EF]/65">
            Kebiasaan mungkin sudah dihapus atau tautan tidak valid.
          </p>
          <Link to="/growth/habits">
            <Button variant="primary">Kembali ke Habit Tracker</Button>
          </Link>
        </Card>
      </GrowthLayout>
    );
  }

  const isDoneToday = completedDates.has(todayStr);

  return (
    <GrowthLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/growth/habits"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#29242A]/75 dark:text-[#F7F3EF]/75 hover:text-[#783B4B] dark:hover:text-[#F7F3EF] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali ke Habit Tracker</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={isDoneToday ? 'outline' : 'primary'}
              onClick={() => handleToggleDate(todayStr)}
              disabled={togglingDate === todayStr}
            >
              <CheckCircle2 className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
              {isDoneToday ? 'Selesai Hari Ini' : 'Tandai Selesai Hari Ini'}
            </Button>
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
              Edit
            </Button>
            <Button variant="ghost" onClick={() => setDeleteOpen(true)}>
              <Trash2
                className="h-4 w-4 inline mr-1.5 text-[#783B4B] dark:text-[#F7F3EF]"
                aria-hidden="true"
              />
              <span className="text-[#783B4B] dark:text-[#F7F3EF]">Hapus</span>
            </Button>
          </div>
        </div>

        {/* Habit Header + Description */}
        <Card className="p-6 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
            <span>{habit.category}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#29242A]/65 dark:text-[#F7F3EF]/65">
              {formatHabitScheduleLabel(habit)}
            </span>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF]">
            {habit.title}
          </h2>
          {habit.description && (
            <p className="text-sm text-[#29242A]/72 dark:text-[#F7F3EF]/72 leading-relaxed">
              {habit.description}
            </p>
          )}
        </Card>

        {/* Stats Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-5 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-[#29242A]/65 dark:text-[#F7F3EF]/65">
              <span>Streak Saat Ini</span>
              <Flame className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF]" aria-hidden="true" />
            </div>
            <div className="flex items-baseline gap-2">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={streaks.currentStreak}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: 6 }}
                  transition={{ duration: 0.18 }}
                  className="text-3xl font-semibold text-[#29242A] dark:text-[#F7F3EF] tabular-nums"
                >
                  {streaks.currentStreak}
                </motion.span>
              </AnimatePresence>
              <span className="text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/62">hari</span>
            </div>
          </Card>

          <Card className="p-5 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-[#29242A]/65 dark:text-[#F7F3EF]/65">
              <span>Streak Terpanjang</span>
              <Trophy className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF]" aria-hidden="true" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-semibold text-[#29242A] dark:text-[#F7F3EF] tabular-nums">
                {streaks.longestStreak}
              </span>
              <span className="text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/62">hari</span>
            </div>
          </Card>

          <Card className="p-5 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-[#29242A]/65 dark:text-[#F7F3EF]/65">
              <span>Konsistensi Bulan Ini</span>
              <Calendar className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF]" aria-hidden="true" />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-3xl font-semibold text-[#29242A] dark:text-[#F7F3EF] tabular-nums">
                {monthlyStats.ratePercent}%
              </span>
              <span className="text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/62 tabular-nums">
                {monthlyStats.completedCount}/{monthlyStats.scheduledCount} · total{' '}
                {streaks.totalCompletions}x
              </span>
            </div>
            <AnimatedProgressBar
              value={monthlyStats.ratePercent}
              label="Konsistensi bulanan kebiasaan"
            />
          </Card>
        </section>

        {/* 7-Day Weekly Strip + Monthly Calendar */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Card className="lg:col-span-5 p-6 space-y-4">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                7 Hari Terakhir
              </h3>
              <p className="text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/62">
                Ketuk tanggal untuk menandai atau membatalkan penyelesaian.
              </p>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {recentDays.map((day) => {
                const done = completedDates.has(day.dateStr);
                const scheduled = isHabitScheduledOnDate(habit, day.dateStr);
                return (
                  <button
                    key={day.dateStr}
                    type="button"
                    disabled={togglingDate === day.dateStr}
                    onClick={() => handleToggleDate(day.dateStr)}
                    className={[
                      'flex flex-col items-center justify-center rounded-xl py-3 min-h-[56px] border transition-colors tabular-nums',
                      done
                        ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B]'
                        : day.isToday
                          ? 'bg-white dark:bg-[#231E24] text-[#29242A] dark:text-[#F7F3EF] border-[#783B4B]/60 dark:border-[#F7F3EF]/45'
                          : scheduled
                            ? 'bg-[#F7F3EF] dark:bg-[#231E24] text-[#29242A]/80 dark:text-[#F7F3EF]/80 border-[#29242A]/14 dark:border-[#F7F3EF]/14'
                            : 'bg-transparent text-[#29242A]/40 dark:text-[#F7F3EF]/40 border-[#29242A]/8 dark:border-[#F7F3EF]/10',
                    ].join(' ')}
                  >
                    <span className="text-[11px]">{day.shortDay}</span>
                    <span className="text-sm font-semibold mt-0.5">{day.dayNum}</span>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card className="lg:col-span-7 p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                  Kalender Bulanan
                </h3>
                <p className="text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/62 capitalize">
                  {monthLabel}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  aria-label="Bulan sebelumnya"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/16 bg-white dark:bg-[#221D23] text-[#29242A] dark:text-[#F7F3EF] hover:border-[#29242A]/30 dark:hover:border-[#F7F3EF]/30"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  aria-label="Bulan berikutnya"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/16 bg-white dark:bg-[#221D23] text-[#29242A] dark:text-[#F7F3EF] hover:border-[#29242A]/30 dark:hover:border-[#F7F3EF]/30"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center">
              {weekdayHeaders.map((w) => (
                <div key={w} className="py-1 text-[11px] font-medium text-[#29242A]/55 dark:text-[#F7F3EF]/55">
                  {w}
                </div>
              ))}

              {monthCells.map((cell) => {
                const done = completedDates.has(cell.dateStr);
                const isFuture = cell.dateStr > todayStr;
                const scheduled = isHabitScheduledOnDate(habit, cell.dateStr);

                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    disabled={isFuture || !cell.inCurrentMonth || togglingDate === cell.dateStr}
                    onClick={() => handleToggleDate(cell.dateStr)}
                    aria-label={`${cell.dateStr}: ${done ? 'Selesai' : 'Belum selesai'}`}
                    className={[
                      'h-10 rounded-xl text-xs font-medium tabular-nums border transition-colors',
                      !cell.inCurrentMonth
                        ? 'opacity-25 border-transparent cursor-default'
                        : done
                          ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B]'
                          : isFuture
                            ? 'bg-transparent text-[#29242A]/30 dark:text-[#F7F3EF]/30 border-transparent cursor-not-allowed'
                            : cell.isToday
                              ? 'bg-white dark:bg-[#231E24] text-[#29242A] dark:text-[#F7F3EF] border-[#783B4B] dark:border-[#F7F3EF]/60 font-semibold'
                              : scheduled
                                ? 'bg-[#F7F3EF] dark:bg-[#231E24] text-[#29242A]/80 dark:text-[#F7F3EF]/80 border-[#29242A]/12 dark:border-[#F7F3EF]/14 hover:border-[#783B4B] dark:hover:border-[#F7F3EF]/50'
                                : 'bg-white dark:bg-[#322C33] text-[#29242A]/45 dark:text-[#F7F3EF]/45 border-[#29242A]/8 dark:border-[#F7F3EF]/10 hover:border-[#29242A]/25 dark:hover:border-[#F7F3EF]/25',
                    ].join(' ')}
                  >
                    {cell.dayNumber}
                  </button>
                );
              })}
            </div>
          </Card>
        </section>
      </div>

      <HabitFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdateHabit}
        initialHabit={habit}
      />

      <Modal
        open={deleteOpen}
        onClose={() => !deleting && setDeleteOpen(false)}
        title="Hapus Kebiasaan?"
        description={`Kebiasaan "${habit.title}" beserta seluruh riwayat lognya akan dihapus permanen.`}
      >
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={deleting}>
            Batal
          </Button>
          <Button variant="primary" loading={deleting} onClick={handleDeleteHabit}>
            Hapus Kebiasaan
          </Button>
        </div>
      </Modal>
    </GrowthLayout>
  );
}
