import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Moon,
  Pencil,
  Save,
  Target,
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
  createWeeklyReview,
  deleteWeeklyReview,
  updateWeeklyReview,
} from '@/src/services/reviewService';
import type { WeeklyReview } from '@/src/types/insights';
import { formatDateByPreference, getWeekRangeDates } from '@/src/utils/date';
import { formatDurationHoursMinutes } from '@/src/utils/health';
import { computeWeeklySnapshot } from '@/src/utils/insights';
import {
  VALIDATION_LIMITS,
  validateReviewText,
  validateReviewTitle,
} from '@/src/utils/validation';

export function WeeklyReviewPage() {
  const { user, userAccount } = useAuth();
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
    weeklyReviews,
    insightsLoading,
    dataError,
  } = useWorkspaceData();
  const { showToast } = useToast();

  const weekStartsOn = userAccount?.preferences?.weekStartsOn ?? 'monday';
  const dateFormat = userAccount?.preferences?.dateFormat ?? 'id-long';

  const [weekOffset, setWeekOffset] = useState(0);
  const weekRange = useMemo(
    () => getWeekRangeDates(weekOffset, weekStartsOn),
    [weekOffset, weekStartsOn]
  );

  const snapshot = useMemo(
    () =>
      computeWeeklySnapshot({
        weekStart: weekRange.weekStart,
        weekEnd: weekRange.weekEnd,
        days: weekRange.days,
        tasks,
        habits,
        habitLogs,
        goals,
        milestones,
        workouts,
        activities,
        sleepLogs,
        journals,
      }),
    [
      weekRange,
      tasks,
      habits,
      habitLogs,
      goals,
      milestones,
      workouts,
      activities,
      sleepLogs,
      journals,
    ]
  );

  const existingReviewForWeek = useMemo(
    () => weeklyReviews.find((r) => r.weekStart === weekRange.weekStart) ?? null,
    [weeklyReviews, weekRange.weekStart]
  );

  const [editingReview, setEditingReview] = useState<WeeklyReview | null>(null);
  const [title, setTitle] = useState('');
  const [highlights, setHighlights] = useState('');
  const [reflection, setReflection] = useState('');
  const [nextWeekFocus, setNextWeekFocus] = useState('');

  const [titleError, setTitleError] = useState<string | null>(null);
  const [highlightsError, setHighlightsError] = useState<string | null>(null);
  const [reflectionError, setReflectionError] = useState<string | null>(null);
  const [focusError, setFocusError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [reviewToDelete, setReviewToDelete] = useState<WeeklyReview | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (existingReviewForWeek) {
      setEditingReview(existingReviewForWeek);
      setTitle(existingReviewForWeek.title);
      setHighlights(existingReviewForWeek.highlights);
      setReflection(existingReviewForWeek.reflection);
      setNextWeekFocus(existingReviewForWeek.nextWeekFocus);
    } else {
      setEditingReview(null);
      setTitle(`Evaluasi Mingguan — ${weekRange.label}`);
      setHighlights('');
      setReflection('');
      setNextWeekFocus('');
    }
    setTitleError(null);
    setHighlightsError(null);
    setReflectionError(null);
    setFocusError(null);
  }, [existingReviewForWeek, weekRange.label]);

  const handleLoadHistoryReview = (review: WeeklyReview) => {
    setEditingReview(review);
    setTitle(review.title);
    setHighlights(review.highlights);
    setReflection(review.reflection);
    setNextWeekFocus(review.nextWeekFocus);
    setTitleError(null);
    setHighlightsError(null);
    setReflectionError(null);
    setFocusError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const tErr = validateReviewTitle(title);
    const hErr = validateReviewText(highlights, 3000, 'Pencapaian utama');
    const rErr = validateReviewText(
      reflection,
      VALIDATION_LIMITS.REVIEW_REFLECTION_MAX,
      'Catatan refleksi'
    );
    const fErr = validateReviewText(
      nextWeekFocus,
      VALIDATION_LIMITS.REVIEW_FOCUS_MAX,
      'Fokus minggu depan'
    );

    setTitleError(tErr);
    setHighlightsError(hErr);
    setReflectionError(rErr);
    setFocusError(fErr);
    if (tErr || hErr || rErr || fErr) return;

    setSaving(true);
    try {
      if (editingReview) {
        await updateWeeklyReview(user.uid, editingReview.id, {
          title,
          highlights,
          reflection,
          nextWeekFocus,
          tasksCompletedCount:
            editingReview.weekStart === weekRange.weekStart
              ? snapshot.tasksCompletedCount
              : editingReview.tasksCompletedCount,
          habitCompletionRate:
            editingReview.weekStart === weekRange.weekStart
              ? snapshot.habitCompletionRate
              : editingReview.habitCompletionRate,
          topHabitTitle:
            editingReview.weekStart === weekRange.weekStart
              ? snapshot.topHabitTitle
              : editingReview.topHabitTitle,
          goalsProgressedCount:
            editingReview.weekStart === weekRange.weekStart
              ? snapshot.goalsProgressedCount
              : editingReview.goalsProgressedCount,
          activityMinutes:
            editingReview.weekStart === weekRange.weekStart
              ? snapshot.activityMinutes
              : editingReview.activityMinutes,
          avgSleepMinutes:
            editingReview.weekStart === weekRange.weekStart
              ? snapshot.avgSleepMinutes
              : editingReview.avgSleepMinutes,
        });
        showToast({
          type: 'success',
          title: 'Weekly Review diperbarui',
          description: title.trim(),
        });
      } else {
        await createWeeklyReview(user.uid, {
          weekStart: weekRange.weekStart,
          weekEnd: weekRange.weekEnd,
          title,
          highlights,
          reflection,
          nextWeekFocus,
          tasksCompletedCount: snapshot.tasksCompletedCount,
          habitCompletionRate: snapshot.habitCompletionRate,
          topHabitTitle: snapshot.topHabitTitle,
          goalsProgressedCount: snapshot.goalsProgressedCount,
          activityMinutes: snapshot.activityMinutes,
          avgSleepMinutes: snapshot.avgSleepMinutes,
        });
        showToast({
          type: 'success',
          title: 'Weekly Review tersimpan',
          description: `Evaluasi periode ${weekRange.label} berhasil disimpan.`,
        });
      }
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menyimpan Weekly Review',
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
      await deleteWeeklyReview(user.uid, reviewToDelete.id);
      showToast({
        type: 'info',
        title: 'Weekly Review dihapus',
        description: reviewToDelete.title,
      });
      if (editingReview?.id === reviewToDelete.id) {
        setEditingReview(null);
      }
      setReviewToDelete(null);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menghapus Weekly Review',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setDeleting(false);
    }
  };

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

        {/* Week Selector Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#783B4B]/10 dark:bg-[#783B4B]/35 text-[#783B4B] dark:text-[#F7F3EF] shrink-0">
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs text-[#29242A]/60 dark:text-[#F7F3EF]/60">
                Periode Evaluasi {weekOffset === 0 ? '(Minggu Ini)' : ''}
              </p>
              <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                {weekRange.label}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w - 1)}
              aria-label="Minggu sebelumnya"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] text-[#29242A] dark:text-[#F7F3EF] hover:border-[#783B4B] transition-colors"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setWeekOffset(0)}
              disabled={weekOffset === 0}
              className="min-h-[40px] rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3.5 text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] disabled:opacity-45 hover:border-[#783B4B] transition-colors"
            >
              Minggu Ini
            </button>
            <button
              type="button"
              disabled={weekOffset >= 0}
              onClick={() => setWeekOffset((w) => Math.min(0, w + 1))}
              aria-label="Minggu berikutnya"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] text-[#29242A] dark:text-[#F7F3EF] disabled:opacity-40 hover:border-[#783B4B] transition-colors"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {insightsLoading ? (
          <div className="space-y-4">
            <SkeletonBlock className="h-40 w-full" />
            <SkeletonBlock className="h-72 w-full" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left / Top: Auto-computed Weekly Snapshot + Reflection Form */}
            <div className="lg:col-span-7 space-y-6">
              {/* Auto-computed Snapshot */}
              <section
                aria-label="Ringkasan data minggu terpilih"
                className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-5 sm:p-6 space-y-5"
              >
                <div className="space-y-1 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-3">
                  <h3 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                    Ringkasan Pencapaian Minggu Ini
                  </h3>
                  <p className="text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/62">
                    Dihitung otomatis dari catatan tugas, kebiasaan, tujuan, kesehatan, dan jurnal
                    pada {formatDateByPreference(weekRange.weekStart, dateFormat)} –{' '}
                    {formatDateByPreference(weekRange.weekEnd, dateFormat)}.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                  <div className="rounded-xl bg-[#F7F3EF]/75 dark:bg-[#231E24] p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[#783B4B] dark:text-[#F7F3EF] font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Tugas Diselesaikan</span>
                    </div>
                    <p className="text-xl font-semibold text-[#29242A] dark:text-[#F7F3EF] tabular-nums">
                      {snapshot.tasksCompletedCount} tugas
                    </p>
                    {snapshot.completedTaskTitles.length > 0 ? (
                      <p className="text-[#29242A]/68 dark:text-[#F7F3EF]/68 line-clamp-2">
                        {snapshot.completedTaskTitles.slice(0, 3).join(', ')}
                        {snapshot.completedTaskTitles.length > 3
                          ? ` (+${snapshot.completedTaskTitles.length - 3} lainnya)`
                          : ''}
                      </p>
                    ) : (
                      <p className="text-[#29242A]/55 dark:text-[#F7F3EF]/55">
                        Belum ada tugas selesai pada minggu ini.
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl bg-[#F7F3EF]/75 dark:bg-[#231E24] p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[#783B4B] dark:text-[#F7F3EF] font-medium">
                      <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Habit Paling Konsisten</span>
                    </div>
                    <p className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF] truncate">
                      {snapshot.topHabitTitle}
                    </p>
                    <p className="text-[#29242A]/68 dark:text-[#F7F3EF]/68 tabular-nums">
                      {snapshot.topHabitCount > 0
                        ? `${snapshot.topHabitCount} check-in · Total ${snapshot.habitCompletionRate}% (${snapshot.habitCompletionsCount}/${snapshot.habitScheduledCount})`
                        : 'Belum ada check-in habit minggu ini.'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F7F3EF]/75 dark:bg-[#231E24] p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[#783B4B] dark:text-[#F7F3EF] font-medium">
                      <Target className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Goals Berkembang</span>
                    </div>
                    <p className="text-xl font-semibold text-[#29242A] dark:text-[#F7F3EF] tabular-nums">
                      {snapshot.goalsProgressedCount} tujuan
                    </p>
                    <p className="text-[#29242A]/68 dark:text-[#F7F3EF]/68 line-clamp-2">
                      {snapshot.progressedGoalTitles.length > 0
                        ? snapshot.progressedGoalTitles.join(', ')
                        : 'Belum ada milestone atau goal yang selesai minggu ini.'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F7F3EF]/75 dark:bg-[#231E24] p-4 space-y-1.5">
                    <div className="flex items-center gap-2 text-[#783B4B] dark:text-[#F7F3EF] font-medium">
                      <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Aktivitas, Tidur &amp; Jurnal</span>
                    </div>
                    <p className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF] tabular-nums">
                      {formatDurationHoursMinutes(snapshot.activityMinutes)} ({snapshot.workoutsCompletedCount} latihan)
                    </p>
                    <p className="text-[#29242A]/68 dark:text-[#F7F3EF]/68 tabular-nums flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <Moon className="h-3 w-3" aria-hidden="true" />
                        {snapshot.avgSleepMinutes > 0
                          ? `${formatDurationHoursMinutes(snapshot.avgSleepMinutes)} (${snapshot.sleepLogCount} log)`
                          : 'Belum ada log tidur'}
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="h-3 w-3" aria-hidden="true" />
                        {snapshot.journalCount} jurnal
                      </span>
                    </p>
                  </div>
                </div>
              </section>

              {/* Reflection Form */}
              <form
                onSubmit={handleSubmit}
                className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-3">
                  <div>
                    <h3 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                      {editingReview ? 'Perbarui Weekly Review' : 'Tulis Weekly Review'}
                    </h3>
                    {editingReview && (
                      <p className="text-xs text-[#783B4B] dark:text-[#F7F3EF]/80 tabular-nums">
                        Periode: {editingReview.weekStart} s.d. {editingReview.weekEnd}
                      </p>
                    )}
                  </div>
                  {editingReview && editingReview.weekStart !== weekRange.weekStart && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setEditingReview(existingReviewForWeek);
                        if (existingReviewForWeek) {
                          setTitle(existingReviewForWeek.title);
                          setHighlights(existingReviewForWeek.highlights);
                          setReflection(existingReviewForWeek.reflection);
                          setNextWeekFocus(existingReviewForWeek.nextWeekFocus);
                        } else {
                          setTitle(`Evaluasi Mingguan — ${weekRange.label}`);
                          setHighlights('');
                          setReflection('');
                          setNextWeekFocus('');
                        }
                      }}
                    >
                      Kembali ke Minggu Terpilih
                    </Button>
                  )}
                </div>

                <Input
                  label="Judul Evaluasi"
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
                    htmlFor="weekly-highlights"
                    className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]"
                  >
                    Pencapaian Utama Minggu Ini
                  </label>
                  <textarea
                    id="weekly-highlights"
                    rows={3}
                    value={highlights}
                    onChange={(e) => {
                      setHighlights(e.target.value);
                      if (highlightsError) setHighlightsError(null);
                    }}
                    placeholder="Tuliskan hal-hal yang berjalan baik dan patut diapresiasi..."
                    maxLength={3000}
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
                    htmlFor="weekly-reflection"
                    className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]"
                  >
                    Catatan Refleksi Pribadi
                  </label>
                  <textarea
                    id="weekly-reflection"
                    rows={4}
                    value={reflection}
                    onChange={(e) => {
                      setReflection(e.target.value);
                      if (reflectionError) setReflectionError(null);
                    }}
                    placeholder="Apa kendala utama, pola energi, atau pelajaran berharga minggu ini?"
                    maxLength={VALIDATION_LIMITS.REVIEW_REFLECTION_MAX}
                    className="w-full rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-4 py-2.5 text-sm text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/40 dark:placeholder:text-[#F7F3EF]/40 focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/15 resize-y"
                  />
                  {reflectionError && (
                    <p role="alert" className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                      {reflectionError}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="weekly-next-focus"
                    className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]"
                  >
                    Fokus Minggu Berikutnya
                  </label>
                  <textarea
                    id="weekly-next-focus"
                    rows={2}
                    value={nextWeekFocus}
                    onChange={(e) => {
                      setNextWeekFocus(e.target.value);
                      if (focusError) setFocusError(null);
                    }}
                    placeholder="1–3 prioritas utama untuk minggu depan..."
                    maxLength={VALIDATION_LIMITS.REVIEW_FOCUS_MAX}
                    className="w-full rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-4 py-2.5 text-sm text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/40 dark:placeholder:text-[#F7F3EF]/40 focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/15 resize-y"
                  />
                  {focusError && (
                    <p role="alert" className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                      {focusError}
                    </p>
                  )}
                </div>

                <div className="flex justify-end pt-1">
                  <Button type="submit" variant="primary" loading={saving}>
                    <Save className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
                    {editingReview ? 'Simpan Perubahan' : 'Simpan Weekly Review'}
                  </Button>
                </div>
              </form>
            </div>

            {/* Right: Saved Weekly Reviews History */}
            <aside className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-sm font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                  Riwayat Weekly Review ({weeklyReviews.length})
                </h3>
              </div>

              {weeklyReviews.length === 0 ? (
                <div className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-6 text-center space-y-2">
                  <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
                    Belum ada riwayat Weekly Review
                  </p>
                  <p className="text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/65 leading-relaxed">
                    Simpan refleksi mingguan pertama Anda melalui formulir di samping untuk
                    membangun arsip evaluasi jangka panjang.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12 overflow-hidden">
                  {weeklyReviews.map((review) => {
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
                              {formatDateByPreference(review.weekStart, dateFormat)} –{' '}
                              {formatDateByPreference(review.weekEnd, dateFormat)}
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
                          {review.tasksCompletedCount} tugas · Habit {review.habitCompletionRate}% ·{' '}
                          {formatDurationHoursMinutes(review.activityMinutes)} aktivitas
                        </p>

                        {(review.highlights || review.reflection) && (
                          <p className="text-xs text-[#29242A]/75 dark:text-[#F7F3EF]/75 line-clamp-2 leading-relaxed">
                            {review.highlights || review.reflection}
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
        title="Hapus Weekly Review?"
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
