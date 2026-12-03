import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { GrowthLayout } from '@/src/components/growth/GrowthLayout';
import { JournalContentRenderer } from '@/src/components/growth/JournalContentRenderer';
import { JournalEditorModal } from '@/src/components/growth/JournalEditorModal';
import { SkeletonBlock } from '@/src/components/feedback/Skeleton';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Modal } from '@/src/components/ui/Modal';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import {
  createJournalEntry,
  deleteJournalEntry,
  updateJournalEntry,
} from '@/src/services/journalService';
import type { JournalEntry, JournalFormValues, JournalMood } from '@/src/types/growth';
import {
  formatFullIndonesianDate,
  getMonthGridDays,
  getTodayDateString,
  getWeekdayHeaders,
} from '@/src/utils/date';
import { parseDateString } from '@/src/utils/habits';
import { JOURNAL_MOODS, getJournalMoodLabel } from '@/src/utils/journal';

export function JournalPage() {
  const { user, userAccount } = useAuth();
  const { journals, growthLoading, dataError } = useWorkspaceData();
  const { showToast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const weekStartsOn = userAccount?.preferences?.weekStartsOn ?? 'monday';
  const now = new Date();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMood, setSelectedMood] = useState<JournalMood | 'all'>('all');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [calendarYear, setCalendarYear] = useState(now.getFullYear());
  const [calendarMonth, setCalendarMonth] = useState(now.getMonth());
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [entryToDelete, setEntryToDelete] = useState<JournalEntry | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [recentSaveLabel, setRecentSaveLabel] = useState<string | null>(null);

  const entryDatesSet = useMemo(() => {
    const set = new Set<string>();
    for (const item of journals) {
      set.add(item.entryDate);
    }
    return set;
  }, [journals]);

  const monthCells = useMemo(
    () => getMonthGridDays(calendarYear, calendarMonth, weekStartsOn),
    [calendarYear, calendarMonth, weekStartsOn]
  );
  const weekdayHeaders = useMemo(() => getWeekdayHeaders(weekStartsOn), [weekStartsOn]);
  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('id-ID', {
        month: 'long',
        year: 'numeric',
      }).format(new Date(calendarYear, calendarMonth, 1)),
    [calendarYear, calendarMonth]
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return journals.filter((entry) => {
      if (selectedDate && entry.entryDate !== selectedDate) return false;
      if (selectedMood !== 'all' && entry.mood !== selectedMood) return false;
      if (q) {
        const inTitle = entry.title.toLowerCase().includes(q);
        const inContent = entry.content.toLowerCase().includes(q);
        if (!inTitle && !inContent) return false;
      }
      return true;
    });
  }, [journals, selectedDate, selectedMood, searchQuery]);

  const handlePrevMonth = () => {
    if (calendarMonth === 0) {
      setCalendarYear((y) => y - 1);
      setCalendarMonth(11);
    } else {
      setCalendarMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (calendarMonth === 11) {
      setCalendarYear((y) => y + 1);
      setCalendarMonth(0);
    } else {
      setCalendarMonth((m) => m + 1);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openCreateModal = () => {
    setEditingEntry(null);
    setEditorOpen(true);
  };

  const openEditModal = (entry: JournalEntry) => {
    setEditingEntry(entry);
    setEditorOpen(true);
  };

  const handleSubmitEditor = async (values: JournalFormValues) => {
    if (!user) return;
    try {
      if (editingEntry) {
        await updateJournalEntry(user.uid, editingEntry.id, values);
        setRecentSaveLabel(`Perubahan pada "${values.title.trim()}" tersimpan.`);
        showToast({
          type: 'success',
          title: 'Jurnal diperbarui',
          description: `"${values.title.trim()}" tersimpan aman.`,
        });
      } else {
        await createJournalEntry(user.uid, values);
        setRecentSaveLabel(`Catatan "${values.title.trim()}" tersimpan ke ruang privat Anda.`);
        showToast({
          type: 'success',
          title: 'Catatan jurnal disimpan',
          description: `"${values.title.trim()}" ditambahkan.`,
        });
      }
      setTimeout(() => setRecentSaveLabel(null), 5000);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menyimpan jurnal',
        description: error instanceof Error ? error.message : 'Periksa koneksi Anda.',
      });
      throw error;
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !entryToDelete) return;
    setDeleting(true);
    try {
      await deleteJournalEntry(user.uid, entryToDelete.id);
      showToast({
        type: 'info',
        title: 'Catatan jurnal dihapus',
        description: `"${entryToDelete.title}" telah dihapus.`,
      });
      setEntryToDelete(null);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menghapus jurnal',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters =
    Boolean(searchQuery.trim()) || selectedMood !== 'all' || Boolean(selectedDate);

  return (
    <GrowthLayout actionLabel="Tulis Refleksi" onAction={openCreateModal}>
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

        <AnimatePresence>
          {recentSaveLabel && (
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#783B4B]/25 dark:border-[#F7F3EF]/20 bg-[#783B4B]/8 dark:bg-[#783B4B]/28 px-4 py-3 text-xs font-medium text-[#29242A] dark:text-[#F7F3EF]"
            >
              <span className="inline-flex items-center gap-2 text-[#783B4B] dark:text-[#F7F3EF]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{recentSaveLabel}</span>
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Date Browser & Mood Filter */}
          <div className="lg:col-span-4 space-y-5">
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar
                    className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF]"
                    aria-hidden="true"
                  />
                  <h2 className="text-sm font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                    Jelajahi Tanggal
                  </h2>
                </div>
                {selectedDate && (
                  <button
                    type="button"
                    onClick={() => setSelectedDate('')}
                    className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF] hover:underline"
                  >
                    Semua
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  aria-label="Bulan sebelumnya"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/16 bg-white dark:bg-[#221D23] text-[#29242A] dark:text-[#F7F3EF] hover:border-[#29242A]/28 dark:hover:border-[#F7F3EF]/28"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="text-xs font-semibold text-[#29242A] dark:text-[#F7F3EF] capitalize">
                  {monthLabel}
                </span>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  aria-label="Bulan berikutnya"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/16 bg-white dark:bg-[#221D23] text-[#29242A] dark:text-[#F7F3EF] hover:border-[#29242A]/28 dark:hover:border-[#F7F3EF]/28"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center">
                {weekdayHeaders.map((w) => (
                  <div
                    key={w}
                    className="py-1 text-[10px] font-medium text-[#29242A]/55 dark:text-[#F7F3EF]/55"
                  >
                    {w}
                  </div>
                ))}

                {monthCells.map((cell) => {
                  const hasEntry = entryDatesSet.has(cell.dateStr);
                  const isSelected = selectedDate === cell.dateStr;

                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      disabled={!cell.inCurrentMonth}
                      onClick={() =>
                        setSelectedDate((prev) => (prev === cell.dateStr ? '' : cell.dateStr))
                      }
                      aria-label={`Filter tanggal ${cell.dateStr}`}
                      className={[
                        'relative flex flex-col items-center justify-center h-9 rounded-lg text-xs tabular-nums transition-colors border',
                        !cell.inCurrentMonth
                          ? 'opacity-25 border-transparent cursor-default'
                          : isSelected
                            ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B] font-semibold'
                            : hasEntry
                              ? 'bg-[#F7F3EF] dark:bg-[#231E24] text-[#29242A] dark:text-[#F7F3EF] border-[#783B4B]/35 dark:border-[#F7F3EF]/40 font-semibold hover:border-[#783B4B] dark:hover:border-[#F7F3EF]'
                              : cell.isToday
                                ? 'bg-white dark:bg-[#231E24] text-[#29242A] dark:text-[#F7F3EF] border-[#29242A]/30 dark:border-[#F7F3EF]/35'
                                : 'bg-white dark:bg-[#322C33] text-[#29242A]/70 dark:text-[#F7F3EF]/70 border-transparent hover:border-[#29242A]/20 dark:hover:border-[#F7F3EF]/20',
                      ].join(' ')}
                    >
                      <span>{cell.dayNumber}</span>
                      {hasEntry && !isSelected && (
                        <span
                          className="absolute bottom-1 h-1 w-1 rounded-full bg-[#783B4B] dark:bg-[#F7F3EF]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12 pt-3 flex items-center gap-2 text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/62">
                <Lock
                  className="h-3.5 w-3.5 text-[#783B4B] dark:text-[#F7F3EF] shrink-0"
                  aria-hidden="true"
                />
                <span>Jurnal privat terisolasi khusus untuk akun Anda.</span>
              </div>
            </Card>

            <Card className="p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                Filter Suasana Hati
              </h2>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedMood('all')}
                  className={[
                    'rounded-xl px-3 py-2 min-h-[38px] text-xs font-medium border transition-colors',
                    selectedMood === 'all'
                      ? 'bg-[#29242A] dark:bg-[#783B4B] text-[#F7F3EF] border-[#29242A] dark:border-[#783B4B]'
                      : 'bg-white dark:bg-[#221D23] text-[#29242A]/75 dark:text-[#F7F3EF]/75 border-[#29242A]/12 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/28 dark:hover:border-[#F7F3EF]/28',
                  ].join(' ')}
                >
                  Semua
                </button>
                {JOURNAL_MOODS.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setSelectedMood(m.key)}
                    className={[
                      'rounded-xl px-3 py-2 min-h-[38px] text-xs font-medium border transition-colors',
                      selectedMood === m.key
                        ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B]'
                        : 'bg-white dark:bg-[#221D23] text-[#29242A]/75 dark:text-[#F7F3EF]/75 border-[#29242A]/12 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/28 dark:hover:border-[#F7F3EF]/28',
                    ].join(' ')}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </Card>
          </div>

          {/* Right Column: Search & Entries List */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative flex-1">
                <Search
                  className="h-4 w-4 text-[#29242A]/45 dark:text-[#F7F3EF]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul atau isi catatan refleksi..."
                  aria-label="Cari catatan jurnal"
                  className="w-full min-h-[44px] rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/16 bg-white dark:bg-[#221D23] pl-10 pr-4 py-2 text-sm text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/42 dark:placeholder:text-[#F7F3EF]/42 focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/50 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/20"
                />
              </div>

              {hasActiveFilters && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedMood('all');
                    setSelectedDate('');
                  }}
                >
                  Reset Filter
                </Button>
              )}
            </div>

            {selectedDate && (
              <p className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                Menampilkan catatan pada {formatFullIndonesianDate(parseDateString(selectedDate))}
              </p>
            )}

            {growthLoading ? (
              <div className="space-y-4">
                <SkeletonBlock className="h-36 w-full" />
                <SkeletonBlock className="h-36 w-full" />
              </div>
            ) : journals.length === 0 ? (
              <Card className="p-10 text-center space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#783B4B]/10 dark:bg-[#783B4B]/35 text-[#783B4B] dark:text-[#F7F3EF]">
                  <BookOpen className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="space-y-1.5 max-w-md mx-auto">
                  <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                    Mulai jurnal refleksi pribadi Anda
                  </h2>
                  <p className="text-sm text-[#29242A]/65 dark:text-[#F7F3EF]/65 leading-relaxed">
                    Catat pikiran, evaluasi harian, dan hal-hal yang Anda syukuri. Semua entri
                    hanya dapat dibaca oleh akun Anda sendiri.
                  </p>
                </div>
                <Button variant="primary" onClick={openCreateModal}>
                  <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
                  Tulis Refleksi Pertama
                </Button>
              </Card>
            ) : filteredEntries.length === 0 ? (
              <Card className="p-8 text-center space-y-3">
                <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
                  Tidak ada catatan jurnal yang sesuai dengan pencarian atau filter ini
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedMood('all');
                      setSelectedDate('');
                    }}
                  >
                    Tampilkan Semua Catatan
                  </Button>
                  {selectedDate && (
                    <Button variant="primary" onClick={openCreateModal}>
                      Tulis untuk Tanggal Ini
                    </Button>
                  )}
                </div>
              </Card>
            ) : (
              <div className="space-y-4">
                <AnimatePresence initial={false}>
                  {filteredEntries.map((entry) => {
                    const isExpanded = expandedIds.has(entry.id);
                    const isLongContent =
                      entry.content.split('\n').length > 5 || entry.content.length > 340;
                    const formattedDate = formatFullIndonesianDate(
                      parseDateString(entry.entryDate)
                    );

                    return (
                      <motion.div
                        key={entry.id}
                        layout={!prefersReducedMotion}
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      >
                        <Card className="p-6 space-y-4">
                          <div className="flex items-start justify-between gap-4 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-3.5">
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-medium text-[#783B4B] dark:text-[#F7F3EF] tabular-nums">
                                  {formattedDate}
                                </span>
                                <span
                                  aria-hidden="true"
                                  className="text-[#29242A]/30 dark:text-[#F7F3EF]/30"
                                >
                                  ·
                                </span>
                                <span className="font-medium text-[#29242A]/70 dark:text-[#F7F3EF]/70">
                                  Suasana: {getJournalMoodLabel(entry.mood)}
                                </span>
                              </div>
                              <h3 className="text-lg font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF]">
                                {entry.title}
                              </h3>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => openEditModal(entry)}
                                aria-label={`Edit catatan ${entry.title}`}
                                className="flex h-10 w-10 items-center justify-center rounded-xl text-[#29242A]/65 dark:text-[#F7F3EF]/65 hover:bg-[#29242A]/6 dark:hover:bg-[#F7F3EF]/10 hover:text-[#29242A] dark:hover:text-[#F7F3EF] transition-colors"
                              >
                                <Pencil className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEntryToDelete(entry)}
                                aria-label={`Hapus catatan ${entry.title}`}
                                className="flex h-10 w-10 items-center justify-center rounded-xl text-[#29242A]/65 dark:text-[#F7F3EF]/65 hover:bg-[#783B4B]/10 dark:hover:bg-[#783B4B]/30 hover:text-[#783B4B] dark:hover:text-[#F7F3EF] transition-colors"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          </div>

                          <JournalContentRenderer
                            content={entry.content}
                            compact={isLongContent && !isExpanded}
                          />

                          {isLongContent && (
                            <button
                              type="button"
                              onClick={() => toggleExpand(entry.id)}
                              className="text-xs font-semibold text-[#783B4B] dark:text-[#F7F3EF] hover:underline underline-offset-4"
                            >
                              {isExpanded ? 'Ringkas tampilan' : 'Baca selengkapnya'}
                            </button>
                          )}
                        </Card>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>

      <JournalEditorModal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        onSubmit={handleSubmitEditor}
        initialEntry={editingEntry}
        defaultDate={selectedDate || getTodayDateString()}
      />

      <Modal
        open={Boolean(entryToDelete)}
        onClose={() => !deleting && setEntryToDelete(null)}
        title="Hapus Catatan Jurnal?"
        description={
          entryToDelete
            ? `Catatan "${entryToDelete.title}" akan dihapus secara permanen dari akun Anda.`
            : undefined
        }
      >
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <Button
            variant="outline"
            onClick={() => setEntryToDelete(null)}
            disabled={deleting}
          >
            Batal
          </Button>
          <Button variant="primary" loading={deleting} onClick={handleConfirmDelete}>
            Hapus Catatan
          </Button>
        </div>
      </Modal>
    </GrowthLayout>
  );
}
