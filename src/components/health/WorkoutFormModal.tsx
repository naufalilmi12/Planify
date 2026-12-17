import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { Modal } from '@/src/components/ui/Modal';
import type { Workout, WorkoutCategory, WorkoutFormValues } from '@/src/types/health';
import { getTodayDateString } from '@/src/utils/date';
import { getUserFriendlyErrorMessage } from '@/src/utils/firestoreError';
import { WORKOUT_CATEGORIES } from '@/src/utils/health';
import {
  VALIDATION_LIMITS,
  validateHealthDuration,
  validateHealthNotes,
  validateRequiredDateStr,
  validateTimeHHMM,
  validateWorkoutTitle,
} from '@/src/utils/validation';

interface WorkoutFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: WorkoutFormValues) => Promise<void>;
  initialWorkout?: Workout | null;
  defaultDate?: string;
}

const DURATION_PRESETS = [20, 30, 45, 60, 90] as const;

export function WorkoutFormModal({
  open,
  onClose,
  onSubmit,
  initialWorkout,
  defaultDate,
}: WorkoutFormModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<WorkoutCategory>('Strength');
  const [date, setDate] = useState(getTodayDateString());
  const [scheduledTime, setScheduledTime] = useState('');
  const [durationStr, setDurationStr] = useState('45');
  const [notes, setNotes] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('07:00');

  const [titleError, setTitleError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [durationError, setDurationError] = useState<string | null>(null);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [reminderError, setReminderError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialWorkout) {
      setTitle(initialWorkout.title);
      setCategory(initialWorkout.category);
      setDate(initialWorkout.date);
      setScheduledTime(initialWorkout.scheduledTime || '');
      setDurationStr(String(initialWorkout.durationMinutes));
      setNotes(initialWorkout.notes);
      setReminderEnabled(Boolean(initialWorkout.reminderEnabled));
      setReminderTime(initialWorkout.reminderTime || initialWorkout.scheduledTime || '07:00');
    } else {
      setTitle('');
      setCategory('Strength');
      setDate(defaultDate || getTodayDateString());
      setScheduledTime('');
      setDurationStr('45');
      setNotes('');
      setReminderEnabled(false);
      setReminderTime('07:00');
    }
    setTitleError(null);
    setDateError(null);
    setDurationError(null);
    setNotesError(null);
    setReminderError(null);
    setSubmitError(null);
  }, [open, initialWorkout, defaultDate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const durationNum = Number(durationStr);

    const tErr = validateWorkoutTitle(title);
    const dErr = validateRequiredDateStr(date, 'Tanggal latihan');
    const durErr = validateHealthDuration(durationNum);
    const nErr = validateHealthNotes(notes);
    const remErr = reminderEnabled ? validateTimeHHMM(reminderTime, 'Jam pengingat') : null;

    setTitleError(tErr);
    setDateError(dErr);
    setDurationError(durErr);
    setNotesError(nErr);
    setReminderError(remErr);
    if (tErr || dErr || durErr || nErr || remErr) return;

    setSaving(true);
    setSubmitError(null);
    try {
      await onSubmit({
        title,
        category,
        date,
        durationMinutes: Math.round(durationNum),
        notes,
        scheduledTime,
        reminderEnabled,
        reminderTime: reminderEnabled ? reminderTime : '',
      });
      onClose();
    } catch (err) {
      setSubmitError(getUserFriendlyErrorMessage(err, 'Gagal menyimpan jadwal latihan.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      title={initialWorkout ? 'Edit Jadwal Latihan' : 'Jadwal Latihan Baru'}
      description="Rencanakan sesi latihan beserta kategori, tanggal, dan target durasi."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nama Latihan"
          placeholder="Contoh: Upper Body Push & Core"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (titleError) setTitleError(null);
          }}
          error={titleError}
          maxLength={VALIDATION_LIMITS.WORKOUT_TITLE_MAX}
          autoFocus
        />

        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
            Kategori
          </span>
          <div className="grid grid-cols-2 gap-2">
            {WORKOUT_CATEGORIES.map((cat) => {
              const selected = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={[
                    'rounded-xl px-3.5 py-2.5 min-h-[44px] text-xs font-medium border transition-colors text-center',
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="Tanggal Latihan"
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              if (dateError) setDateError(null);
            }}
            error={dateError}
          />

          <Input
            label="Jam Latihan (Opsional)"
            type="time"
            value={scheduledTime}
            onChange={(e) => setScheduledTime(e.target.value)}
          />

          <Input
            label="Durasi (Menit)"
            type="number"
            min={1}
            max={VALIDATION_LIMITS.HEALTH_DURATION_MAX}
            value={durationStr}
            onChange={(e) => {
              setDurationStr(e.target.value);
              if (durationError) setDurationError(null);
            }}
            error={durationError}
          />
        </div>

        <div className="rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-[#F7F3EF]/70 dark:bg-[#221D23] px-3.5 py-3 space-y-2.5">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-xs font-medium text-[#29242A] dark:text-[#F7F3EF]">
              Aktifkan pengingat sesi latihan
            </span>
            <input
              type="checkbox"
              checked={reminderEnabled}
              onChange={(e) => {
                setReminderEnabled(e.target.checked);
                if (e.target.checked && scheduledTime) {
                  setReminderTime(scheduledTime);
                }
                setReminderError(null);
              }}
              className="h-4 w-4 accent-[#783B4B]"
            />
          </label>
          {reminderEnabled && (
            <Input
              label="Jam Pengingat Latihan"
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

        <div className="flex flex-wrap items-center gap-1.5">
          {DURATION_PRESETS.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => {
                setDurationStr(String(mins));
                if (durationError) setDurationError(null);
              }}
              className={[
                'rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors tabular-nums',
                Number(durationStr) === mins
                  ? 'bg-[#29242A] dark:bg-[#783B4B] text-[#F7F3EF] border-[#29242A] dark:border-[#783B4B]'
                  : 'bg-white dark:bg-[#221D23] text-[#29242A]/75 dark:text-[#F7F3EF]/75 border-[#29242A]/14 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/30 dark:hover:border-[#F7F3EF]/30',
              ].join(' ')}
            >
              {mins} mnt
            </button>
          ))}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="workout-notes"
            className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]"
          >
            Catatan Latihan (Opsional)
          </label>
          <textarea
            id="workout-notes"
            rows={3}
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
              if (notesError) setNotesError(null);
            }}
            placeholder="Daftar gerakan, set/repetisi, intensitas, atau fokus pemulihan..."
            maxLength={VALIDATION_LIMITS.HEALTH_NOTES_MAX}
            className="w-full rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-4 py-2.5 text-sm text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/40 dark:placeholder:text-[#F7F3EF]/40 focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/50 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/25 dark:focus:ring-[#F7F3EF]/20"
          />
          {notesError && (
            <p role="alert" className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
              {notesError}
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

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" variant="primary" loading={saving}>
            {initialWorkout ? 'Simpan Perubahan' : 'Simpan Jadwal'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
