import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { Modal } from '@/src/components/ui/Modal';
import type { ActivityFormValues, ActivityLog } from '@/src/types/health';
import { getTodayDateString } from '@/src/utils/date';
import { getUserFriendlyErrorMessage } from '@/src/utils/firestoreError';
import { ACTIVITY_TYPE_PRESETS } from '@/src/utils/health';
import {
  VALIDATION_LIMITS,
  validateActivityType,
  validateHealthDuration,
  validateHealthNotes,
  validateRequiredDateStr,
} from '@/src/utils/validation';

interface ActivityFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: ActivityFormValues) => Promise<void>;
  initialActivity?: ActivityLog | null;
  defaultDate?: string;
}

const DURATION_PRESETS = [15, 30, 45, 60, 90] as const;

export function ActivityFormModal({
  open,
  onClose,
  onSubmit,
  initialActivity,
  defaultDate,
}: ActivityFormModalProps) {
  const [activityType, setActivityType] = useState('Jalan Kaki');
  const [durationStr, setDurationStr] = useState('30');
  const [date, setDate] = useState(getTodayDateString());
  const [notes, setNotes] = useState('');

  const [typeError, setTypeError] = useState<string | null>(null);
  const [durationError, setDurationError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialActivity) {
      setActivityType(initialActivity.activityType);
      setDurationStr(String(initialActivity.durationMinutes));
      setDate(initialActivity.date);
      setNotes(initialActivity.notes);
    } else {
      setActivityType('Jalan Kaki');
      setDurationStr('30');
      setDate(defaultDate || getTodayDateString());
      setNotes('');
    }
    setTypeError(null);
    setDurationError(null);
    setDateError(null);
    setNotesError(null);
    setSubmitError(null);
  }, [open, initialActivity, defaultDate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const durNum = Number(durationStr);

    const tErr = validateActivityType(activityType);
    const durErr = validateHealthDuration(durNum);
    const dErr = validateRequiredDateStr(date, 'Tanggal aktivitas');
    const nErr = validateHealthNotes(notes);

    setTypeError(tErr);
    setDurationError(durErr);
    setDateError(dErr);
    setNotesError(nErr);
    if (tErr || durErr || dErr || nErr) return;

    setSaving(true);
    setSubmitError(null);
    try {
      await onSubmit({
        activityType,
        durationMinutes: Math.round(durNum),
        date,
        notes,
      });
      onClose();
    } catch (err) {
      setSubmitError(getUserFriendlyErrorMessage(err, 'Gagal menyimpan aktivitas.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      title={initialActivity ? 'Edit Catatan Aktivitas' : 'Catat Aktivitas Harian'}
      description="Rekam gerak harian Anda beserta durasi dan catatan singkat."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Input
            label="Jenis Aktivitas"
            placeholder="Contoh: Jalan kaki pagi atau bersepeda"
            value={activityType}
            onChange={(e) => {
              setActivityType(e.target.value);
              if (typeError) setTypeError(null);
            }}
            error={typeError}
            maxLength={VALIDATION_LIMITS.ACTIVITY_TYPE_MAX}
            autoFocus
          />

          <div className="flex flex-wrap gap-1.5">
            {ACTIVITY_TYPE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setActivityType(preset);
                  if (typeError) setTypeError(null);
                }}
                className={[
                  'rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors',
                  activityType.trim().toLowerCase() === preset.toLowerCase()
                    ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B]'
                    : 'bg-white dark:bg-[#221D23] text-[#29242A]/75 dark:text-[#F7F3EF]/75 border-[#29242A]/14 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/30 dark:hover:border-[#F7F3EF]/30',
                ].join(' ')}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Tanggal"
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              if (dateError) setDateError(null);
            }}
            error={dateError}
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
            htmlFor="activity-notes"
            className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]"
          >
            Catatan (Opsional)
          </label>
          <textarea
            id="activity-notes"
            rows={3}
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
              if (notesError) setNotesError(null);
            }}
            placeholder="Jarak tempuh, rute, intensitas, atau perasaan tubuh..."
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
            {initialActivity ? 'Simpan Perubahan' : 'Simpan Aktivitas'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
