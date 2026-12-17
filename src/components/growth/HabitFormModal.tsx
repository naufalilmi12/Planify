import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { Modal } from '@/src/components/ui/Modal';
import type { Habit, HabitFormValues, HabitScheduleType } from '@/src/types/growth';
import { getUserFriendlyErrorMessage } from '@/src/utils/firestoreError';
import { HABIT_CATEGORIES, WEEKDAY_OPTIONS } from '@/src/utils/habits';
import {
  VALIDATION_LIMITS,
  validateHabitDescription,
  validateHabitTitle,
  validateTimeHHMM,
} from '@/src/utils/validation';

interface HabitFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: HabitFormValues) => Promise<void>;
  initialHabit?: Habit | null;
}

export function HabitFormModal({
  open,
  onClose,
  onSubmit,
  initialHabit,
}: HabitFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>(HABIT_CATEGORIES[0]);
  const [scheduleType, setScheduleType] = useState<HabitScheduleType>('daily');
  const [scheduledDays, setScheduledDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('08:00');

  const [titleError, setTitleError] = useState<string | null>(null);
  const [descError, setDescError] = useState<string | null>(null);
  const [daysError, setDaysError] = useState<string | null>(null);
  const [reminderError, setReminderError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialHabit) {
      setTitle(initialHabit.title);
      setDescription(initialHabit.description);
      setCategory(initialHabit.category || HABIT_CATEGORIES[0]);
      setScheduleType(initialHabit.scheduleType);
      setScheduledDays(
        initialHabit.scheduledDays.length > 0
          ? initialHabit.scheduledDays
          : [1, 2, 3, 4, 5]
      );
      setReminderEnabled(Boolean(initialHabit.reminderEnabled));
      setReminderTime(initialHabit.reminderTime || '08:00');
    } else {
      setTitle('');
      setDescription('');
      setCategory(HABIT_CATEGORIES[0]);
      setScheduleType('daily');
      setScheduledDays([1, 2, 3, 4, 5]);
      setReminderEnabled(false);
      setReminderTime('08:00');
    }
    setTitleError(null);
    setDescError(null);
    setDaysError(null);
    setReminderError(null);
    setSubmitError(null);
  }, [open, initialHabit]);

  const toggleWeekday = (day: number) => {
    setDaysError(null);
    setScheduledDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const tErr = validateHabitTitle(title);
    const dErr = validateHabitDescription(description);
    const dayErr =
      scheduleType === 'custom' && scheduledDays.length === 0
        ? 'Pilih minimal satu hari pelaksanaan.'
        : null;
    const remErr = reminderEnabled ? validateTimeHHMM(reminderTime, 'Jam pengingat') : null;

    setTitleError(tErr);
    setDescError(dErr);
    setDaysError(dayErr);
    setReminderError(remErr);
    if (tErr || dErr || dayErr || remErr) return;

    setSaving(true);
    setSubmitError(null);
    try {
      await onSubmit({
        title,
        description,
        category,
        scheduleType,
        scheduledDays: scheduleType === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : scheduledDays,
        reminderEnabled,
        reminderTime: reminderEnabled ? reminderTime : '',
      });
      onClose();
    } catch (err) {
      setSubmitError(getUserFriendlyErrorMessage(err, 'Gagal menyimpan kebiasaan.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      title={initialHabit ? 'Edit Kebiasaan' : 'Kebiasaan Baru'}
      description="Tetapkan rutinitas yang ingin Anda bangun secara konsisten."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nama Kebiasaan"
          placeholder="Contoh: Membaca 20 halaman buku"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (titleError) setTitleError(null);
          }}
          error={titleError}
          maxLength={VALIDATION_LIMITS.HABIT_TITLE_MAX}
          autoFocus
        />

        <div className="space-y-1.5">
          <label
            htmlFor="habit-description"
            className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]"
          >
            Deskripsi (Opsional)
          </label>
          <textarea
            id="habit-description"
            rows={2}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (descError) setDescError(null);
            }}
            placeholder="Catatan pemicu, waktu terbaik, atau alasan kebiasaan ini penting..."
            maxLength={VALIDATION_LIMITS.HABIT_DESC_MAX}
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
            {HABIT_CATEGORIES.map((cat) => {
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

        <div className="space-y-2">
          <span className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
            Jadwal Pelaksanaan
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setScheduleType('daily');
                setDaysError(null);
              }}
              className={[
                'rounded-xl px-4 py-2.5 min-h-[44px] text-xs font-medium border transition-colors',
                scheduleType === 'daily'
                  ? 'bg-[#29242A] dark:bg-[#783B4B] text-[#F7F3EF] border-[#29242A] dark:border-[#783B4B]'
                  : 'bg-white dark:bg-[#221D23] text-[#29242A]/80 dark:text-[#F7F3EF]/80 border-[#29242A]/14 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/30 dark:hover:border-[#F7F3EF]/30',
              ].join(' ')}
            >
              Setiap Hari
            </button>
            <button
              type="button"
              onClick={() => setScheduleType('custom')}
              className={[
                'rounded-xl px-4 py-2.5 min-h-[44px] text-xs font-medium border transition-colors',
                scheduleType === 'custom'
                  ? 'bg-[#29242A] dark:bg-[#783B4B] text-[#F7F3EF] border-[#29242A] dark:border-[#783B4B]'
                  : 'bg-white dark:bg-[#221D23] text-[#29242A]/80 dark:text-[#F7F3EF]/80 border-[#29242A]/14 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/30 dark:hover:border-[#F7F3EF]/30',
              ].join(' ')}
            >
              Hari Tertentu
            </button>
          </div>

          {scheduleType === 'custom' && (
            <div className="pt-1 space-y-1.5">
              <div className="grid grid-cols-7 gap-1.5">
                {WEEKDAY_OPTIONS.map((w) => {
                  const active = scheduledDays.includes(w.day);
                  return (
                    <button
                      key={w.day}
                      type="button"
                      onClick={() => toggleWeekday(w.day)}
                      aria-label={w.full}
                      aria-pressed={active}
                      className={[
                        'rounded-xl py-2.5 min-h-[44px] text-xs font-medium border transition-colors',
                        active
                          ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B]'
                          : 'bg-white dark:bg-[#221D23] text-[#29242A]/75 dark:text-[#F7F3EF]/75 border-[#29242A]/14 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/30 dark:hover:border-[#F7F3EF]/30',
                      ].join(' ')}
                    >
                      {w.short}
                    </button>
                  );
                })}
              </div>
              {daysError && (
                <p role="alert" className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                  {daysError}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-[#F7F3EF]/70 dark:bg-[#221D23] px-3.5 py-3 space-y-2.5">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-xs font-medium text-[#29242A] dark:text-[#F7F3EF]">
              Jam pengingat khusus untuk kebiasaan ini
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
            <div className="space-y-1">
              <Input
                label="Jam Pengingat"
                type="time"
                value={reminderTime}
                onChange={(e) => {
                  setReminderTime(e.target.value);
                  if (reminderError) setReminderError(null);
                }}
                error={reminderError}
              />
            </div>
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
            {initialHabit ? 'Simpan Perubahan' : 'Buat Kebiasaan'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
