import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Save,
  Trash2,
} from 'lucide-react';
import { InsightsLayout } from '@/src/components/insights/InsightsLayout';
import { SkeletonBlock } from '@/src/components/feedback/Skeleton';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { Modal } from '@/src/components/ui/Modal';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import {
  createMonthlyReview,
  deleteMonthlyReview,
  updateMonthlyReview,
} from '@/src/services/reviewService';
import type { MonthlyReview } from '@/src/types/insights';
import { getMonthKeyAndLabel } from '@/src/utils/date';
import { formatDurationHoursMinutes } from '@/src/utils/health';
import { computeMonthlyComparison } from '@/src/utils/insights';
import {
  VALIDATION_LIMITS,
  validateReviewText,
  validateReviewTitle,
} from '@/src/utils/validation';

function formatDeltaBadge(delta: number, unit: string = ''): string {
  if (delta === 0) return `Sama (0${unit})`;
  const prefix = delta > 0 ? '+' : '';
  return `${prefix}${delta}${unit}`;
}

export function MonthlyReviewPage() {
  const { user } = useAuth();
  const {
    tasks,
    habitLogs,
    goals,
    workouts,
    activities,
    sleepLogs,
    journals,
    monthlyReviews,
    insightsLoading,
    dataError,
  } = useWorkspaceData();
  const { showToast } = useToast();

  const [monthOffset, setMonthOffset] = useState(0);
  const monthInfo = useMemo(() => getMonthKeyAndLabel(monthOffset), [monthOffset]);

  const comparison = useMemo(
    () =>
      computeMonthlyComparison({
        monthKey: monthInfo.monthKey,
        tasks,
        habitLogs,
        goals,
        workouts,
        activities,
        sleepLogs,
        journals,
      }),
    [monthInfo.monthKey, tasks, habitLogs, goals, workouts, activities, sleepLogs, journals]
  );

  const existingReviewForMonth = useMemo(
    () => monthlyReviews.find((r) => r.monthKey === monthInfo.monthKey) ?? null,
    [monthlyReviews, monthInfo.monthKey]
  );

  const [editingReview, setEditingReview] = useState<MonthlyReview | null>(null);
  const [title, setTitle] = useState('');
  const [highlights, setHighlights] = useState('');
  const [improvements, setImprovements] = useState('');
  const [nextMonthTargets, setNextMonthTargets] = useState('');
  const [summaryNotes, setSummaryNotes] = useState('');

  const [titleError, setTitleError] = useState<string | null>(null);
  const [highlightsError, setHighlightsError] = useState<string | null>(null);
  const [improvementsError, setImprovementsError] = useState<string | null>(null);
  const [targetsError, setTargetsError] = useState<string | null>(null);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [reviewToDelete, setReviewToDelete] = useState<MonthlyReview | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (existingReviewForMonth) {
      setEditingReview(existingReviewForMonth);
      setTitle(existingReviewForMonth.title);
      setHighlights(existingReviewForMonth.highlights);
      setImprovements(existingReviewForMonth.improvements);
      setNextMonthTargets(existingReviewForMonth.nextMonthTargets);
      setSummaryNotes(existingReviewForMonth.summaryNotes);
    } else {
      setEditingReview(null);
      setTitle(`Evaluasi Bulanan — ${monthInfo.label}`);
      setHighlights('');
      setImprovements('');
      setNextMonthTargets('');
      setSummaryNotes('');
    }
    setTitleError(null);
    setHighlightsError(null);
    setImprovementsError(null);
    setTargetsError(null);
    setNotesError(null);
  }, [existingReviewForMonth, monthInfo.label]);

  const handleLoadHistoryReview = (review: MonthlyReview) => {
    setEditingReview(review);
    setTitle(review.title);
    setHighlights(review.highlights);
    setImprovements(review.improvements);
    setNextMonthTargets(review.nextMonthTargets);
    setSummaryNotes(review.summaryNotes);
    setTitleError(null);
    setHighlightsError(null);
    setImprovementsError(null);
    setTargetsError(null);
    setNotesError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const tErr = validateReviewTitle(title);
    const hErr = validateReviewText(
      highlights,
      VALIDATION_LIMITS.REVIEW_HIGHLIGHTS_MAX,
      'Pencapaian utama'
    );
    const iErr = validateReviewText(
      improvements,
      VALIDATION_LIMITS.REVIEW_IMPROVEMENTS_MAX,
      'Hal yang perlu diperbaiki'
    );
    const tgErr = validateReviewText(
      nextMonthTargets,
      VALIDATION_LIMITS.REVIEW_TARGETS_MAX,
      'Target bulan berikutnya'
    );
    const nErr = validateReviewText(
      summaryNotes,
      VALIDATION_LIMITS.REVIEW_REFLECTION_MAX,
      'Catatan ringkasan'
    );

    setTitleError(tErr);
    setHighlightsError(hErr);
    setImprovementsError(iErr);
    setTargetsError(tgErr);
    setNotesError(nErr);
    if (tErr || hErr || iErr || tgErr || nErr) return;

    setSaving(true);
    try {
      if (editingReview) {
        const useLive = editingReview.monthKey === monthInfo.monthKey;
        await updateMonthlyReview(user.uid, editingReview.id, {
          title,
          highlights,
          improvements,
          nextMonthTargets,
          summaryNotes,
          tasksCompletedCount: useLive
            ? comparison.current.tasksCompleted
            : editingReview.tasksCompletedCount,
          taskCompletionRate: useLive
            ? comparison.current.taskCompletionRate
            : editingReview.taskCompletionRate,
          habitCompletionsCount: useLive
            ? comparison.current.habitCompletions
            : editingReview.habitCompletionsCount,
          activityMinutes: useLive
            ? comparison.current.activityMinutes
            : editingReview.activityMinutes,
          avgSleepMinutes: useLive
            ? comparison.current.avgSleepMinutes
            : editingReview.avgSleepMinutes,
        });
        showToast({
          type: 'success',
          title: 'Monthly Review diperbarui',
          description: title.trim(),
        });
      } else {
        await createMonthlyReview(user.uid, {
          monthKey: monthInfo.monthKey,
          title,
          highlights,
          improvements,
          nextMonthTargets,
          summaryNotes,
          tasksCompletedCount: comparison.current.tasksCompleted,
          taskCompletionRate: comparison.current.taskCompletionRate,
          habitCompletionsCount: comparison.current.habitCompletions,
          activityMinutes: comparison.current.activityMinutes,
          avgSleepMinutes: comparison.current.avgSleepMinutes,
        });
        showToast({
          type: 'success',
          title: 'Monthly Review tersimpan',
          description: `Evaluasi ${monthInfo.label} berhasil disimpan.`,
        });
      }
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menyimpan Monthly Review',
        description: error instanceof Error ? error.message : 'Periksa koneksi Anda.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !reviewToDelete) return;
    setDeleting(true);
    try {
      await deleteMonthlyReview(user.uid, reviewToDelete.id);
      showToast({
        type: 'info',
        title: 'Monthly Review dihapus',
        description: reviewToDelete.title,
      });
      if (editingReview?.id === reviewToDelete.id) {
        setEditingReview(null);
      }
      setReviewToDelete(null);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menghapus Monthly Review',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const comparisonRows = [
    {
      label: 'Tugas Diselesaikan',
      current: `${comparison.current.tasksCompleted} tugas`,
      previous: `${comparison.previous.tasksCompleted} tugas`,
      delta: formatDeltaBadge(comparison.deltas.tasksCompleted, ' tugas'),
      positive: comparison.deltas.tasksCompleted >= 0,
    },
    {
      label: 'Tingkat Penyelesaian Tugas',
      current: `${comparison.current.taskCompletionRate}%`,
      previous: `${comparison.previous.taskCompletionRate}%`,
      delta: formatDeltaBadge(comparison.deltas.taskCompletionRate, '%'),
      positive: comparison.deltas.taskCompletionRate >= 0,
    },
    {
      label: 'Check-in Habit',
      current: `${comparison.current.habitCompletions} kali`,
      previous: `${comparison.previous.habitCompletions} kali`,
      delta: formatDeltaBadge(comparison.deltas.habitCompletions, ' kali'),
      positive: comparison.deltas.habitCompletions >= 0,
    },
    {
      label: 'Total Aktivitas Fisik',
      current: formatDurationHoursMinutes(comparison.current.activityMinutes),
      previous: formatDurationHoursMinutes(comparison.previous.activityMinutes),
      delta: formatDeltaBadge(comparison.deltas.activityMinutes, ' mnt'),
      positive: comparison.deltas.activityMinutes >= 0,
    },
    {
      label: 'Rata-rata Durasi Tidur',
      current:
        comparison.current.avgSleepMinutes > 0
          ? formatDurationHoursMinutes(comparison.current.avgSleepMinutes)
          : 'Belum ada log',
      previous:
        comparison.previous.avgSleepMinutes > 0
          ? formatDurationHoursMinutes(comparison.previous.avgSleepMinutes)
          : 'Belum ada log',
      delta:
        comparison.current.sleepLogCount > 0 && comparison.previous.sleepLogCount > 0
          ? formatDeltaBadge(comparison.deltas.avgSleepMinutes, ' mnt')
          : '—',
      positive: comparison.deltas.avgSleepMinutes >= 0,
    },
  ];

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

        {/* Month Selector Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#783B4B]/10 dark:bg-[#783B4B]/35 text-[#783B4B] dark:text-[#F7F3EF] shrink-0">
              <CalendarRange className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs text-[#29242A]/60 dark:text-[#F7F3EF]/60">
                Bulan Evaluasi {monthOffset === 0 ? '(Bulan Ini)' : ''}
              </p>
              <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF] capitalize">
                {monthInfo.label}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              type="button"
              onClick={() => setMonthOffset((m) => m - 1)}
              aria-label="Bulan sebelumnya"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] text-[#29242A] dark:text-[#F7F3EF] hover:border-[#783B4B] transition-colors"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setMonthOffset(0)}
              disabled={monthOffset === 0}
              className="min-h-[40px] rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3.5 text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] disabled:opacity-45 hover:border-[#783B4B] transition-colors"
            >
              Bulan Ini
            </button>
            <button
              type="button"
              disabled={monthOffset >= 0}
              onClick={() => setMonthOffset((m) => Math.min(0, m + 1))}
              aria-label="Bulan berikutnya"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] text-[#29242A] dark:text-[#F7F3EF] disabled:opacity-40 hover:border-[#783B4B] transition-colors"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {insightsLoading ? (
          <div className="space-y-4">
            <SkeletonBlock className="h-48 w-full" />
            <SkeletonBlock className="h-80 w-full" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-6">
              {/* Month-over-Month Comparison */}
              <section
                aria-label="Perbandingan dengan bulan sebelumnya"
                className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-3">
                  <div>
                    <h3 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                      Ringkasan &amp; Perbandingan Bulanan
                    </h3>
                    <p className="text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/62 capitalize">
                      {monthInfo.label} dibandingkan {comparison.prevMonthLabel}
                    </p>
                  </div>
                  <span className="text-xs text-[#29242A]/65 dark:text-[#F7F3EF]/65 tabular-nums">
                    {comparison.current.goalsCompleted} goal tercapai ·{' '}
                    {comparison.current.journalCount} jurnal
                  </span>
                </div>

                <div className="divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12">
                  {comparisonRows.map((row) => (
                    <div
                      key={row.label}
                      className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-medium text-[#29242A]/80 dark:text-[#F7F3EF]/85">
                        {row.label}
                      </span>

                      <div className="flex flex-wrap items-center gap-3 tabular-nums">
                        <span className="text-[#29242A]/55 dark:text-[#F7F3EF]/55">
                          Sebelumnya: {row.previous}
                        </span>
                        <span className="font-semibold text-sm text-[#29242A] dark:text-[#F7F3EF]">
                          {row.current}
                        </span>
                        <span
                          className={[
                            'rounded-lg px-2 py-0.5 font-semibold',
                            row.positive
                              ? 'bg-[#783B4B]/12 dark:bg-[#783B4B] text-[#783B4B] dark:text-[#F7F3EF]'
                              : 'bg-[#29242A]/8 dark:bg-[#231E24] text-[#29242A]/75 dark:text-[#F7F3EF]/75',
                          ].join(' ')}
                        >
                          {row.delta}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Monthly Review Form */}
              <form
                onSubmit={handleSubmit}
                className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-3">
                  <div>
                    <h3 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                      {editingReview ? 'Perbarui Monthly Review' : 'Tulis Monthly Review'}
                    </h3>
                    {editingReview && (
                      <p className="text-xs text-[#783B4B] dark:text-[#F7F3EF]/80 tabular-nums">
                        Bulan: {editingReview.monthKey}
                      </p>
                    )}
                  </div>

                  {editingReview && editingReview.monthKey !== monthInfo.monthKey && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setEditingReview(existingReviewForMonth);
                        if (existingReviewForMonth) {
                          setTitle(existingReviewForMonth.title);
                          setHighlights(existingReviewForMonth.highlights);
                          setImprovements(existingReviewForMonth.improvements);
                          setNextMonthTargets(existingReviewForMonth.nextMonthTargets);
                          setSummaryNotes(existingReviewForMonth.summaryNotes);
                        } else {
                          setTitle(`Evaluasi Bulanan — ${monthInfo.label}`);
                          setHighlights('');
                          setImprovements('');
                          setNextMonthTargets('');
                          setSummaryNotes('');
                        }
                      }}
                    >
                      Kembali ke Bulan Terpilih
                    </Button>
                  )}
                </div>

                <Input
                  label="Judul Evaluasi Bulanan"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (titleError) setTitleError(null);
                  }}
                  error={titleError}
                  maxLength={VALIDATION_LIMITS.REVIEW_TITLE_MAX}
                  required
                />

                <div className="space-y-1.5">
                  <label
                    htmlFor="monthly-highlights"
                    className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]"
                  >
                    Pencapaian Utama
                  </label>
                  <textarea
                    id="monthly-highlights"
                    rows={3}
                    value={highlights}
                    onChange={(e) => {
                      setHighlights(e.target.value);
                      if (highlightsError) setHighlightsError(null);
                    }}
                    placeholder="Capaian paling bermakna sepanjang bulan ini..."
                    maxLength={VALIDATION_LIMITS.REVIEW_HIGHLIGHTS_MAX}
                    className="w-full rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-4 py-2.5 text-sm text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/40 dark:placeholder:text-[#F7F3EF]/40 focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/15 resize-y"
                  />
                  {highlightsError && (
                    <p role="alert" className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                      {highlightsError}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="monthly-improvements"
                    className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]"
                  >
                    Hal yang Perlu Diperbaiki
                  </label>
                  <textarea
                    id="monthly-improvements"
                    rows={3}
                    value={improvements}
                    onChange={(e) => {
                      setImprovements(e.target.value);
                      if (improvementsError) setImprovementsError(null);
                    }}
                    placeholder="Kebiasaan, manajemen waktu, atau area yang ingin ditingkatkan..."
                    maxLength={VALIDATION_LIMITS.REVIEW_IMPROVEMENTS_MAX}
                    className="w-full rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-4 py-2.5 text-sm text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/40 dark:placeholder:text-[#F7F3EF]/40 focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/15 resize-y"
                  />
                  {improvementsError && (
                    <p role="alert" className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                      {improvementsError}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="monthly-targets"
                    className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]"
                  >
                    Target untuk Bulan Berikutnya
                  </label>
                  <textarea
                    id="monthly-targets"
                    rows={3}
                    value={nextMonthTargets}
                    onChange={(e) => {
                      setNextMonthTargets(e.target.value);
                      if (targetsError) setTargetsError(null);
                    }}
                    placeholder="Sasaran konkret yang ingin difokuskan di bulan mendatang..."
                    maxLength={VALIDATION_LIMITS.REVIEW_TARGETS_MAX}
                    className="w-full rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-4 py-2.5 text-sm text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/40 dark:placeholder:text-[#F7F3EF]/40 focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/15 resize-y"
                  />
                  {targetsError && (
                    <p role="alert" className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                      {targetsError}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="monthly-notes"
                    className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]"
                  >
                    Catatan Tambahan (Opsional)
                  </label>
                  <textarea
                    id="monthly-notes"
                    rows={2}
                    value={summaryNotes}
                    onChange={(e) => {
                      setSummaryNotes(e.target.value);
                      if (notesError) setNotesError(null);
                    }}
                    placeholder="Kesimpulan umum atau pengingat untuk diri sendiri..."
                    maxLength={VALIDATION_LIMITS.REVIEW_REFLECTION_MAX}
                    className="w-full rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-4 py-2.5 text-sm text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/40 dark:placeholder:text-[#F7F3EF]/40 focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/15 resize-y"
                  />
                  {notesError && (
                    <p role="alert" className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                      {notesError}
                    </p>
                  )}
                </div>

                <div className="flex justify-end pt-1">
                  <Button type="submit" variant="primary" loading={saving}>
                    <Save className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
                    {editingReview ? 'Simpan Perubahan' : 'Simpan Monthly Review'}
                  </Button>
                </div>
              </form>
            </div>

            {/* Right: Monthly Review History */}
            <aside className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-sm font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                  Riwayat Monthly Review ({monthlyReviews.length})
                </h3>
              </div>

              {monthlyReviews.length === 0 ? (
                <div className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-6 text-center space-y-2">
                  <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
                    Belum ada riwayat Monthly Review
                  </p>
                  <p className="text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/65 leading-relaxed">
                    Simpan evaluasi bulanan pertama Anda untuk memantau tren pencapaian dan target
                    dari bulan ke bulan.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12 overflow-hidden">
                  {monthlyReviews.map((review) => {
                    const isActive = editingReview?.id === review.id;
                    return (
                      <div
                        key={review.id}
                        className={[
                          'p-4 space-y-2.5 transition-colors',
                          isActive
                            ? 'bg-[#783B4B]/8 dark:bg-[#783B4B]/24'
                            : 'hover:bg-[#F7F3EF]/55 dark:hover:bg-[#231E24]',
                        ].join(' ')}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#783B4B] dark:text-[#F7F3EF]/85 tabular-nums">
                              {review.monthKey}
                            </p>
                            <h4 className="text-sm font-semibold text-[#29242A] dark:text-[#F7F3EF] mt-0.5">
                              {review.title}
                            </h4>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleLoadHistoryReview(review)}
                              aria-label={`Edit ${review.title}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#29242A]/60 dark:text-[#F7F3EF]/65 hover:bg-[#29242A]/8 dark:hover:bg-[#F7F3EF]/10 hover:text-[#29242A] dark:hover:text-[#F7F3EF]"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setReviewToDelete(review)}
                              aria-label={`Hapus ${review.title}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#29242A]/60 dark:text-[#F7F3EF]/65 hover:bg-[#783B4B]/12 dark:hover:bg-[#783B4B]/35 hover:text-[#783B4B] dark:hover:text-[#F7F3EF]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <p className="text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/65 tabular-nums">
                          {review.tasksCompletedCount} tugas ({review.taskCompletionRate}%) ·{' '}
                          {review.habitCompletionsCount} habit ·{' '}
                          {formatDurationHoursMinutes(review.activityMinutes)}
                        </p>

                        {(review.highlights || review.nextMonthTargets) && (
                          <p className="text-xs text-[#29242A]/75 dark:text-[#F7F3EF]/75 line-clamp-2 leading-relaxed">
                            {review.highlights || review.nextMonthTargets}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </aside>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(reviewToDelete)}
        onClose={() => !deleting && setReviewToDelete(null)}
        title="Hapus Monthly Review?"
        description={
          reviewToDelete
            ? `Arsip "${reviewToDelete.title}" akan dihapus secara permanen dari akun Anda.`
            : undefined
        }
      >
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <Button
            variant="outline"
            onClick={() => setReviewToDelete(null)}
            disabled={deleting}
          >
            Batal
          </Button>
          <Button variant="primary" loading={deleting} onClick={handleConfirmDelete}>
            Hapus Review
          </Button>
        </div>
      </Modal>
    </InsightsLayout>
  );
}
