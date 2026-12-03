import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { Modal } from '@/src/components/ui/Modal';
import type { SleepFormValues, SleepLog, SleepQuality } from '@/src/types/health';
import { getTodayDateString } from '@/src/utils/date';
import { getUserFriendlyErrorMessage } from '@/src/utils/firestoreError';
import {
  SLEEP_QUALITY_OPTIONS,
  calculateSleepDurationMinutes,
  formatDurationHoursMinutes,
} from '@/src/utils/health';
import {
  VALIDATION_LIMITS,
  validateHealthNotes,
  validateRequiredDateStr,
  validateTimeHHMM,
} from '@/src/utils/validation';

interface SleepFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: SleepFormValues) => Promise<void>;
  initialLog?: SleepLog | null;
  defaultDate?: string;
}

export function SleepFormModal({
  open,
  onClose,
  onSubmit,
  initialLog,
  defaultDate,
}: SleepFormModalProps) {
  const [date, setDate] = useState(getTodayDateString());
  const [bedTime, setBedTime] = useState('22:30');
  const [wakeTime, setWakeTime] = useState('06:00');
  const [quality, setQuality] = useState<SleepQuality>('baik');
  const [notes, setNotes] = useState('');

  const [dateError, setDateError] = useState<string | null>(null);
  const [bedError, setBedError] = useState<string | null>(null);
  const [wakeError, setWakeError] = useState<string | null>(null);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialLog) {
      setDate(initialLog.date);
      setBedTime(initialLog.bedTime);
      setWakeTime(initialLog.wakeTime);
      setQuality(initialLog.quality);
      setNotes(initialLog.notes);
    } else {
      setDate(defaultDate || getTodayDateString());
      setBedTime('22:30');
      setWakeTime('06:00');
      setQuality('baik');
      setNotes('');
    }
    setDateError(null);
    setBedError(null);
    setWakeError(null);
    setNotesError(null);
    setSubmitError(null);
  }, [open, initialLog, defaultDate]);

  const computedMinutes = useMemo(
    () => calculateSleepDurationMinutes(bedTime, wakeTime),
    [bedTime, wakeTime]
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const dErr = validateRequiredDateStr(date, 'Tanggal bangun');
    const bErr = validateTimeHHMM(bedTime, 'Waktu tidur');
    const wErr = validateTimeHHMM(wakeTime, 'Waktu bangun');
    const nErr = validateHealthNotes(notes);

    setDateError(dErr);
    setBedError(bErr);
    setWakeError(wErr);
    setNotesError(nErr);
    if (dErr || bErr || wErr || nErr) return;

    setSaving(true);
    setSubmitError(null);
    try {
      await onSubmit({
        date,
        bedTime,
        wakeTime,
        quality,
        notes,
      });
      onClose();
    } catch (err) {
      setSubmitError(getUserFriendlyErrorMessage(err, 'Gagal menyimpan catatan tidur.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      title={initialLog ? 'Edit Catatan Tidur' : 'Catat Waktu Tidur'}
      description="Masukkan jam tidur dan jam bangun; durasi tidur dihitung secara otomatis."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Tanggal Bangun"
          type="date"
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            if (dateError) setDateError(null);
          }}
          error={dateError}
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Waktu Tidur"
            type="time"
            value={bedTime}
            onChange={(e) => {
              setBedTime(e.target.value);
              if (bedError) setBedError(null);
            }}
            error={bedError}
          />
          <Input
            label="Waktu Bangun"
            type="time"
            value={wakeTime}
            onChange={(e) => {
              setWakeTime(e.target.value);
              if (wakeError) setWakeError(null);
            }}
            error={wakeError}
          />
        </div>

        <div className="rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#231E24] px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-medium text-[#29242A]/68 dark:text-[#F7F3EF]/68">
            Durasi tidur otomatis
          </span>
          <span className="text-sm font-semibold text-[#783B4B] dark:text-[#F7F3EF] tabular-nums">
            {computedMinutes > 0 ? formatDurationHoursMinutes(computedMinutes) : '–'}
          </span>
        </div>

        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
            Kualitas Tidur
          </span>
          <div className="grid grid-cols-2 gap-2">
            {SLEEP_QUALITY_OPTIONS.map((opt) => {
              const selected = quality === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setQuality(opt.key)}
                  className={[
                    'rounded-xl px-3 py-2.5 min-h-[44px] border text-left transition-colors',
                    selected
                      ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B]'
                      : 'bg-white dark:bg-[#221D23] text-[#29242A] dark:text-[#F7F3EF] border-[#29242A]/14 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/30 dark:hover:border-[#F7F3EF]/30',
                  ].join(' ')}
                >
                  <p className="text-xs font-semibold leading-tight">{opt.label}</p>
                  <p
                    className={[
                      'text-[11px] leading-tight mt-0.5 truncate',
                      selected
                        ? 'text-[#F7F3EF]/80'
                        : 'text-[#29242A]/55 dark:text-[#F7F3EF]/60',
                    ].join(' ')}
                  >
                    {opt.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="sleep-notes"
            className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]"
          >
            Catatan Kualitas Tidur (Opsional)
          </label>
          <textarea
            id="sleep-notes"
            rows={2}
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
              if (notesError) setNotesError(null);
            }}
            placeholder="Misal: tidur nyenyak tanpa terjaga, suasana kamar sejuk..."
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
            {initialLog ? 'Simpan Perubahan' : 'Simpan Catatan Tidur'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
