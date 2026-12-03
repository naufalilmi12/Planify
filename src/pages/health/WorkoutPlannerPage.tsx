import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dumbbell,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { HealthLayout } from '@/src/components/health/HealthLayout';
import { WorkoutFormModal } from '@/src/components/health/WorkoutFormModal';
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
  createWorkout,
  deleteWorkout,
  toggleWorkoutCompletion,
  updateWorkout,
} from '@/src/services/workoutService';
import type { Workout, WorkoutCategory, WorkoutFormValues } from '@/src/types/health';
import {
  formatShortIndonesianDate,
  getMonthGridDays,
  getTodayDateString,
  getWeekdayHeaders,
} from '@/src/utils/date';
import { parseDateString } from '@/src/utils/habits';
import {
  WORKOUT_CATEGORIES,
  formatDurationHoursMinutes,
  getRollingDaysWindow,
} from '@/src/utils/health';

type ViewMode = 'list' | 'calendar';
type StatusFilter = 'all' | 'active' | 'completed';

export function WorkoutPlannerPage() {
  const { user, userAccount } = useAuth();
  const { workouts, healthLoading, dataError } = useWorkspaceData();
  const { showToast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const weekStartsOn = userAccount?.preferences?.weekStartsOn ?? 'monday';
  const todayStr = getTodayDateString();
  const now = new Date();

  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [categoryFilter, setCategoryFilter] = useState<'all' | WorkoutCategory>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Calendar state
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayStr);

  // Modal & Mutation state
  const [formOpen, setFormOpen] = useState(false);
  const [editingWorkout, setEditingWorkout] = useState<Workout | null>(null);
  const [defaultModalDate, setDefaultModalDate] = useState(todayStr);
  const [workoutToDelete, setWorkoutToDelete] = useState<Workout | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const summary = useMemo(() => {
    const completed = workouts.filter((w) => w.status === 'completed');
    const active = workouts.filter((w) => w.status === 'active');
    const completedMinutes = completed.reduce((acc, w) => acc + w.durationMinutes, 0);
    const completionPercent =
      workouts.length > 0 ? Math.round((completed.length / workouts.length) * 100) : 0;

    const weekDays = new Set(getRollingDaysWindow(7, todayStr).map((d) => d.dateStr));
    const weekWorkouts = workouts.filter((w) => weekDays.has(w.date));
    const weekCompletedMinutes = weekWorkouts
      .filter((w) => w.status === 'completed')
      .reduce((acc, w) => acc + w.durationMinutes, 0);

    return {
      total: workouts.length,
      completedCount: completed.length,
      activeCount: active.length,
      completedMinutes,
      completionPercent,
      weekTotalCount: weekWorkouts.length,
      weekCompletedMinutes,
    };
  }, [workouts, todayStr]);

  const filteredWorkouts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return workouts.filter((w) => {
      if (categoryFilter !== 'all' && w.category !== categoryFilter) return false;
      if (statusFilter === 'active' && w.status !== 'active') return false;
      if (statusFilter === 'completed' && w.status !== 'completed') return false;
      if (q) {
        const inTitle = w.title.toLowerCase().includes(q);
        const inNotes = w.notes.toLowerCase().includes(q);
        if (!inTitle && !inNotes) return false;
      }
      return true;
    });
  }, [workouts, categoryFilter, statusFilter, searchQuery]);

  const workoutsByDate = useMemo(() => {
    const map = new Map<string, Workout[]>();
    for (const w of workouts) {
      if (categoryFilter !== 'all' && w.category !== categoryFilter) continue;
      if (!map.has(w.date)) map.set(w.date, []);
      map.get(w.date)!.push(w);
    }
    return map;
  }, [workouts, categoryFilter]);

  const selectedDayWorkouts = useMemo(
    () => workoutsByDate.get(selectedDate) ?? [],
    [workoutsByDate, selectedDate]
  );

  const monthCells = useMemo(
    () => getMonthGridDays(calYear, calMonth, weekStartsOn),
    [calYear, calMonth, weekStartsOn]
  );
  const weekdayHeaders = useMemo(() => getWeekdayHeaders(weekStartsOn), [weekStartsOn]);
  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('id-ID', {
        month: 'long',
        year: 'numeric',
      }).format(new Date(calYear, calMonth, 1)),
    [calYear, calMonth]
  );

  const handlePrevMonth = () => {
    if (calMonth === 0) {
      setCalYear((y) => y - 1);
      setCalMonth(11);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (calMonth === 11) {
      setCalYear((y) => y + 1);
      setCalMonth(0);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const openCreateModal = (dateStr?: string) => {
    setEditingWorkout(null);
    setDefaultModalDate(dateStr || todayStr);
    setFormOpen(true);
  };

  const openEditModal = (workout: Workout) => {
    setEditingWorkout(workout);
    setFormOpen(true);
  };

  const handleSubmitForm = async (values: WorkoutFormValues) => {
    if (!user) return;
    try {
      if (editingWorkout) {
        await updateWorkout(user.uid, editingWorkout.id, values);
        showToast({
          type: 'success',
          title: 'Jadwal latihan diperbarui',
          description: `"${values.title.trim()}" berhasil disimpan.`,
        });
      } else {
        await createWorkout(user.uid, values);
        showToast({
          type: 'success',
          title: 'Jadwal latihan ditambahkan',
          description: `"${values.title.trim()}" terjadwal pada ${formatShortIndonesianDate(values.date)}.`,
        });
      }
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menyimpan jadwal latihan',
        description: error instanceof Error ? error.message : 'Periksa koneksi Anda.',
      });
      throw error;
    }
  };

  const handleToggleWorkout = async (workout: Workout) => {
    if (!user || togglingId === workout.id) return;
    setTogglingId(workout.id);
    try {
      await toggleWorkoutCompletion(user.uid, workout);
      showToast({
        type: workout.status === 'completed' ? 'info' : 'success',
        title:
          workout.status === 'completed' ? 'Latihan dibuka kembali' : 'Latihan selesai',
        description: `${workout.title} (${workout.durationMinutes} mnt)`,
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal memperbarui status latihan',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !workoutToDelete) return;
    setDeleting(true);
    try {
      await deleteWorkout(user.uid, workoutToDelete.id);
      showToast({
        type: 'info',
        title: 'Jadwal latihan dihapus',
        description: `"${workoutToDelete.title}" telah dihapus dari akun Anda.`,
      });
      setWorkoutToDelete(null);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menghapus latihan',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <HealthLayout actionLabel="Jadwal Latihan Baru" onAction={() => openCreateModal()}>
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

        {/* Summary Strip */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <Card tone="charcoal" className="lg:col-span-8 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs font-medium text-[#F7F3EF]/72">
                  Progres Workout Planner
                </p>
                <span className="text-xs text-[#F7F3EF]/72 tabular-nums">
                  {summary.completedCount} selesai · {summary.activeCount} terjadwal
                </span>
              </div>

              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-4xl font-semibold tracking-tight text-[#F7F3EF] tabular-nums">
                  {summary.completionPercent}%
                </span>
                <span className="text-xs text-[#F7F3EF]/72 tabular-nums">
                  Total durasi selesai: {formatDurationHoursMinutes(summary.completedMinutes)}
                </span>
              </div>

              <AnimatedProgressBar
                value={summary.completionPercent}
                tone="charcoal"
                label="Persentase latihan selesai"
              />
            </div>
          </Card>

          <Card className="lg:col-span-4 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#29242A]/65 dark:text-[#F7F3EF]/65">
                7 Hari Terakhir
              </span>
              <Dumbbell className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF]" aria-hidden="true" />
            </div>

            <div className="space-y-1">
              <p className="text-3xl font-semibold text-[#29242A] dark:text-[#F7F3EF] tabular-nums">
                {summary.weekTotalCount}{' '}
                <span className="text-sm font-normal text-[#29242A]/65 dark:text-[#F7F3EF]/65">
                  sesi terjadwal
                </span>
              </p>
              <p className="text-xs text-[#29242A]/65 dark:text-[#F7F3EF]/65 tabular-nums">
                Durasi selesai minggu ini:{' '}
                {formatDurationHoursMinutes(summary.weekCompletedMinutes)}
              </p>
            </div>

            <div className="border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12 pt-3 flex items-center justify-between text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/62">
              <span>Kategori</span>
              <span>Strength · Cardio · Flexibility · Other</span>
            </div>
          </Card>
        </section>

        {/* Controls: View Switcher + Category & Status Filter + Search */}
        <section className="space-y-3">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-1"
                role="group"
                aria-label="Mode tampilan jadwal latihan"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={[
                    'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 min-h-[38px] text-xs font-medium transition-colors',
                    viewMode === 'list'
                      ? 'bg-[#29242A] dark:bg-[#783B4B] text-[#F7F3EF]'
                      : 'text-[#29242A]/75 dark:text-[#F7F3EF]/75 hover:text-[#29242A] dark:hover:text-[#F7F3EF]',
                  ].join(' ')}
                >
                  <List className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Daftar</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('calendar')}
                  className={[
                    'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 min-h-[38px] text-xs font-medium transition-colors',
                    viewMode === 'calendar'
                      ? 'bg-[#29242A] dark:bg-[#783B4B] text-[#F7F3EF]'
                      : 'text-[#29242A]/75 dark:text-[#F7F3EF]/75 hover:text-[#29242A] dark:hover:text-[#F7F3EF]',
                  ].join(' ')}
                >
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Kalender</span>
                </button>
              </div>

              {viewMode === 'list' && (
                <div className="inline-flex rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-1">
                  {(
                    [
                      { key: 'all', label: 'Semua' },
                      { key: 'active', label: 'Terjadwal' },
                      { key: 'completed', label: 'Selesai' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() => setStatusFilter(st.key)}
                      className={[
                        'rounded-lg px-3 py-2 min-h-[38px] text-xs font-medium transition-colors',
                        statusFilter === st.key
                          ? 'bg-[#783B4B] text-[#F7F3EF]'
                          : 'text-[#29242A]/75 dark:text-[#F7F3EF]/75 hover:text-[#29242A] dark:hover:text-[#F7F3EF]',
                      ].join(' ')}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {viewMode === 'list' && (
              <div className="relative flex-1 max-w-sm">
                <Search
                  className="h-4 w-4 text-[#29242A]/45 dark:text-[#F7F3EF]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama atau catatan latihan..."
                  aria-label="Cari jadwal latihan"
                  className="w-full min-h-[44px] rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/16 bg-white dark:bg-[#221D23] pl-10 pr-4 py-2 text-sm text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/42 dark:placeholder:text-[#F7F3EF]/42 focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/50 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/20"
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={[
                'rounded-xl px-3.5 py-2 min-h-[40px] text-xs font-medium border whitespace-nowrap shrink-0 transition-colors',
                categoryFilter === 'all'
                  ? 'bg-[#29242A] dark:bg-[#783B4B] text-[#F7F3EF] border-[#29242A] dark:border-[#783B4B]'
                  : 'bg-white dark:bg-[#322C33] text-[#29242A]/75 dark:text-[#F7F3EF]/75 border-[#29242A]/12 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/28 dark:hover:border-[#F7F3EF]/28',
              ].join(' ')}
            >
              Semua Kategori
            </button>
            {WORKOUT_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={[
                  'rounded-xl px-3.5 py-2 min-h-[40px] text-xs font-medium border whitespace-nowrap shrink-0 transition-colors',
                  categoryFilter === cat
                    ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B]'
                    : 'bg-white dark:bg-[#322C33] text-[#29242A]/75 dark:text-[#F7F3EF]/75 border-[#29242A]/12 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/28 dark:hover:border-[#F7F3EF]/28',
                ].join(' ')}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {/* Main Content */}
        {healthLoading ? (
          <div className="space-y-3">
            <SkeletonBlock className="h-24 w-full" />
            <SkeletonBlock className="h-24 w-full" />
            <SkeletonBlock className="h-24 w-full" />
          </div>
        ) : viewMode === 'calendar' ? (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <Card className="lg:col-span-7 p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF] capitalize">
                  {monthLabel}
                </h2>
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
                  <div
                    key={w}
                    className="py-1 text-[11px] font-medium text-[#29242A]/55 dark:text-[#F7F3EF]/55"
                  >
                    {w}
                  </div>
                ))}

                {monthCells.map((cell) => {
                  const dayItems = workoutsByDate.get(cell.dateStr) ?? [];
                  const isSelected = selectedDate === cell.dateStr;
                  const allDone =
                    dayItems.length > 0 && dayItems.every((w) => w.status === 'completed');

                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      disabled={!cell.inCurrentMonth}
                      onClick={() => setSelectedDate(cell.dateStr)}
                      aria-label={`Pilih tanggal ${cell.dateStr}, ${dayItems.length} latihan`}
                      className={[
                        'relative flex flex-col items-center justify-center h-12 rounded-xl border text-xs tabular-nums transition-colors',
                        !cell.inCurrentMonth
                          ? 'opacity-25 border-transparent cursor-default'
                          : isSelected
                            ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B] font-semibold'
                            : cell.isToday
                              ? 'bg-white dark:bg-[#231E24] text-[#29242A] dark:text-[#F7F3EF] border-[#783B4B] dark:border-[#F7F3EF]/60 font-semibold'
                              : dayItems.length > 0
                                ? 'bg-[#F7F3EF] dark:bg-[#231E24] text-[#29242A] dark:text-[#F7F3EF] border-[#29242A]/16 dark:border-[#F7F3EF]/18 font-medium hover:border-[#783B4B] dark:hover:border-[#F7F3EF]'
                                : 'bg-white dark:bg-[#322C33] text-[#29242A]/70 dark:text-[#F7F3EF]/70 border-[#29242A]/8 dark:border-[#F7F3EF]/10 hover:border-[#29242A]/25 dark:hover:border-[#F7F3EF]/25',
                      ].join(' ')}
                    >
                      <span>{cell.dayNumber}</span>
                      {dayItems.length > 0 && (
                        <span
                          className={[
                            'mt-0.5 text-[10px] leading-none',
                            isSelected
                              ? 'text-[#F7F3EF]/85'
                              : allDone
                                ? 'text-[#29242A]/55 dark:text-[#F7F3EF]/55'
                                : 'text-[#783B4B] dark:text-[#F7F3EF] font-semibold',
                          ].join(' ')}
                        >
                          {dayItems.length}x
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </Card>

            <Card className="lg:col-span-5 p-6 space-y-4">
              <div className="flex items-center justify-between gap-3 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-3">
                <div>
                  <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                    {selectedDate === todayStr
                      ? 'Latihan Hari Ini'
                      : formatShortIndonesianDate(selectedDate)}
                  </h2>
                  <p className="text-xs text-[#29242A]/60 dark:text-[#F7F3EF]/60 tabular-nums">
                    {selectedDayWorkouts.length} jadwal latihan
                  </p>
                </div>

                <Button
                  variant="outline"
                  onClick={() => openCreateModal(selectedDate)}
                >
                  <Plus className="h-3.5 w-3.5 inline mr-1" aria-hidden="true" />
                  Tambah
                </Button>
              </div>

              {selectedDayWorkouts.length === 0 ? (
                <div className="py-6 text-center space-y-3">
                  <p className="text-sm text-[#29242A]/70 dark:text-[#F7F3EF]/70">
                    Belum ada jadwal latihan pada tanggal ini.
                  </p>
                  <Button
                    variant="primary"
                    onClick={() => openCreateModal(selectedDate)}
                  >
                    Jadwalkan Latihan
                  </Button>
                </div>
              ) : (
                <div className="divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12">
                  {selectedDayWorkouts.map((w) => {
                    const done = w.status === 'completed';
                    return (
                      <div key={w.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 min-w-0">
                            <AnimatedCheckbox
                              checked={done}
                              disabled={togglingId === w.id}
                              onChange={() => handleToggleWorkout(w)}
                              label={`Tandai ${w.title} selesai`}
                            />
                            <div className="min-w-0 pt-1">
                              <p
                                className={[
                                  'text-sm font-semibold',
                                  done
                                    ? 'line-through text-[#29242A]/45 dark:text-[#F7F3EF]/45'
                                    : 'text-[#29242A] dark:text-[#F7F3EF]',
                                ].join(' ')}
                              >
                                {w.title}
                              </p>
                              <p className="text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/65 tabular-nums">
                                <span className="text-[#783B4B] dark:text-[#F7F3EF] font-medium">
                                  {w.category}
                                </span>
                                {' · '}
                                {w.durationMinutes} mnt
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditModal(w)}
                              aria-label={`Edit ${w.title}`}
                              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#29242A]/60 dark:text-[#F7F3EF]/65 hover:bg-[#29242A]/6 dark:hover:bg-[#F7F3EF]/10 hover:text-[#29242A] dark:hover:text-[#F7F3EF]"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setWorkoutToDelete(w)}
                              aria-label={`Hapus ${w.title}`}
                              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#29242A]/60 dark:text-[#F7F3EF]/65 hover:bg-[#783B4B]/10 dark:hover:bg-[#783B4B]/30 hover:text-[#783B4B] dark:hover:text-[#F7F3EF]"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        {w.notes && (
                          <p className="pl-11 text-xs text-[#29242A]/68 dark:text-[#F7F3EF]/68 leading-relaxed">
                            {w.notes}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </section>
        ) : workouts.length === 0 ? (
          <Card className="p-10 text-center space-y-4">
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                Belum ada jadwal latihan
              </h2>
              <p className="text-sm text-[#29242A]/65 dark:text-[#F7F3EF]/65 leading-relaxed">
                Buat jadwal latihan pertama Anda (Strength, Cardio, Flexibility, atau Other) untuk
                mulai menjaga ritme kebugaran.
              </p>
            </div>
            <Button variant="primary" onClick={() => openCreateModal()}>
              <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
              Buat Jadwal Latihan Pertama
            </Button>
          </Card>
        ) : filteredWorkouts.length === 0 ? (
          <Card className="p-8 text-center space-y-3">
            <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
              Tidak ada jadwal latihan yang cocok dengan filter ini
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setCategoryFilter('all');
                setStatusFilter('all');
                setSearchQuery('');
              }}
            >
              Reset Filter
            </Button>
          </Card>
        ) : (
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {filteredWorkouts.map((workout) => {
                const isDone = workout.status === 'completed';
                const formattedDate =
                  workout.date === todayStr
                    ? 'Hari ini'
                    : new Intl.DateTimeFormat('id-ID', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      }).format(parseDateString(workout.date));

                return (
                  <motion.div
                    key={workout.id}
                    layout={!prefersReducedMotion}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <Card className="p-5">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <AnimatedCheckbox
                            checked={isDone}
                            disabled={togglingId === workout.id}
                            onChange={() => handleToggleWorkout(workout)}
                            label={`Tandai ${workout.title} selesai`}
                          />
                          <div className="min-w-0 flex-1 space-y-1 pt-1">
                            <h3
                              className={[
                                'text-base font-semibold tracking-tight transition-colors',
                                isDone
                                  ? 'line-through text-[#29242A]/45 dark:text-[#F7F3EF]/45'
                                  : 'text-[#29242A] dark:text-[#F7F3EF]',
                              ].join(' ')}
                            >
                              {workout.title}
                            </h3>

                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/65 tabular-nums">
                              <span className="font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                                {workout.category}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{formattedDate}</span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock
                                  className="h-3.5 w-3.5 text-[#783B4B] dark:text-[#F7F3EF]"
                                  aria-hidden="true"
                                />
                                {workout.durationMinutes} menit
                              </span>
                              {isDone && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-medium text-[#29242A] dark:text-[#F7F3EF]">
                                    Selesai
                                  </span>
                                </>
                              )}
                            </div>

                            {workout.notes && (
                              <p className="text-xs text-[#29242A]/70 dark:text-[#F7F3EF]/70 leading-relaxed pt-1">
                                {workout.notes}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditModal(workout)}
                            aria-label={`Edit ${workout.title}`}
                            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#29242A]/65 dark:text-[#F7F3EF]/65 hover:bg-[#29242A]/6 dark:hover:bg-[#F7F3EF]/10 hover:text-[#29242A] dark:hover:text-[#F7F3EF] transition-colors"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setWorkoutToDelete(workout)}
                            aria-label={`Hapus ${workout.title}`}
                            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#29242A]/65 dark:text-[#F7F3EF]/65 hover:bg-[#783B4B]/10 dark:hover:bg-[#783B4B]/30 hover:text-[#783B4B] dark:hover:text-[#F7F3EF] transition-colors"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      <WorkoutFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmitForm}
        initialWorkout={editingWorkout}
        defaultDate={defaultModalDate}
      />

      <Modal
        open={Boolean(workoutToDelete)}
        onClose={() => !deleting && setWorkoutToDelete(null)}
        title="Hapus Jadwal Latihan?"
        description={
          workoutToDelete
            ? `Jadwal latihan "${workoutToDelete.title}" akan dihapus secara permanen dari akun Anda.`
            : undefined
        }
      >
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <Button
            variant="outline"
            onClick={() => setWorkoutToDelete(null)}
            disabled={deleting}
          >
            Batal
          </Button>
          <Button variant="primary" loading={deleting} onClick={handleConfirmDelete}>
            Hapus Latihan
          </Button>
        </div>
      </Modal>
    </HealthLayout>
  );
}
