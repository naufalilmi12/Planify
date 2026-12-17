import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { Modal } from '@/src/components/ui/Modal';
import type { Goal, GoalFormValues } from '@/src/types/growth';
import { getUserFriendlyErrorMessage } from '@/src/utils/firestoreError';
import { GOAL_CATEGORIES } from '@/src/utils/habits';
import {
  VALIDATION_LIMITS,
  validateGoalDescription,
  validateGoalTitle,
  validateTimeHHMM,
} from '@/src/utils/validation';

interface GoalFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: GoalFormValues) => Promise<void>;
  initialGoal?: Goal | null;
}

export function GoalFormModal({
  open,
  onClose,
  onSubmit,
  initialGoal,
}: GoalFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>(GOAL_CATEGORIES[0]);
  const [targetDate, setTargetDate] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('09:00');

  const [titleError, setTitleError] = useState<string | null>(null);
  const [descError, setDescError] = useState<string | null>(null);
  const [reminderError, setReminderError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialGoal) {
      setTitle(initialGoal.title);
      setDescription(initialGoal.description);
      setCategory(initialGoal.category || GOAL_CATEGORIES[0]);
      setTargetDate(initialGoal.targetDate || '');
      setReminderEnabled(Boolean(initialGoal.reminderEnabled));
      setReminderTime(initialGoal.reminderTime || '09:00');
    } else {
      setTitle('');
      setDescription('');
      setCategory(GOAL_CATEGORIES[0]);
      setTargetDate('');
      setReminderEnabled(false);
      setReminderTime('09:00');
    }
    setTitleError(null);
    setDescError(null);
    setReminderError(null);
    setSubmitError(null);
  }, [open, initialGoal]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const tErr = validateGoalTitle(title);
    const dErr = validateGoalDescription(description);
    const remErr = reminderEnabled ? validateTimeHHMM(reminderTime, 'Jam pengingat') : null;
    setTitleError(tErr);
    setDescError(dErr);
    setReminderError(remErr);
    if (tErr || dErr || remErr) return;

    setSaving(true);
    setSubmitError(null);
    try {
      await onSubmit({
        title,
        description,
        category,
        targetDate,
        reminderEnabled,
        reminderTime: reminderEnabled ? reminderTime : '',
      });
      onClose();
    } catch (err) {
      setSubmitError(getUserFriendlyErrorMessage(err, 'Gagal menyimpan tujuan.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      title={initialGoal ? 'Edit Tujuan' : 'Tujuan Baru'}
      description="Rumuskan target yang jelas beserta tenggat waktu pencapaiannya."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Judul Tujuan"
          placeholder="Contoh: Meluncurkan portofolio desain pribadi"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (titleError) setTitleError(null);
          }}
          error={titleError}
          maxLength={VALIDATION_LIMITS.GOAL_TITLE_MAX}
          autoFocus
        />

        <div className="space-y-1.5">
          <label
            htmlFor="goal-description"
            className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]"
          >
            Deskripsi &amp; Makna Tujuan (Opsional)
          </label>
          <textarea
            id="goal-description"
            rows={3}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (descError) setDescError(null);
            }}
            placeholder="Mengapa tujuan ini penting dan hasil konkret seperti apa yang diharapkan..."
            maxLength={VALIDATION_LIMITS.GOAL_DESC_MAX}
            className="w-full rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-4 py-2.5 text-sm text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/40 dark:placeholder:text-[#F7F3EF]/40 focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/50 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/25 dark:focus:ring-[#F7F3EF]/20"
          />
          {descError && (
            <p role="alert" className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
              {descError}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
            Kategori
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {GOAL_CATEGORIES.map((cat) => {
              const selected = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={[
                    'rounded-xl px-3 py-2 min-h-[40px] text-xs font-medium border transition-colors text-left truncate',
                    selected
                      ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B]'
                      : 'bg-white dark:bg-[#221D23] text-[#29242A]/80 dark:text-[#F7F3EF]/80 border-[#29242A]/14 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/30 dark:hover:border-[#F7F3EF]/30',
                  ].join(' ')}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <Input
          label="Tanggal Target (Opsional)"
          type="date"
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
          helperText="Kosongkan jika tujuan bersifat berkelanjutan tanpa tenggat tetap."
        />

        <div className="rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-[#F7F3EF]/70 dark:bg-[#221D23] px-3.5 py-3 space-y-2.5">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-xs font-medium text-[#29242A] dark:text-[#F7F3EF]">
              Aktifkan pengingat target &amp; tenggat milestone
            </span>
            <input
              type="checkbox"
              checked={reminderEnabled}
              onChange={(e) => {
                setReminderEnabled(e.target.checked);
                setReminderError(null);
              }}
              className="h-4 w-4 accent-[#783B4B]"
            />
          </label>
          {reminderEnabled && (
            <Input
              label="Jam Pengingat Target"
              type="time"
              value={reminderTime}
              onChange={(e) => {
                setReminderTime(e.target.value);
                if (reminderError) setReminderError(null);
              }}
              error={reminderError}
            />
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

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" variant="primary" loading={saving}>
            {initialGoal ? 'Simpan Perubahan' : 'Buat Tujuan'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
