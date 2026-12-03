import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { InsightsPeriodDays } from '@/src/types/insights';
import { formatDurationHoursMinutes } from '@/src/utils/health';
import type { TrendBucketPoint } from '@/src/utils/insights';

type ChartMetricKey =
  | 'productivityScore'
  | 'tasksCompleted'
  | 'habitCompletions'
  | 'activityMinutes'
  | 'avgSleepMinutes';

interface ProductivityTrendChartProps {
  points: TrendBucketPoint[];
  periodDays: InsightsPeriodDays;
}

const METRIC_OPTIONS: {
  key: ChartMetricKey;
  label: string;
  unitLabel: string;
}[] = [
  { key: 'productivityScore', label: 'Skor Aktivitas', unitLabel: 'poin' },
  { key: 'tasksCompleted', label: 'Tugas Selesai', unitLabel: 'tugas' },
  { key: 'habitCompletions', label: 'Check-in Habit', unitLabel: 'kali' },
  { key: 'activityMinutes', label: 'Aktivitas Fisik', unitLabel: 'menit' },
  { key: 'avgSleepMinutes', label: 'Rata-rata Tidur', unitLabel: 'durasi' },
];

function formatMetricValue(metric: ChartMetricKey, value: number): string {
  if (metric === 'activityMinutes' || metric === 'avgSleepMinutes') {
    return value > 0 ? formatDurationHoursMinutes(value) : '0 mnt';
  }
  return String(value);
}

export function ProductivityTrendChart({ points, periodDays }: ProductivityTrendChartProps) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedMetric, setSelectedMetric] = useState<ChartMetricKey>('productivityScore');
  const [activeIndex, setActiveIndex] = useState<number>(Math.max(0, points.length - 1));

  useEffect(() => {
    if (points.length === 0) {
      setActiveIndex(0);
      return;
    }
    // Focus the latest bucket with non-zero activity, or fallback to the latest bucket
    let nextIdx = points.length - 1;
    for (let i = points.length - 1; i >= 0; i--) {
      if (points[i][selectedMetric] > 0) {
        nextIdx = i;
        break;
      }
    }
    setActiveIndex(nextIdx);
  }, [points, selectedMetric]);

  const maxVal = useMemo(() => {
    let max = 0;
    for (const pt of points) {
      if (pt[selectedMetric] > max) max = pt[selectedMetric];
    }
    return max;
  }, [points, selectedMetric]);

  const activePoint = points[activeIndex] ?? points[points.length - 1] ?? null;
  const activeOption = METRIC_OPTIONS.find((m) => m.key === selectedMetric) ?? METRIC_OPTIONS[0];

  const periodSummaryLabel = useMemo(() => {
    if (points.length === 0) return '0';
    if (selectedMetric === 'avgSleepMinutes') {
      const valid = points.filter((p) => p.avgSleepMinutes > 0);
      if (valid.length === 0) return 'Belum ada data tidur';
      const avg = Math.round(
        valid.reduce((sum, p) => sum + p.avgSleepMinutes, 0) / valid.length
      );
      return `Rata-rata ${formatDurationHoursMinutes(avg)}`;
    }
    const total = points.reduce((sum, p) => sum + p[selectedMetric], 0);
    if (selectedMetric === 'activityMinutes') {
      return `Total ${formatDurationHoursMinutes(total)}`;
    }
    return `Total ${total} ${activeOption.unitLabel}`;
  }, [points, selectedMetric, activeOption.unitLabel]);

  return (
    <section
      aria-label="Grafik perkembangan produktivitas dan kesehatan"
      className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF]">
            Grafik Perkembangan ({periodDays} Hari Terakhir)
          </h2>
          <p className="text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/65 tabular-nums">
            {periodDays === 90
              ? 'Dikelompokkan per minggu (M1–M13)'
              : 'Rincian harian langsung dari catatan Firestore Anda'}{' '}
            · <span className="font-semibold text-[#783B4B] dark:text-[#F7F3EF]">{periodSummaryLabel}</span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {METRIC_OPTIONS.map((option) => {
            const active = selectedMetric === option.key;
            return (
              <button
                key={option.key}
                type="button"
                onClick={() => setSelectedMetric(option.key)}
                className={[
                  'rounded-xl px-3 py-2 min-h-[38px] text-xs font-medium whitespace-nowrap shrink-0 transition-colors border',
                  active
                    ? 'bg-[#29242A] dark:bg-[#783B4B] text-[#F7F3EF] border-[#29242A] dark:border-[#783B4B]'
                    : 'bg-[#F7F3EF]/70 dark:bg-[#231E24] text-[#29242A]/75 dark:text-[#F7F3EF]/75 border-[#29242A]/10 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/28 dark:hover:border-[#F7F3EF]/30',
                ].join(' ')}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Bucket Readout */}
      {activePoint && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#29242A]/10 dark:border-[#F7F3EF]/12 bg-[#F7F3EF]/75 dark:bg-[#231E24] px-4 py-3 text-xs">
          <div className="space-y-0.5">
            <span className="text-[#29242A]/55 dark:text-[#F7F3EF]/55">Periode terpilih</span>
            <p className="text-sm font-semibold text-[#29242A] dark:text-[#F7F3EF]">
              {activePoint.rangeLabel}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 tabular-nums">
            <div>
              <span className="text-[#29242A]/55 dark:text-[#F7F3EF]/55 block">Tugas</span>
              <strong className="font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                {activePoint.tasksCompleted}
              </strong>
            </div>
            <div>
              <span className="text-[#29242A]/55 dark:text-[#F7F3EF]/55 block">Habit</span>
              <strong className="font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                {activePoint.habitCompletions}
              </strong>
            </div>
            <div>
              <span className="text-[#29242A]/55 dark:text-[#F7F3EF]/55 block">Aktivitas</span>
              <strong className="font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                {activePoint.activityMinutes > 0
                  ? formatDurationHoursMinutes(activePoint.activityMinutes)
                  : '0 mnt'}
              </strong>
            </div>
            <div>
              <span className="text-[#29242A]/55 dark:text-[#F7F3EF]/55 block">Tidur</span>
              <strong className="font-semibold text-[#783B4B] dark:text-[#F7F3EF]">
                {activePoint.avgSleepMinutes > 0
                  ? formatDurationHoursMinutes(activePoint.avgSleepMinutes)
                  : '—'}
              </strong>
            </div>
          </div>
        </div>
      )}

      {/* Bars Canvas */}
      <div className="relative pt-2">
        {maxVal === 0 && (
          <p className="mb-3 text-xs text-[#29242A]/60 dark:text-[#F7F3EF]/60">
            Belum ada catatan {activeOption.label.toLowerCase()} pada rentang {periodDays} hari
            terakhir.
          </p>
        )}

        <div className="flex items-end gap-1 sm:gap-1.5 h-44 border-b border-[#29242A]/14 dark:border-[#F7F3EF]/16 pb-1">
          {points.map((pt, idx) => {
            const val = pt[selectedMetric];
            const ratio = maxVal > 0 ? val / maxVal : 0;
            const barHeightPercent = val > 0 ? Math.max(8, Math.round(ratio * 100)) : 3;
            const isSelected = idx === activeIndex;

            return (
              <button
                key={pt.key}
                type="button"
                onClick={() => setActiveIndex(idx)}
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                aria-label={`${pt.rangeLabel}: ${formatMetricValue(selectedMetric, val)}`}
                aria-pressed={isSelected}
                className="group relative flex-1 h-full flex flex-col justify-end items-center focus-visible:outline-none"
              >
                <motion.div
                  initial={prefersReducedMotion ? false : { height: '4%' }}
                  animate={{ height: `${barHeightPercent}%` }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className={[
                    'w-full rounded-t-md transition-colors',
                    val === 0
                      ? 'bg-[#29242A]/8 dark:bg-[#F7F3EF]/10'
                      : isSelected
                        ? 'bg-[#783B4B]'
                        : 'bg-[#29242A]/25 dark:bg-[#F7F3EF]/30 group-hover:bg-[#783B4B]/70',
                  ].join(' ')}
                />
              </button>
            );
          })}
        </div>

        {/* X-Axis Labels */}
        <div className="flex items-center gap-1 sm:gap-1.5 pt-2">
          {points.map((pt, idx) => (
            <span
              key={pt.key}
              className={[
                'flex-1 text-center text-[10px] tabular-nums truncate',
                idx === activeIndex
                  ? 'font-semibold text-[#783B4B] dark:text-[#F7F3EF]'
                  : 'text-[#29242A]/50 dark:text-[#F7F3EF]/50',
              ].join(' ')}
            >
              {pt.label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
