import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Clock, Moon, Pencil, Plus, Trash2 } from 'lucide-react';
import { HealthLayout } from '@/src/components/health/HealthLayout';
import { SleepFormModal } from '@/src/components/health/SleepFormModal';
import { AnimatedProgressBar } from '@/src/components/planner/AnimatedProgressBar';
import { SkeletonBlock } from '@/src/components/feedback/Skeleton';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Modal } from '@/src/components/ui/Modal';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import {
  createSleepLog,
  deleteSleepLog,
  updateSleepLog,
} from '@/src/services/sleepService';
import type { SleepFormValues, SleepLog, SleepQuality } from '@/src/types/health';
import { formatTimePreference, getTodayDateString } from '@/src/utils/date';
import { parseDateString } from '@/src/utils/habits';
import {
  SLEEP_QUALITY_OPTIONS,
  formatDurationHoursMinutes,
  getRollingDaysWindow,
  getSleepQualityLabel,
} from '@/src/utils/health';

type SleepPeriodFilter = 'all' | 'weekly' | 'today';

export function SleepTrackerPage() {
  const { user, userAccount } = useAuth();
  const { sleepLogs, healthLoading, dataError } = useWorkspaceData();
  const { showToast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const timeFormat = userAccount?.preferences?.timeFormat ?? '24h';
  const todayStr = getTodayDateString();
  const weekDays = useMemo(() => getRollingDaysWindow(7, todayStr), [todayStr]);
  const weekDateSet = useMemo(() => new Set(weekDays.map((d) => d.dateStr)), [weekDays]);

  const [periodFilter, setPeriodFilter] = useState<SleepPeriodFilter>('all');
  const [qualityFilter, setQualityFilter] = useState<'all' | SleepQuality>('all');
  const [selectedDayFilter, setSelectedDayFilter] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<SleepLog | null>(null);
  const [logToDelete, setLogToDelete] = useState<SleepLog | null>(null);
  const [deleting, setDeleting] = useState(false);

  const summary = useMemo(() => {
    const totalAll = sleepLogs.reduce((acc, s) => acc + s.durationMinutes, 0);
    const avgAllMinutes =
      sleepLogs.length > 0 ? Math.round(totalAll / sleepLogs.length) : 0;

    const weekLogs = sleepLogs.filter((s) => weekDateSet.has(s.date));
    const totalWeek = weekLogs.reduce((acc, s) => acc + s.durationMinutes, 0);
    const avgWeekMinutes =
      weekLogs.length > 0 ? Math.round(totalWeek / weekLogs.length) : 0;

    const minutesByDay = new Map<string, number>();
    for (const item of weekLogs) {
      minutesByDay.set(item.date, (minutesByDay.get(item.date) ?? 0) + item.durationMinutes);
    }

    const latestLog = sleepLogs[0] ?? null;
    const referenceTargetMinutes = 480; // 8 hours reference
    const activeAvg = avgWeekMinutes > 0 ? avgWeekMinutes : avgAllMinutes;
    const targetProgress =
      activeAvg > 0 ? Math.min(100, Math.round((activeAvg / referenceTargetMinutes) * 100)) : 0;

    return {
      totalCount: sleepLogs.length,
      avgAllMinutes,
      avgWeekMinutes,
      weekLogsCount: weekLogs.length,
      latestLog,
      minutesByDay,
      targetProgress,
    };
  }, [sleepLogs, weekDateSet]);

  const filteredLogs = useMemo(() => {
    return sleepLogs.filter((item) => {
      if (selectedDayFilter && item.date !== selectedDayFilter) return false;
      if (!selectedDayFilter) {
        if (periodFilter === 'today' && item.date !== todayStr) return false;
        if (periodFilter === 'weekly' && !weekDateSet.has(item.date)) return false;
      }
      if (qualityFilter !== 'all' && item.quality !== qualityFilter) return false;
      return true;
    });
  }, [sleepLogs, periodFilter, qualityFilter, selectedDayFilter, todayStr, weekDateSet]);

  const openCreateModal = () => {
    setEditingLog(null);
    setFormOpen(true);
  };

  const openEditModal = (item: SleepLog) => {
    setEditingLog(item);
    setFormOpen(true);
  };

  const handleSubmitForm = async (values: SleepFormValues) => {
    if (!user) return;
    try {
      if (editingLog) {
        await updateSleepLog(user.uid, editingLog.id, values);
        showToast({
          type: 'success',
          title: 'Catatan tidur diperbarui',
          description: `Tidur ${values.bedTime} – ${values.wakeTime} berhasil disimpan.`,
        });
      } else {
        await createSleepLog(user.uid, values);
        showToast({
          type: 'success',
          title: 'Catatan tidur disimpan',
          description: `Tidur ${values.bedTime} – ${values.wakeTime} ditambahkan ke riwayat.`,
        });
      }
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menyimpan catatan tidur',
        description: error instanceof Error ? error.message : 'Periksa koneksi Anda.',
      });
      throw error;
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !logToDelete) return;
    setDeleting(true);
    try {
      await deleteSleepLog(user.uid, logToDelete.id);
      showToast({
        type: 'info',
        title: 'Catatan tidur dihapus',
        description: `Catatan tanggal ${logToDelete.date} telah dihapus.`,
      });
      setLogToDelete(null);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menghapus catatan tidur',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <HealthLayout actionLabel="Catat Tidur" onAction={openCreateModal}>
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

        {/* Average Sleep Duration & 7-Day Sleep History */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <Card tone="charcoal" className="lg:col-span-5 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[#F7F3EF]/72">
                  Rata-Rata Durasi Tidur
                </p>
                <Moon className="h-4 w-4 text-[#F7F3EF]/80" aria-hidden="true" />
              </div>

              <div className="space-y-1">
                <p className="text-3xl font-semibold tracking-tight text-[#F7F3EF] tabular-nums">
                  {summary.totalCount > 0
                    ? formatDurationHoursMinutes(
                        summary.avgWeekMinutes > 0
                          ? summary.avgWeekMinutes
                          : summary.avgAllMinutes
                      )
                    : 'Belum ada data'}
                </p>
                <p className="text-xs text-[#F7F3EF]/68 tabular-nums">
                  {summary.weekLogsCount > 0
                    ? `Rata-rata 7 hari (${summary.weekLogsCount} catatan) · Keseluruhan: ${formatDurationHoursMinutes(summary.avgAllMinutes)}`
                    : summary.totalCount > 0
                      ? `Rata-rata dari ${summary.totalCount} catatan tersimpan`
                      : 'Catat waktu tidur dan bangun untuk melihat rata-rata.'}
                </p>
              </div>

              <AnimatedProgressBar
                value={summary.targetProgress}
                tone="charcoal"
                label="Perbandingan rata-rata tidur terhadap acuan 8 jam"
              />
            </div>

            <div className="border-t border-[#F7F3EF]/14 pt-3 flex items-center justify-between text-xs text-[#F7F3EF]/72 tabular-nums">
              <span>Catatan terbaru</span>
              <span>
                {summary.latestLog
                  ? `${formatDurationHoursMinutes(summary.latestLog.durationMinutes)} (${getSleepQualityLabel(summary.latestLog.quality)})`
                  : '–'}
              </span>
            </div>
          </Card>

          <Card className="lg:col-span-7 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                  Riwayat Tidur Mingguan (7 Hari Terakhir)
                </h2>
                <p className="text-xs text-[#29242A]/60 dark:text-[#F7F3EF]/60">
                  Visualisasi durasi tidur harian berdasarkan tanggal bangun.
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
                const hours = mins > 0 ? (mins / 60).toFixed(1) : '';
                const heightPct =
                  mins > 0 ? Math.max(14, Math.min(100, Math.round((mins / 600) * 100))) : 6;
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
                    aria-label={`${day.shortLabel} ${day.dayNum}: ${
                      mins > 0 ? formatDurationHoursMinutes(mins) : 'Belum tercatat'
                    }`}
                  >
                    <span className="text-[10px] font-medium text-[#29242A]/65 dark:text-[#F7F3EF]/65 tabular-nums h-4">
                      {hours ? `${hours}j` : '–'}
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

        {/* Filters */}
        <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-1 self-start">
            {(
              [
                { key: 'all', label: 'Semua Riwayat' },
                { key: 'weekly', label: '7 Hari Terakhir' },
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
                    ? 'bg-[#29242A] dark:bg-[#783B4B] text-[#F7F3EF]'
                    : 'text-[#29242A]/75 dark:text-[#F7F3EF]/75 hover:text-[#29242A] dark:hover:text-[#F7F3EF]',
                ].join(' ')}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setQualityFilter('all')}
              className={[
                'rounded-xl px-3 py-2 min-h-[40px] text-xs font-medium border whitespace-nowrap shrink-0 transition-colors',
                qualityFilter === 'all'
                  ? 'bg-[#29242A] dark:bg-[#783B4B] text-[#F7F3EF] border-[#29242A] dark:border-[#783B4B]'
                  : 'bg-white dark:bg-[#322C33] text-[#29242A]/75 dark:text-[#F7F3EF]/75 border-[#29242A]/12 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/28 dark:hover:border-[#F7F3EF]/28',
              ].join(' ')}
            >
              Semua Kualitas
            </button>
            {SLEEP_QUALITY_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setQualityFilter(opt.key)}
                className={[
                  'rounded-xl px-3 py-2 min-h-[40px] text-xs font-medium border whitespace-nowrap shrink-0 transition-colors',
                  qualityFilter === opt.key
                    ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B]'
                    : 'bg-white dark:bg-[#322C33] text-[#29242A]/75 dark:text-[#F7F3EF]/75 border-[#29242A]/12 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/28 dark:hover:border-[#F7F3EF]/28',
                ].join(' ')}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        {/* Sleep Log List */}
        {healthLoading ? (
          <div className="space-y-3">
            <SkeletonBlock className="h-24 w-full" />
            <SkeletonBlock className="h-24 w-full" />
          </div>
        ) : sleepLogs.length === 0 ? (
          <Card className="p-10 text-center space-y-4">
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                Belum ada catatan tidur
              </h2>
              <p className="text-sm text-[#29242A]/65 dark:text-[#F7F3EF]/65 leading-relaxed">
                Catat jam tidur dan jam bangun Anda setiap hari untuk menghitung durasi tidur
                otomatis dan memantau rata-rata istirahat mingguan.
              </p>
            </div>
            <Button variant="primary" onClick={openCreateModal}>
              <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
              Catat Tidur Pertama
            </Button>
          </Card>
        ) : filteredLogs.length === 0 ? (
          <Card className="p-8 text-center space-y-3">
            <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
              Tidak ada catatan tidur yang cocok dengan filter ini
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setPeriodFilter('all');
                setQualityFilter('all');
                setSelectedDayFilter('');
              }}
            >
              Reset Filter
            </Button>
          </Card>
        ) : (
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {filteredLogs.map((log) => {
                const dateLabel =
                  log.date === todayStr
                    ? 'Hari ini'
                    : new Intl.DateTimeFormat('id-ID', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      }).format(parseDateString(log.date));

                return (
                  <motion.div
                    key={log.id}
                    layout={!prefersReducedMotion}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <Card className="p-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                            <h3 className="text-base font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF] tabular-nums">
                              {formatDurationHoursMinutes(log.durationMinutes)}
                            </h3>
                            <span
                              aria-hidden="true"
                              className="text-[#29242A]/30 dark:text-[#F7F3EF]/30"
                            >
                              ·
                            </span>
                            <span className="text-xs font-semibold text-[#783B4B] dark:text-[#F7F3EF]">
                              Kualitas: {getSleepQualityLabel(log.quality)}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/65 tabular-nums">
                            <span>{dateLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock
                                className="h-3.5 w-3.5 text-[#783B4B] dark:text-[#F7F3EF]"
                                aria-hidden="true"
                              />
                              Tidur {formatTimePreference(log.bedTime, timeFormat)} – Bangun{' '}
                              {formatTimePreference(log.wakeTime, timeFormat)}
                            </span>
                          </div>

                          {log.notes && (
                            <p className="text-xs text-[#29242A]/70 dark:text-[#F7F3EF]/70 leading-relaxed pt-1">
                              {log.notes}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-end gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditModal(log)}
                            aria-label={`Edit catatan tidur ${log.date}`}
                            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#29242A]/65 dark:text-[#F7F3EF]/65 hover:bg-[#29242A]/6 dark:hover:bg-[#F7F3EF]/10 hover:text-[#29242A] dark:hover:text-[#F7F3EF] transition-colors"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setLogToDelete(log)}
                            aria-label={`Hapus catatan tidur ${log.date}`}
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

      <SleepFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmitForm}
        initialLog={editingLog}
        defaultDate={selectedDayFilter || todayStr}
      />

      <Modal
        open={Boolean(logToDelete)}
        onClose={() => !deleting && setLogToDelete(null)}
        title="Hapus Catatan Tidur?"
        description={
          logToDelete
            ? `Catatan tidur tanggal ${logToDelete.date} (${formatDurationHoursMinutes(logToDelete.durationMinutes)}) akan dihapus permanen.`
            : undefined
        }
      >
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <Button
            variant="outline"
            onClick={() => setLogToDelete(null)}
            disabled={deleting}
          >
            Batal
          </Button>
          <Button variant="primary" loading={deleting} onClick={handleConfirmDelete}>
            Hapus Catatan
          </Button>
        </div>
      </Modal>
    </HealthLayout>
  );
}
