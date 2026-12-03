import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  Clock,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { ActivityFormModal } from '@/src/components/health/ActivityFormModal';
import { HealthLayout } from '@/src/components/health/HealthLayout';
import { SkeletonBlock } from '@/src/components/feedback/Skeleton';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Modal } from '@/src/components/ui/Modal';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import {
  createActivity,
  deleteActivity,
  updateActivity,
} from '@/src/services/activityService';
import type { ActivityFormValues, ActivityLog } from '@/src/types/health';
import { getTodayDateString } from '@/src/utils/date';
import { parseDateString } from '@/src/utils/habits';
import {
  formatDurationHoursMinutes,
  getRollingDaysWindow,
} from '@/src/utils/health';

type ActivityPeriodFilter = 'all' | 'weekly' | 'today';

export function ActivityTrackerPage() {
  const { user } = useAuth();
  const { activities, healthLoading, dataError } = useWorkspaceData();
  const { showToast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const todayStr = getTodayDateString();
  const weekDays = useMemo(() => getRollingDaysWindow(7, todayStr), [todayStr]);
  const weekDateSet = useMemo(() => new Set(weekDays.map((d) => d.dateStr)), [weekDays]);

  const [periodFilter, setPeriodFilter] = useState<ActivityPeriodFilter>('all');
  const [selectedDayFilter, setSelectedDayFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<ActivityLog | null>(null);
  const [activityToDelete, setActivityToDelete] = useState<ActivityLog | null>(null);
  const [deleting, setDeleting] = useState(false);

  const summary = useMemo(() => {
    let totalMinutesAll = 0;
    let totalMinutesToday = 0;
    let countToday = 0;
    let totalMinutesWeek = 0;
    let countWeek = 0;
    const minutesByDay = new Map<string, number>();

    for (const item of activities) {
      totalMinutesAll += item.durationMinutes;
      if (item.date === todayStr) {
        totalMinutesToday += item.durationMinutes;
        countToday += 1;
      }
      if (weekDateSet.has(item.date)) {
        totalMinutesWeek += item.durationMinutes;
        countWeek += 1;
        minutesByDay.set(item.date, (minutesByDay.get(item.date) ?? 0) + item.durationMinutes);
      }
    }

    const maxDayMinutes = Math.max(
      30,
      ...weekDays.map((d) => minutesByDay.get(d.dateStr) ?? 0)
    );

    return {
      totalCountAll: activities.length,
      totalMinutesAll,
      totalMinutesToday,
      countToday,
      totalMinutesWeek,
      countWeek,
      minutesByDay,
      maxDayMinutes,
    };
  }, [activities, todayStr, weekDateSet, weekDays]);

  const filteredActivities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activities.filter((item) => {
      if (selectedDayFilter && item.date !== selectedDayFilter) return false;
      if (!selectedDayFilter) {
        if (periodFilter === 'today' && item.date !== todayStr) return false;
        if (periodFilter === 'weekly' && !weekDateSet.has(item.date)) return false;
      }
      if (q) {
        const inType = item.activityType.toLowerCase().includes(q);
        const inNotes = item.notes.toLowerCase().includes(q);
        if (!inType && !inNotes) return false;
      }
      return true;
    });
  }, [activities, periodFilter, selectedDayFilter, searchQuery, todayStr, weekDateSet]);

  const filteredTotalMinutes = useMemo(
    () => filteredActivities.reduce((acc, item) => acc + item.durationMinutes, 0),
    [filteredActivities]
  );

  const openCreateModal = () => {
    setEditingActivity(null);
    setFormOpen(true);
  };

  const openEditModal = (item: ActivityLog) => {
    setEditingActivity(item);
    setFormOpen(true);
  };

  const handleSubmitForm = async (values: ActivityFormValues) => {
    if (!user) return;
    try {
      if (editingActivity) {
        await updateActivity(user.uid, editingActivity.id, values);
        showToast({
          type: 'success',
          title: 'Aktivitas diperbarui',
          description: `${values.activityType.trim()} (${values.durationMinutes} mnt) tersimpan.`,
        });
      } else {
        await createActivity(user.uid, values);
        showToast({
          type: 'success',
          title: 'Aktivitas dicatat',
          description: `${values.activityType.trim()} (${values.durationMinutes} mnt) ditambahkan.`,
        });
      }
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menyimpan aktivitas',
        description: error instanceof Error ? error.message : 'Periksa koneksi Anda.',
      });
      throw error;
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !activityToDelete) return;
    setDeleting(true);
    try {
      await deleteActivity(user.uid, activityToDelete.id);
      showToast({
        type: 'info',
        title: 'Catatan aktivitas dihapus',
        description: `${activityToDelete.activityType} telah dihapus.`,
      });
      setActivityToDelete(null);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menghapus aktivitas',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <HealthLayout actionLabel="Catat Aktivitas" onAction={openCreateModal}>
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

        {/* Daily & Weekly Activity Summary */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <Card tone="charcoal" className="lg:col-span-5 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[#F7F3EF]/72">
                  Total Durasi Aktivitas
                </p>
                <Activity className="h-4 w-4 text-[#F7F3EF]/80" aria-hidden="true" />
              </div>

              <div className="space-y-1">
                <p className="text-3xl font-semibold tracking-tight text-[#F7F3EF] tabular-nums">
                  {formatDurationHoursMinutes(summary.totalMinutesAll)}
                </p>
                <p className="text-xs text-[#F7F3EF]/68 tabular-nums">
                  {summary.totalCountAll} aktivitas tercatat ({summary.totalMinutesAll} menit)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-[#F7F3EF]/14 pt-4">
              <div className="space-y-0.5 tabular-nums">
                <p className="text-xs text-[#F7F3EF]/62">Hari Ini</p>
                <p className="text-lg font-semibold text-[#F7F3EF]">
                  {formatDurationHoursMinutes(summary.totalMinutesToday)}
                </p>
                <p className="text-[11px] text-[#F7F3EF]/60">
                  {summary.countToday} aktivitas
                </p>
              </div>

              <div className="space-y-0.5 tabular-nums">
                <p className="text-xs text-[#F7F3EF]/62">7 Hari Terakhir</p>
                <p className="text-lg font-semibold text-[#F7F3EF]">
                  {formatDurationHoursMinutes(summary.totalMinutesWeek)}
                </p>
                <p className="text-[11px] text-[#F7F3EF]/60">
                  {summary.countWeek} aktivitas
                </p>
              </div>
            </div>
          </Card>

          <Card className="lg:col-span-7 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                  Ringkasan Mingguan (7 Hari Terakhir)
                </h2>
                <p className="text-xs text-[#29242A]/60 dark:text-[#F7F3EF]/60">
                  Ketuk batang hari untuk memfilter catatan aktivitas pada tanggal tersebut.
                </p>
              </div>
              {selectedDayFilter && (
                <button
                  type="button"
                  onClick={() => setSelectedDayFilter('')}
                  className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF] hover:underline shrink-0"
                >
                  Semua hari
                </button>
              )}
            </div>

            <div className="grid grid-cols-7 gap-2 items-end pt-2">
              {weekDays.map((day) => {
                const mins = summary.minutesByDay.get(day.dateStr) ?? 0;
                const heightPct =
                  mins > 0 ? Math.max(12, Math.round((mins / summary.maxDayMinutes) * 100)) : 6;
                const isSelected = selectedDayFilter === day.dateStr;

                return (
                  <button
                    key={day.dateStr}
                    type="button"
                    onClick={() =>
                      setSelectedDayFilter((prev) =>
                        prev === day.dateStr ? '' : day.dateStr
                      )
                    }
                    className="flex flex-col items-center gap-1.5 group"
                    aria-label={`${day.shortLabel} ${day.dayNum}: ${mins} menit`}
                  >
                    <span className="text-[10px] font-medium text-[#29242A]/65 dark:text-[#F7F3EF]/65 tabular-nums h-4">
                      {mins > 0 ? `${mins}m` : '–'}
                    </span>

                    <div className="w-full h-24 rounded-xl bg-[#F7F3EF] dark:bg-[#231E24] border border-[#29242A]/10 dark:border-[#F7F3EF]/12 p-1 flex items-end">
                      <motion.div
                        initial={false}
                        animate={{ height: `${heightPct}%` }}
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { duration: 0.35, ease: [0.16, 1, 0.3, 1] }
                        }
                        className={[
                          'w-full rounded-lg transition-colors',
                          mins === 0
                            ? 'bg-[#29242A]/12 dark:bg-[#F7F3EF]/12'
                            : isSelected
                              ? 'bg-[#29242A] dark:bg-[#F7F3EF]'
                              : 'bg-[#783B4B] group-hover:bg-[#66313F]',
                        ].join(' ')}
                      />
                    </div>

                    <span
                      className={[
                        'text-[11px] font-medium tabular-nums',
                        isSelected
                          ? 'text-[#783B4B] dark:text-[#F7F3EF] font-semibold'
                          : 'text-[#29242A]/70 dark:text-[#F7F3EF]/70',
                      ].join(' ')}
                    >
                      {day.shortLabel} {day.dayNum}
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>
        </section>

        {/* Filter & Search Bar */}
        <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-1 self-start">
            {(
              [
                { key: 'all', label: 'Semua' },
                { key: 'weekly', label: 'Minggu Ini' },
                { key: 'today', label: 'Hari Ini' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setSelectedDayFilter('');
                  setPeriodFilter(tab.key);
                }}
                className={[
                  'rounded-lg px-3.5 py-2 min-h-[38px] text-xs font-medium transition-colors',
                  !selectedDayFilter && periodFilter === tab.key
                    ? 'bg-[#783B4B] text-[#F7F3EF]'
                    : 'text-[#29242A]/75 dark:text-[#F7F3EF]/75 hover:text-[#29242A] dark:hover:text-[#F7F3EF]',
                ].join(' ')}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 flex-1 sm:max-w-md justify-end">
            <div className="relative flex-1">
              <Search
                className="h-4 w-4 text-[#29242A]/45 dark:text-[#F7F3EF]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari jenis aktivitas atau catatan..."
                aria-label="Cari aktivitas"
                className="w-full min-h-[44px] rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/16 bg-white dark:bg-[#221D23] pl-10 pr-4 py-2 text-sm text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/42 dark:placeholder:text-[#F7F3EF]/42 focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/50 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/20"
              />
            </div>

            {filteredActivities.length > 0 && (
              <span className="hidden md:inline text-xs font-medium text-[#29242A]/65 dark:text-[#F7F3EF]/65 tabular-nums whitespace-nowrap">
                Total: {formatDurationHoursMinutes(filteredTotalMinutes)}
              </span>
            )}
          </div>
        </section>

        {/* Activity List */}
        {healthLoading ? (
          <div className="space-y-3">
            <SkeletonBlock className="h-24 w-full" />
            <SkeletonBlock className="h-24 w-full" />
          </div>
        ) : activities.length === 0 ? (
          <Card className="p-10 text-center space-y-4">
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                Belum ada catatan aktivitas harian
              </h2>
              <p className="text-sm text-[#29242A]/65 dark:text-[#F7F3EF]/65 leading-relaxed">
                Catat aktivitas fisik harian seperti jalan kaki, lari, bersepeda, atau aktivitas
                aktif lainnya untuk memantau total durasi gerak Anda.
              </p>
            </div>
            <Button variant="primary" onClick={openCreateModal}>
              <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
              Catat Aktivitas Pertama
            </Button>
          </Card>
        ) : filteredActivities.length === 0 ? (
          <Card className="p-8 text-center space-y-3">
            <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
              Tidak ada catatan aktivitas untuk filter saat ini
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setPeriodFilter('all');
                setSelectedDayFilter('');
                setSearchQuery('');
              }}
            >
              Tampilkan Semua Aktivitas
            </Button>
          </Card>
        ) : (
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {filteredActivities.map((item) => {
                const dateLabel =
                  item.date === todayStr
                    ? 'Hari ini'
                    : new Intl.DateTimeFormat('id-ID', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      }).format(parseDateString(item.date));

                return (
                  <motion.div
                    key={item.id}
                    layout={!prefersReducedMotion}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <Card className="p-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="min-w-0 space-y-1">
                          <h3 className="text-base font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF]">
                            {item.activityType}
                          </h3>
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/65 tabular-nums">
                            <span>{dateLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-semibold text-[#783B4B] dark:text-[#F7F3EF]">
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              {formatDurationHoursMinutes(item.durationMinutes)}
                            </span>
                          </div>
                          {item.notes && (
                            <p className="text-xs text-[#29242A]/70 dark:text-[#F7F3EF]/70 leading-relaxed pt-1">
                              {item.notes}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-end gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            aria-label={`Edit ${item.activityType}`}
                            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#29242A]/65 dark:text-[#F7F3EF]/65 hover:bg-[#29242A]/6 dark:hover:bg-[#F7F3EF]/10 hover:text-[#29242A] dark:hover:text-[#F7F3EF] transition-colors"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setActivityToDelete(item)}
                            aria-label={`Hapus ${item.activityType}`}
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

      <ActivityFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmitForm}
        initialActivity={editingActivity}
        defaultDate={selectedDayFilter || todayStr}
      />

      <Modal
        open={Boolean(activityToDelete)}
        onClose={() => !deleting && setActivityToDelete(null)}
        title="Hapus Catatan Aktivitas?"
        description={
          activityToDelete
            ? `Catatan "${activityToDelete.activityType}" (${activityToDelete.durationMinutes} mnt) akan dihapus permanen.`
            : undefined
        }
      >
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <Button
            variant="outline"
            onClick={() => setActivityToDelete(null)}
            disabled={deleting}
          >
            Batal
          </Button>
          <Button variant="primary" loading={deleting} onClick={handleConfirmDelete}>
            Hapus Aktivitas
          </Button>
        </div>
      </Modal>
    </HealthLayout>
  );
}
