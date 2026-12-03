import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Bold,
  CheckCircle2,
  Eye,
  Heading2,
  Italic,
  List,
  PenLine,
  Quote,
} from 'lucide-react';
import { JournalContentRenderer } from '@/src/components/growth/JournalContentRenderer';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { Modal } from '@/src/components/ui/Modal';
import type { JournalEntry, JournalFormValues, JournalMood } from '@/src/types/growth';
import { getTodayDateString } from '@/src/utils/date';
import { getUserFriendlyErrorMessage } from '@/src/utils/firestoreError';
import { JOURNAL_MOODS } from '@/src/utils/journal';
import {
  VALIDATION_LIMITS,
  validateJournalContent,
  validateJournalTitle,
} from '@/src/utils/validation';

interface JournalEditorModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: JournalFormValues) => Promise<void>;
  initialEntry?: JournalEntry | null;
  defaultDate?: string;
}

export function JournalEditorModal({
  open,
  onClose,
  onSubmit,
  initialEntry,
  defaultDate,
}: JournalEditorModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [entryDate, setEntryDate] = useState(getTodayDateString());
  const [mood, setMood] = useState<JournalMood>('tenang');
  const [editorMode, setEditorMode] = useState<'write' | 'preview'>('write');

  const [titleError, setTitleError] = useState<string | null>(null);
  const [contentError, setContentError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialEntry) {
      setTitle(initialEntry.title);
      setContent(initialEntry.content);
      setEntryDate(initialEntry.entryDate);
      setMood(initialEntry.mood);
    } else {
      setTitle('');
      setContent('');
      setEntryDate(defaultDate || getTodayDateString());
      setMood('tenang');
    }
    setEditorMode('write');
    setTitleError(null);
    setContentError(null);
    setSubmitError(null);
    setSavedNotice(false);
  }, [open, initialEntry, defaultDate]);

  const applyFormat = (type: 'bold' | 'italic' | 'heading' | 'list' | 'quote') => {
    const el = textareaRef.current;
    if (!el) return;

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end);
    const before = content.slice(0, start);
    const after = content.slice(end);

    let replacement = '';
    let cursorOffset = 0;

    if (type === 'bold') {
      const inner = selected || 'teks tebal';
      replacement = `**${inner}**`;
      cursorOffset = selected ? replacement.length : 2;
    } else if (type === 'italic') {
      const inner = selected || 'teks miring';
      replacement = `*${inner}*`;
      cursorOffset = selected ? replacement.length : 1;
    } else if (type === 'heading') {
      const prefix = before.length > 0 && !before.endsWith('\n') ? '\n' : '';
      const inner = selected || 'Subjudul Refleksi';
      replacement = `${prefix}## ${inner}`;
      cursorOffset = replacement.length;
    } else if (type === 'list') {
      const prefix = before.length > 0 && !before.endsWith('\n') ? '\n' : '';
      const inner = selected || 'Poin refleksi';
      replacement = `${prefix}- ${inner}`;
      cursorOffset = replacement.length;
    } else {
      const prefix = before.length > 0 && !before.endsWith('\n') ? '\n' : '';
      const inner = selected || 'Kutipan bermakna';
      replacement = `${prefix}> ${inner}`;
      cursorOffset = replacement.length;
    }

    const updated = `${before}${replacement}${after}`;
    setContent(updated);
    if (contentError) setContentError(null);

    requestAnimationFrame(() => {
      el.focus();
      const nextPos = start + cursorOffset;
      el.setSelectionRange(nextPos, nextPos);
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const tErr = validateJournalTitle(title);
    const cErr = validateJournalContent(content);
    setTitleError(tErr);
    setContentError(cErr);
    if (tErr || cErr) return;

    setSaving(true);
    setSubmitError(null);
    try {
      await onSubmit({
        title,
        content,
        entryDate: entryDate || getTodayDateString(),
        mood,
      });
      setSavedNotice(true);
      setTimeout(() => {
        onClose();
      }, 360);
    } catch (err) {
      setSubmitError(getUserFriendlyErrorMessage(err, 'Gagal menyimpan jurnal.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      size="lg"
      title={initialEntry ? 'Edit Catatan Jurnal' : 'Tulis Refleksi Harian'}
      description="Catatan bersifat privat dan tersimpan aman di bawah akun Anda."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8">
            <Input
              label="Judul Refleksi"
              placeholder="Contoh: Hal yang saya syukuri hari ini"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (titleError) setTitleError(null);
              }}
              error={titleError}
              maxLength={VALIDATION_LIMITS.JOURNAL_TITLE_MAX}
              autoFocus
            />
          </div>

          <div className="sm:col-span-4">
            <Input
              label="Tanggal Catatan"
              type="date"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
            Suasana Hati
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {JOURNAL_MOODS.map((item) => {
              const selected = mood === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setMood(item.key)}
                  className={[
                    'rounded-xl px-3 py-2 min-h-[44px] border text-left transition-colors',
                    selected
                      ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B]'
                      : 'bg-white dark:bg-[#221D23] text-[#29242A] dark:text-[#F7F3EF] border-[#29242A]/14 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/30 dark:hover:border-[#F7F3EF]/30',
                  ].join(' ')}
                >
                  <p className="text-xs font-semibold leading-tight">{item.label}</p>
                  <p
                    className={[
                      'text-[11px] leading-tight mt-0.5 truncate',
                      selected
                        ? 'text-[#F7F3EF]/80'
                        : 'text-[#29242A]/55 dark:text-[#F7F3EF]/60',
                    ].join(' ')}
                  >
                    {item.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Formatted Editor */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="journal-content-editor"
              className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]"
            >
              Isi Refleksi
            </label>

            <div className="inline-flex rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#221D23] p-0.5">
              <button
                type="button"
                onClick={() => setEditorMode('write')}
                className={[
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                  editorMode === 'write'
                    ? 'bg-[#29242A] dark:bg-[#783B4B] text-[#F7F3EF]'
                    : 'text-[#29242A]/70 dark:text-[#F7F3EF]/70 hover:text-[#29242A] dark:hover:text-[#F7F3EF]',
                ].join(' ')}
              >
                <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tulis</span>
              </button>
              <button
                type="button"
                onClick={() => setEditorMode('preview')}
                className={[
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                  editorMode === 'preview'
                    ? 'bg-[#29242A] dark:bg-[#783B4B] text-[#F7F3EF]'
                    : 'text-[#29242A]/70 dark:text-[#F7F3EF]/70 hover:text-[#29242A] dark:hover:text-[#F7F3EF]',
                ].join(' ')}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pratinjau</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[#29242A]/16 dark:border-[#F7F3EF]/16 bg-white dark:bg-[#221D23] overflow-hidden">
            {editorMode === 'write' && (
              <div className="flex flex-wrap items-center gap-1 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 bg-[#F7F3EF]/60 dark:bg-[#29242A] px-2.5 py-1.5">
                <button
                  type="button"
                  onClick={() => applyFormat('heading')}
                  title="Subjudul"
                  aria-label="Sisipkan subjudul"
                  className="flex h-9 px-2.5 items-center gap-1 rounded-lg text-xs font-medium text-[#29242A]/80 dark:text-[#F7F3EF]/85 hover:bg-[#29242A]/8 dark:hover:bg-[#F7F3EF]/10"
                >
                  <Heading2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Judul</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('bold')}
                  title="Tebal"
                  aria-label="Format tebal"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#29242A]/80 dark:text-[#F7F3EF]/85 hover:bg-[#29242A]/8 dark:hover:bg-[#F7F3EF]/10"
                >
                  <Bold className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('italic')}
                  title="Miring"
                  aria-label="Format miring"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#29242A]/80 dark:text-[#F7F3EF]/85 hover:bg-[#29242A]/8 dark:hover:bg-[#F7F3EF]/10"
                >
                  <Italic className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('list')}
                  title="Daftar poin"
                  aria-label="Sisipkan daftar poin"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#29242A]/80 dark:text-[#F7F3EF]/85 hover:bg-[#29242A]/8 dark:hover:bg-[#F7F3EF]/10"
                >
                  <List className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('quote')}
                  title="Kutipan"
                  aria-label="Sisipkan kutipan"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#29242A]/80 dark:text-[#F7F3EF]/85 hover:bg-[#29242A]/8 dark:hover:bg-[#F7F3EF]/10"
                >
                  <Quote className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            <AnimatePresence mode="wait" initial={false}>
              {editorMode === 'write' ? (
                <motion.div
                  key="write"
                  initial={prefersReducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.14 }}
                >
                  <textarea
                    ref={textareaRef}
                    id="journal-content-editor"
                    rows={8}
                    value={content}
                    onChange={(e) => {
                      setContent(e.target.value);
                      if (contentError) setContentError(null);
                    }}
                    placeholder="Tuliskan pikiran, pelajaran hari ini, atau rencana esok dengan bebas..."
                    maxLength={VALIDATION_LIMITS.JOURNAL_CONTENT_MAX}
                    className="w-full bg-transparent px-4 py-3 text-sm leading-relaxed text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/40 dark:placeholder:text-[#F7F3EF]/40 focus:outline-none resize-y"
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="preview"
                  initial={prefersReducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.14 }}
                  className="min-h-[212px] p-4"
                >
                  {content.trim() ? (
                    <JournalContentRenderer content={content} />
                  ) : (
                    <p className="text-sm text-[#29242A]/45 dark:text-[#F7F3EF]/45 italic">
                      Belum ada isi untuk dipratinjau.
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {contentError && (
            <p role="alert" className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
              {contentError}
            </p>
          )}
        </div>

        {submitError && (
          <div
            role="alert"
            className="rounded-xl border border-[#783B4B]/30 dark:border-[#F7F3EF]/20 bg-[#783B4B]/8 dark:bg-[#783B4B]/30 p-3 text-xs text-[#783B4B] dark:text-[#F7F3EF]"
          >
            {submitError}
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
          <div className="min-h-[20px]">
            <AnimatePresence>
              {savedNotice && (
                <motion.span
                  initial={prefersReducedMotion ? false : { opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Catatan tersimpan aman</span>
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-2.5">
            <Button variant="outline" onClick={onClose} disabled={saving}>
              Batal
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {initialEntry ? 'Simpan Perubahan' : 'Simpan Jurnal'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
