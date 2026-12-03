import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Flame,
  Pencil,
  Plus,
  Search,
  Trash2,
  Trophy,
} from 'lucide-react';
import { GrowthLayout } from '@/src/components/growth/GrowthLayout';
import { HabitFormModal } from '@/src/components/growth/HabitFormModal';
import { AnimatedCheckbox } from '@/src/components/planner/AnimatedCheckbox';
import { AnimatedProgressBar } from '@/src/components/planner/AnimatedProgressBar';
import { SkeletonBlock } from '@/src/components/feedback/Skeleton';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Modal } from '@/src/components/ui/Modal';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import {
  createHabit,
  deleteHabit,
  toggleHabitCompletion,
  updateHabit,
} from '@/src/services/habitService';
import type { Habit, HabitFormValues } from '@/src/types/growth';
import { getTodayDateString } from '@/src/utils/date';
import {
  HABIT_CATEGORIES,
  calculateHabitStreaks,
  calculateMonthlyHabitStats,
  formatHabitScheduleLabel,
  getRecentDaysList,
  isHabitScheduledOnDate,
} from '@/src/utils/habits';

type HabitViewMode = 'weekly' | 'monthly';

export function HabitTrackerPage() {
  const { user } = useAuth();
  const { habits, habitLogs, growthLoading, dataError, todayHabitStats } = useWorkspaceData();
  const { showToast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [onlyScheduledToday, setOnlyScheduledToday] = useState(false);
  const [viewMode, setViewMode] = useState<HabitViewMode>('weekly');

  const now = new Date();
  const [historyYear, setHistoryYear] = useState(now.getFullYear());
  const [historyMonth, setHistoryMonth] = useState(now.getMonth());

  const [formOpen, setFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [habitToDelete, setHabitToDelete] = useState<Habit | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);

  const todayStr = getTodayDateString();
  const recentDays = useMemo(() => getRecentDaysList(7), []);

  const completedMapByHabit = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const log of habitLogs) {
      if (!map.has(log.habitId)) {
        map.set(log.habitId, new Set());
      }
      map.get(log.habitId)!.add(log.date);
    }
    return map;
  }, [habitLogs]);

  const filteredHabits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return habits.filter((h) => {
      if (selectedCategory !== 'all' && h.category !== selectedCategory) return false;
      if (onlyScheduledToday && !isHabitScheduledOnDate(h, todayStr)) return false;
      if (q) {
        const matchTitle = h.title.toLowerCase().includes(q);
        const matchDesc = h.description.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc) return false;
      }
      return true;
    });
  }, [habits, selectedCategory, onlyScheduledToday, searchQuery, todayStr]);

  const habitStatsById = useMemo(() => {
    const map = new Map<
      string,
      {
        currentStreak: number;
        longestStreak: number;
        totalCompletions: number;
        monthlyStats: { scheduledCount: number; completedCount: number; ratePercent: number };
      }
    >();
    for (const habit of habits) {
      const dates = completedMapByHabit.get(habit.id) ?? new Set<string>();
      const streaks = calculateHabitStreaks(habit, dates, todayStr);
      const monthlyStats = calculateMonthlyHabitStats(habit, dates, historyYear, historyMonth);
      map.set(habit.id, { ...streaks, monthlyStats });
    }
    return map;
  }, [habits, completedMapByHabit, todayStr, historyYear, historyMonth]);

  const bestCurrentStreak = useMemo(() => {
    let best = 0;
    for (const st of habitStatsById.values()) {
      if (st.currentStreak > best) best = st.currentStreak;
    }
    return best;
  }, [habitStatsById]);

  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('id-ID', {
        month: 'long',
        year: 'numeric',
      }).format(new Date(historyYear, historyMonth, 1)),
    [historyYear, historyMonth]
  );

  const daysInSelectedMonth = useMemo(() => {
    const totalDays = new Date(historyYear, historyMonth + 1, 0).getDate();
    return Array.from({ length: totalDays }, (_, idx) => {
      const day = idx + 1;
      return {
        day,
        dateStr: getTodayDateString(new Date(historyYear, historyMonth, day)),
      };
    });
  }, [historyYear, historyMonth]);

  const handlePrevMonth = () => {
    if (historyMonth === 0) {
      setHistoryYear((y) => y - 1);
      setHistoryMonth(11);
    } else {
      setHistoryMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (historyMonth === 11) {
      setHistoryYear((y) => y + 1);
      setHistoryMonth(0);
    } else {
      setHistoryMonth((m) => m + 1);
    }
  };

  const openCreateModal = () => {
    setEditingHabit(null);
    setFormOpen(true);
  };

  const openEditModal = (habit: Habit) => {
    setEditingHabit(habit);
    setFormOpen(true);
  };

  const handleSubmitForm = async (values: HabitFormValues) => {
    if (!user) return;
    try {
      if (editingHabit) {
        await updateHabit(user.uid, editingHabit.id, values);
        showToast({
          type: 'success',
          title: 'Kebiasaan diperbarui',
          description: `"${values.title.trim()}" berhasil disimpan.`,
        });
      } else {
        await createHabit(user.uid, values);
        showToast({
          type: 'success',
          title: 'Kebiasaan ditambahkan',
          description: `"${values.title.trim()}" siap dilacak setiap hari.`,
        });
      }
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menyimpan kebiasaan',
        description: error instanceof Error ? error.message : 'Periksa koneksi Anda.',
      });
      throw error;
    }
  };

  const handleToggleDate = async (habit: Habit, dateStr: string) => {
    if (!user) return;
    const key = `${habit.id}_${dateStr}`;
    if (togglingKey === key) return;

    const dates = completedMapByHabit.get(habit.id);
    const currentlyCompleted = Boolean(dates?.has(dateStr));

    setTogglingKey(key);
    try {
      await toggleHabitCompletion(user.uid, habit, dateStr, currentlyCompleted);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal memperbarui log kebiasaan',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setTogglingKey(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !habitToDelete) return;
    setDeleting(true);
    try {
      const relatedLogs = habitLogs.filter((l) => l.habitId === habitToDelete.id);
      await deleteHabit(user.uid, habitToDelete.id, relatedLogs);
      showToast({
        type: 'info',
        title: 'Kebiasaan dihapus',
        description: `"${habitToDelete.title}" beserta riwayat lognya telah dihapus.`,
      });
      setHabitToDelete(null);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menghapus kebiasaan',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <GrowthLayout actionLabel="Kebiasaan Baru" onAction={openCreateModal}>
      <div className="space-y-6">
        {dataError && (
          <div
            role="alert"
            className="rounded-xl border border-[#783B4B]/30 dark:border-[#F7F3EF]/20 bg-[#783B4B]/8 dark:bg-[#783B4B]/28 p-4 text-xs text-[#29242A] dark:text-[#F7F3EF]"
          >
            <p className="font-semibold text-[#783B4B] dark:text-[#F7F3EF]">
              Kendala memuat data Firestore
            </p>
            <p className="mt-1 text-[#29242A]/75 dark:text-[#F7F3EF]/80">{dataError}</p>
          </div>
        )}

        {/* Daily Completion Summary + Streak Strip */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card tone="charcoal" className="lg:col-span-8 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs font-medium text-[#F7F3EF]/72">
                  Progres Kebiasaan Hari Ini
                </p>
                <span className="text-xs text-[#F7F3EF]/72 tabular-nums">
                  {todayHabitStats.completedTodayCount} / {todayHabitStats.scheduledTodayCount}{' '}
                  terjadwal
                </span>
              </div>

              <div className="flex items-baseline gap-3">
                <motion.span
                  key={todayHabitStats.completionPercent}
                  initial={prefersReducedMotion ? false : { opacity: 0.6, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="text-4xl font-semibold tracking-tight text-[#F7F3EF] tabular-nums"
                >
                  {todayHabitStats.completionPercent}%
                </motion.span>
                <span className="text-xs text-[#F7F3EF]/72">
                  {todayHabitStats.scheduledTodayCount === 0
                    ? habits.length > 0
                      ? 'Tidak ada kebiasaan yang dijadwalkan khusus hari ini.'
                      : 'Tambahkan kebiasaan untuk mulai melacak progres harian.'
                    : todayHabitStats.completedTodayCount === todayHabitStats.scheduledTodayCount
                      ? 'Semua kebiasaan terjadwal hari ini selesai.'
                      : 'Centang kebiasaan di bawah untuk memperbarui progres.'}
                </span>
              </div>

              <AnimatedProgressBar
                value={todayHabitStats.completionPercent}
                tone="charcoal"
                label="Persentase penyelesaian kebiasaan hari ini"
              />
            </div>
          </Card>

          <Card className="lg:col-span-4 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#29242A]/65 dark:text-[#F7F3EF]/65">
                Streak Aktif Tertinggi
              </span>
              <Flame className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF]" aria-hidden="true" />
            </div>

            <div className="flex items-baseline gap-2">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={bestCurrentStreak}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: 6 }}
                  transition={{ duration: 0.2 }}
                  className="text-3xl font-semibold text-[#29242A] dark:text-[#F7F3EF] tabular-nums"
                >
                  {bestCurrentStreak}
                </motion.span>
              </AnimatePresence>
              <span className="text-sm text-[#29242A]/68 dark:text-[#F7F3EF]/70">
                hari berturut-turut
              </span>
            </div>

            <p className="text-xs text-[#29242A]/60 dark:text-[#F7F3EF]/60 border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12 pt-3 tabular-nums">
              {habits.length} kebiasaan aktif di akun Anda
            </p>
          </Card>
        </section>

        {/* Filter Bar + View Switcher */}
        <section className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search
                className="h-4 w-4 text-[#29242A]/45 dark:text-[#F7F3EF]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kebiasaan..."
                aria-label="Cari kebiasaan"
                className="w-full min-h-[44px] rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/16 bg-white dark:bg-[#221D23] pl-10 pr-4 py-2 text-sm text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/42 dark:placeholder:text-[#F7F3EF]/42 focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/50 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/20"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setOnlyScheduledToday((prev) => !prev)}
                className={[
                  'rounded-xl px-3.5 py-2 min-h-[44px] text-xs font-medium border transition-colors',
                  onlyScheduledToday
                    ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B]'
                    : 'bg-white dark:bg-[#322C33] text-[#29242A]/80 dark:text-[#F7F3EF]/80 border-[#29242A]/14 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/30 dark:hover:border-[#F7F3EF]/30',
                ].join(' ')}
              >
                Jadwal Hari Ini
              </button>

              <div
                className="inline-flex rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-1"
                role="group"
                aria-label="Mode tampilan riwayat kebiasaan"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('weekly')}
                  className={[
                    'rounded-lg px-3 py-1.5 min-h-[36px] text-xs font-medium transition-colors',
                    viewMode === 'weekly'
                      ? 'bg-[#29242A] dark:bg-[#783B4B] text-[#F7F3EF]'
                      : 'text-[#29242A]/75 dark:text-[#F7F3EF]/75 hover:text-[#29242A] dark:hover:text-[#F7F3EF]',
                  ].join(' ')}
                >
                  7 Hari
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('monthly')}
                  className={[
                    'rounded-lg px-3 py-1.5 min-h-[36px] text-xs font-medium transition-colors',
                    viewMode === 'monthly'
                      ? 'bg-[#29242A] dark:bg-[#783B4B] text-[#F7F3EF]'
                      : 'text-[#29242A]/75 dark:text-[#F7F3EF]/75 hover:text-[#29242A] dark:hover:text-[#F7F3EF]',
                  ].join(' ')}
                >
                  Riwayat Bulanan
                </button>
              </div>
            </div>
          </div>

          {/* Category Filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={[
                'rounded-xl px-3.5 py-2 min-h-[40px] text-xs font-medium border whitespace-nowrap shrink-0 transition-colors',
                selectedCategory === 'all'
                  ? 'bg-[#29242A] dark:bg-[#783B4B] text-[#F7F3EF] border-[#29242A] dark:border-[#783B4B]'
                  : 'bg-white dark:bg-[#322C33] text-[#29242A]/75 dark:text-[#F7F3EF]/75 border-[#29242A]/12 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/28 dark:hover:border-[#F7F3EF]/28',
              ].join(' ')}
            >
              Semua Kategori
            </button>
            {HABIT_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={[
                  'rounded-xl px-3.5 py-2 min-h-[40px] text-xs font-medium border whitespace-nowrap shrink-0 transition-colors',
                  selectedCategory === cat
                    ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B]'
                    : 'bg-white dark:bg-[#322C33] text-[#29242A]/75 dark:text-[#F7F3EF]/75 border-[#29242A]/12 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/28 dark:hover:border-[#F7F3EF]/28',
                ].join(' ')}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {/* Content */}
        {growthLoading ? (
          <div className="space-y-3">
            <SkeletonBlock className="h-28 w-full" />
            <SkeletonBlock className="h-28 w-full" />
            <SkeletonBlock className="h-28 w-full" />
          </div>
        ) : habits.length === 0 ? (
          <Card className="p-10 text-center space-y-4">
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                Belum ada kebiasaan yang dilacak
              </h2>
              <p className="text-sm text-[#29242A]/65 dark:text-[#F7F3EF]/65 leading-relaxed">
                Buat kebiasaan pertama Anda dengan jadwal harian atau hari tertentu untuk mulai
                membangun streak konsistensi.
              </p>
            </div>
            <Button variant="primary" onClick={openCreateModal}>
              <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
              Buat Kebiasaan Pertama
            </Button>
          </Card>
        ) : filteredHabits.length === 0 ? (
          <Card className="p-8 text-center space-y-3">
            <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
              Tidak ada kebiasaan yang cocok dengan filter saat ini
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
                setOnlyScheduledToday(false);
              }}
            >
              Reset Filter
            </Button>
          </Card>
        ) : viewMode === 'weekly' ? (
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {filteredHabits.map((habit) => {
                const completedDates = completedMapByHabit.get(habit.id) ?? new Set<string>();
                const isDoneToday = completedDates.has(todayStr);
                const scheduledToday = isHabitScheduledOnDate(habit, todayStr);
                const stats = habitStatsById.get(habit.id) ?? {
                  currentStreak: 0,
                  longestStreak: 0,
                  totalCompletions: 0,
                  monthlyStats: { scheduledCount: 0, completedCount: 0, ratePercent: 0 },
                };

                return (
                  <motion.div
                    key={habit.id}
                    layout={!prefersReducedMotion}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <Card className="p-5">
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        {/* Left: Checkbox + Habit Identity */}
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <AnimatedCheckbox
                            checked={isDoneToday}
                            disabled={togglingKey === `${habit.id}_${todayStr}`}
                            onChange={() => handleToggleDate(habit, todayStr)}
                            label={`Tandai ${habit.title} selesai hari ini`}
                          />
                          <div className="min-w-0 flex-1 space-y-1 pt-1">
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                              <Link
                                to={`/growth/habits/${habit.id}`}
                                className={[
                                  'text-base font-semibold tracking-tight hover:text-[#783B4B] dark:hover:text-[#F7F3EF]/80 transition-colors truncate',
                                  isDoneToday
                                    ? 'text-[#29242A]/65 dark:text-[#F7F3EF]/65'
                                    : 'text-[#29242A] dark:text-[#F7F3EF]',
                                ].join(' ')}
                              >
                                {habit.title}
                              </Link>
                              {!scheduledToday && (
                                <span className="text-[11px] font-medium text-[#29242A]/50 dark:text-[#F7F3EF]/50">
                                  Tidak terjadwal hari ini
                                </span>
                              )}
                            </div>

                            {habit.description && (
                              <p className="text-xs text-[#29242A]/68 dark:text-[#F7F3EF]/68 line-clamp-1">
                                {habit.description}
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#29242A]/60 dark:text-[#F7F3EF]/65 pt-0.5">
                              <span className="font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                                {habit.category}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{formatHabitScheduleLabel(habit)}</span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Flame
                                  className="h-3.5 w-3.5 text-[#783B4B] dark:text-[#F7F3EF]"
                                  aria-hidden="true"
                                />
                                <AnimatePresence mode="popLayout" initial={false}>
                                  <motion.strong
                                    key={stats.currentStreak}
                                    initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: 4 }}
                                    transition={{ duration: 0.16 }}
                                    className="font-semibold text-[#29242A] dark:text-[#F7F3EF]"
                                  >
                                    {stats.currentStreak}
                                  </motion.strong>
                                </AnimatePresence>{' '}
                                streak
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Trophy
                                  className="h-3.5 w-3.5 text-[#29242A]/55 dark:text-[#F7F3EF]/55"
                                  aria-hidden="true"
                                />
                                Terpanjang {stats.longestStreak}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Right: 7-Day Interactive Strip + Actions */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 lg:shrink-0 border-t border-[#29242A]/8 dark:border-[#F7F3EF]/10 pt-3 lg:border-t-0 lg:pt-0">
                          <div
                            className="flex items-center gap-1.5"
                            role="group"
                            aria-label={`Riwayat 7 hari ${habit.title}`}
                          >
                            {recentDays.map((day) => {
                              const done = completedDates.has(day.dateStr);
                              const scheduled = isHabitScheduledOnDate(habit, day.dateStr);
                              const busy = togglingKey === `${habit.id}_${day.dateStr}`;

                              return (
                                <button
                                  key={day.dateStr}
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleToggleDate(habit, day.dateStr)}
                                  title={`${day.shortDay} ${day.dayNum} (${day.dateStr})`}
                                  aria-label={`${habit.title} pada ${day.shortDay} tanggal ${day.dayNum}: ${
                                    done ? 'Selesai' : 'Belum selesai'
                                  }`}
                                  aria-pressed={done}
                                  className={[
                                    'flex flex-col items-center justify-center rounded-xl w-10 h-11 text-[11px] font-medium transition-colors tabular-nums border',
                                    done
                                      ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B]'
                                      : day.isToday
                                        ? 'bg-white dark:bg-[#231E24] text-[#29242A] dark:text-[#F7F3EF] border-[#783B4B]/60 dark:border-[#F7F3EF]/45 hover:bg-[#783B4B]/8 dark:hover:bg-[#783B4B]/25'
                                        : scheduled
                                          ? 'bg-[#F7F3EF] dark:bg-[#231E24] text-[#29242A]/75 dark:text-[#F7F3EF]/75 border-[#29242A]/14 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/30 dark:hover:border-[#F7F3EF]/30'
                                          : 'bg-transparent text-[#29242A]/38 dark:text-[#F7F3EF]/38 border-transparent hover:border-[#29242A]/15 dark:hover:border-[#F7F3EF]/20',
                                  ].join(' ')}
                                >
                                  <span className="leading-none text-[10px] opacity-80">
                                    {day.shortDay}
                                  </span>
                                  <span className="mt-1 leading-none font-semibold">
                                    {day.dayNum}
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex items-center justify-end gap-1">
                            <Link
                              to={`/growth/habits/${habit.id}`}
                              aria-label={`Detail ${habit.title}`}
                              className="inline-flex h-11 items-center gap-1 rounded-xl px-3 text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF] hover:bg-[#783B4B]/8 dark:hover:bg-[#783B4B]/28 transition-colors"
                            >
                              <span>Detail</span>
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => openEditModal(habit)}
                              aria-label={`Edit ${habit.title}`}
                              className="flex h-11 w-11 items-center justify-center rounded-xl text-[#29242A]/65 dark:text-[#F7F3EF]/65 hover:bg-[#29242A]/6 dark:hover:bg-[#F7F3EF]/10 hover:text-[#29242A] dark:hover:text-[#F7F3EF] transition-colors"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setHabitToDelete(habit)}
                              aria-label={`Hapus ${habit.title}`}
                              className="flex h-11 w-11 items-center justify-center rounded-xl text-[#29242A]/65 dark:text-[#F7F3EF]/65 hover:bg-[#783B4B]/10 dark:hover:bg-[#783B4B]/30 hover:text-[#783B4B] dark:hover:text-[#F7F3EF] transition-colors"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        ) : (
          /* Monthly History Matrix View */
          <Card className="p-5 space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-4">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                  Riwayat Kebiasaan Bulanan
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  aria-label="Bulan sebelumnya"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/16 bg-white dark:bg-[#221D23] text-[#29242A] dark:text-[#F7F3EF] hover:border-[#29242A]/30 dark:hover:border-[#F7F3EF]/30"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="min-w-[140px] text-center text-sm font-semibold text-[#29242A] dark:text-[#F7F3EF] capitalize">
                  {monthLabel}
                </span>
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

            <div className="space-y-4">
              {filteredHabits.map((habit) => {
                const completedDates = completedMapByHabit.get(habit.id) ?? new Set<string>();
                const stats = habitStatsById.get(habit.id);

                return (
                  <div
                    key={habit.id}
                    className="rounded-xl border border-[#29242A]/10 dark:border-[#F7F3EF]/12 bg-[#F7F3EF]/55 dark:bg-[#231E24] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          to={`/growth/habits/${habit.id}`}
                          className="text-sm font-semibold text-[#29242A] dark:text-[#F7F3EF] hover:text-[#783B4B] dark:hover:text-[#F7F3EF]/80 transition-colors"
                        >
                          {habit.title}
                        </Link>
                        <p className="text-xs text-[#29242A]/60 dark:text-[#F7F3EF]/62 tabular-nums">
                          {habit.category} · {stats?.monthlyStats.completedCount ?? 0} dari{' '}
                          {stats?.monthlyStats.scheduledCount ?? 0} hari terjadwal (
                          {stats?.monthlyStats.ratePercent ?? 0}%)
                        </p>
                      </div>

                      <Link
                        to={`/growth/habits/${habit.id}`}
                        className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF] hover:underline"
                      >
                        Buka Kalender Detail
                      </Link>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {daysInSelectedMonth.map((d) => {
                        const done = completedDates.has(d.dateStr);
                        const isFuture = d.dateStr > todayStr;
                        const scheduled = isHabitScheduledOnDate(habit, d.dateStr);

                        return (
                          <button
                            key={d.dateStr}
                            type="button"
                            disabled={isFuture || togglingKey === `${habit.id}_${d.dateStr}`}
                            onClick={() => handleToggleDate(habit, d.dateStr)}
                            title={`${d.dateStr}: ${done ? 'Selesai' : 'Belum selesai'}`}
                            aria-label={`${habit.title} tanggal ${d.day}: ${
                              done ? 'Selesai' : 'Belum selesai'
                            }`}
                            className={[
                              'h-7 w-7 rounded-lg text-[11px] font-medium tabular-nums transition-colors border',
                              done
                                ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B]'
                                : isFuture
                                  ? 'bg-transparent text-[#29242A]/25 dark:text-[#F7F3EF]/25 border-[#29242A]/8 dark:border-[#F7F3EF]/10 cursor-not-allowed'
                                  : scheduled
                                    ? 'bg-white dark:bg-[#322C33] text-[#29242A]/75 dark:text-[#F7F3EF]/80 border-[#29242A]/16 dark:border-[#F7F3EF]/18 hover:border-[#783B4B] dark:hover:border-[#F7F3EF]/50'
                                    : 'bg-transparent text-[#29242A]/35 dark:text-[#F7F3EF]/35 border-transparent hover:border-[#29242A]/16 dark:hover:border-[#F7F3EF]/20',
                            ].join(' ')}
                          >
                            {d.day}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}
      </div>

      <HabitFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmitForm}
        initialHabit={editingHabit}
      />

      <Modal
        open={Boolean(habitToDelete)}
        onClose={() => !deleting && setHabitToDelete(null)}
        title="Hapus Kebiasaan?"
        description={
          habitToDelete
            ? `Kebiasaan "${habitToDelete.title}" beserta seluruh riwayat lognya akan dihapus permanen.`
            : undefined
        }
      >
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <Button
            variant="outline"
            onClick={() => setHabitToDelete(null)}
            disabled={deleting}
          >
            Batal
          </Button>
          <Button variant="primary" loading={deleting} onClick={handleConfirmDelete}>
            Hapus Kebiasaan
          </Button>
        </div>
      </Modal>
    </GrowthLayout>
  );
}
