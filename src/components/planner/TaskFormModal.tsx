import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '@/src/components/ui/Modal';
import { Input } from '@/src/components/ui/Input';
import { Button } from '@/src/components/ui/Button';
import type { PlannerTask, TaskFormValues, TaskPriority } from '@/src/types/planner';
import { VALIDATION_LIMITS, validateTaskNotes, validateTaskTitle } from '@/src/utils/validation';
import { getTodayDateString } from '@/src/utils/date';

interface TaskFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: TaskFormValues) => Promise<void>;
  initialTask?: PlannerTask | null;
  defaultDueDate?: string;
  defaultReminder?: boolean;
}

const PRIORITY_OPTIONS: { value: TaskPriority; label: string }[] = [
  { value: 'low', label: 'Rendah' },
  { value: 'medium', label: 'Sedang' },
  { value: 'high', label: 'Tinggi' },
];

export function TaskFormModal({
  open,
  onClose,
  onSubmit,
  initialTask = null,
  defaultDueDate,
  defaultReminder = false,
}: TaskFormModalProps) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState(getTodayDateString());
  const [scheduledTime, setScheduledTime] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('30');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('09:00');

  const [titleError, setTitleError] = useState<string | null>(null);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitleError(null);
    setNotesError(null);

    if (initialTask) {
      setTitle(initialTask.title);
      setNotes(initialTask.notes || '');
      setPriority(initialTask.priority);
      setDueDate(initialTask.dueDate || '');
      setScheduledTime(initialTask.scheduledTime || '');
      setDurationMinutes(String(initialTask.durationMinutes ?? 30));
      setReminderEnabled(Boolean(initialTask.reminderEnabled));
      setReminderTime(initialTask.reminderTime || initialTask.scheduledTime || '09:00');
    } else {
      setTitle('');
      setNotes('');
      setPriority('medium');
      setDueDate(defaultDueDate ?? getTodayDateString());
      setScheduledTime('');
      setDurationMinutes('30');
      setReminderEnabled(defaultReminder);
      setReminderTime('09:00');
    }
  }, [open, initialTask, defaultDueDate, defaultReminder]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    const tErr = validateTaskTitle(title);
    const nErr = validateTaskNotes(notes);
    setTitleError(tErr);
    setNotesError(nErr);
    if (tErr || nErr) return;

    const parsedDuration = Math.max(
      0,
      Math.min(VALIDATION_LIMITS.TASK_DURATION_MAX, Math.round(Number(durationMinutes) || 0))
    );

    setSaving(true);
    try {
      await onSubmit({
        title,
        notes,
        priority,
        dueDate,
        scheduledTime,
        durationMinutes: parsedDuration,
        reminderEnabled,
        reminderTime: reminderEnabled ? reminderTime || scheduledTime || '09:00' : '',
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      title={initialTask ? 'Edit Tugas' : 'Tugas Baru'}
      description={
        initialTask
          ? 'Perbarui detail tugas yang tersimpan di Cloud Firestore.'
          : 'Tambahkan tugas, jadwal, atau pengingat ke Planner Anda.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          label="Judul Tugas"
          placeholder="Contoh: Review ringkasan proyek mingguan"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (titleError) setTitleError(null);
          }}
          error={titleError}
          disabled={saving}
          required
        />

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="task-notes" className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
              Catatan (Opsional)
            </label>
            <span className="text-xs text-[#29242A]/50 dark:text-[#F7F3EF]/55 tabular-nums">
              {notes.length}/{VALIDATION_LIMITS.TASK_NOTES_MAX}
            </span>
          </div>
          <textarea
            id="task-notes"
            rows={2}
            maxLength={VALIDATION_LIMITS.TASK_NOTES_MAX}
            placeholder="Detail konteks atau langkah kerja..."
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
              if (notesError) setNotesError(null);
            }}
            disabled={saving}
            className="w-full rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-4 py-2.5 text-sm text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/40 dark:placeholder:text-[#F7F3EF]/40 focus:border-[#783B4B] focus:outline-none focus:ring-2 focus:ring-[#783B4B]/25"
          />
          {notesError && (
            <p role="alert" className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
              {notesError}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">Prioritas</span>
          <div className="grid grid-cols-3 gap-2">
            {PRIORITY_OPTIONS.map((opt) => {
              const active = priority === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPriority(opt.value)}
                  aria-pressed={active}
                  className={[
                    'min-h-[44px] rounded-xl border text-xs font-medium transition-colors',
                    active
                      ? 'border-[#783B4B] bg-[#783B4B] text-[#F7F3EF]'
                      : 'border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] text-[#29242A] dark:text-[#F7F3EF] hover:border-[#29242A]/32 dark:hover:border-[#F7F3EF]/35',
                  ].join(' ')}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="task-date" className="block text-xs font-medium text-[#29242A]/80 dark:text-[#F7F3EF]/80">
              Tanggal
            </label>
            <input
              id="task-date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              disabled={saving}
              className="w-full min-h-[44px] rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3 text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] tabular-nums focus:border-[#783B4B] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="task-time" className="block text-xs font-medium text-[#29242A]/80 dark:text-[#F7F3EF]/80">
              Jam Mulai
            </label>
            <input
              id="task-time"
              type="time"
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              disabled={saving}
              className="w-full min-h-[44px] rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3 text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] tabular-nums focus:border-[#783B4B] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="task-duration" className="block text-xs font-medium text-[#29242A]/80 dark:text-[#F7F3EF]/80">
              Durasi (mnt)
            </label>
            <input
              id="task-duration"
              type="number"
              min={0}
              max={1440}
              step={5}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              disabled={saving}
              className="w-full min-h-[44px] rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3 text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] tabular-nums focus:border-[#783B4B] focus:outline-none"
            />
          </div>
        </div>

        <div className="rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#221D23] p-3.5 space-y-3">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-xs font-medium text-[#29242A] dark:text-[#F7F3EF]">
              Aktifkan Pengingat
            </span>
            <input
              type="checkbox"
              checked={reminderEnabled}
              onChange={(e) => setReminderEnabled(e.target.checked)}
              disabled={saving}
              className="h-4 w-4 accent-[#783B4B]"
            />
          </label>

          {reminderEnabled && (
            <div className="flex items-center justify-between gap-3 border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12 pt-2.5">
              <label htmlFor="task-reminder-time" className="text-xs text-[#29242A]/72 dark:text-[#F7F3EF]/72">
                Waktu pengingat
              </label>
              <input
                id="task-reminder-time"
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                disabled={saving}
                className="min-h-[40px] rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-[#F7F3EF] dark:bg-[#2E2830] px-3 text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] tabular-nums focus:border-[#783B4B] focus:outline-none"
              />
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" variant="primary" loading={saving}>
            {initialTask ? 'Simpan Perubahan' : 'Buat Tugas'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
