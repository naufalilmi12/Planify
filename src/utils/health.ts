import type { SleepQuality, WorkoutCategory } from '@/src/types/health';
import { getTodayDateString } from '@/src/utils/date';
import { parseDateString } from '@/src/utils/habits';

export const WORKOUT_CATEGORIES: WorkoutCategory[] = [
  'Strength',
  'Cardio',
  'Flexibility',
  'Other',
];

export const ACTIVITY_TYPE_PRESETS = [
  'Jalan Kaki',
  'Lari',
  'Bersepeda',
  'Renang',
  'Yoga / Peregangan',
  'Latihan Rumah',
  'Pekerjaan Aktif',
  'Lainnya',
] as const;

export const SLEEP_QUALITY_OPTIONS: {
  key: SleepQuality;
  label: string;
  description: string;
}[] = [
  { key: 'sangat-baik', label: 'Sangat Baik', description: 'Bangun segar dan pulih penuh' },
  { key: 'baik', label: 'Baik', description: 'Tidur nyenyak dan cukup stabil' },
  { key: 'cukup', label: 'Cukup', description: 'Cukup istirahat meski sempat terjaga' },
  { key: 'kurang', label: 'Kurang', description: 'Kurang pulih atau tidur terganggu' },
];

export function getSleepQualityLabel(quality: SleepQuality): string {
  return SLEEP_QUALITY_OPTIONS.find((q) => q.key === quality)?.label ?? quality;
}

export function calculateSleepDurationMinutes(bedTime: string, wakeTime: string): number {
  const [bh, bm] = bedTime.split(':').map(Number);
  const [wh, wm] = wakeTime.split(':').map(Number);
  if (
    Number.isNaN(bh) ||
    Number.isNaN(bm) ||
    Number.isNaN(wh) ||
    Number.isNaN(wm)
  ) {
    return 0;
  }
  const bedTotal = bh * 60 + bm;
  const wakeTotal = wh * 60 + wm;
  let diff = wakeTotal - bedTotal;
  if (diff <= 0) {
    diff += 24 * 60;
  }
  return Math.max(1, Math.min(1440, diff));
}

export function formatDurationHoursMinutes(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours === 0) return `${mins} mnt`;
  if (mins === 0) return `${hours} jam`;
  return `${hours} jam ${mins} mnt`;
}

export function getRollingDaysWindow(
  daysCount: number = 7,
  endDateStr: string = getTodayDateString()
): { dateStr: string; shortLabel: string; dayNum: number }[] {
  const endDate = parseDateString(endDateStr);
  const formatter = new Intl.DateTimeFormat('id-ID', { weekday: 'short' });
  const result: { dateStr: string; shortLabel: string; dayNum: number }[] = [];

  for (let offset = daysCount - 1; offset >= 0; offset--) {
    const d = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate() - offset);
    result.push({
      dateStr: getTodayDateString(d),
      shortLabel: formatter.format(d),
      dayNum: d.getDate(),
    });
  }
  return result;
}
