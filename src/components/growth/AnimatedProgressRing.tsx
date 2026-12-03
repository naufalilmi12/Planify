import { motion, useReducedMotion } from 'motion/react';

interface AnimatedProgressRingProps {
  value: number; // 0 to 100
  size?: number;
  strokeWidth?: number;
  tone?: 'ivory' | 'charcoal';
  label?: string;
}

export function AnimatedProgressRing({
  value,
  size = 64,
  strokeWidth = 5,
  tone = 'ivory',
  label,
}: AnimatedProgressRingProps) {
  const prefersReducedMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const trackClass =
    tone === 'charcoal'
      ? 'stroke-[#F7F3EF]/20'
      : 'stroke-[#29242A]/12 dark:stroke-[#F7F3EF]/18';
  const indicatorClass = tone === 'charcoal' ? 'stroke-[#F7F3EF]' : 'stroke-[#783B4B]';
  const textColor =
    tone === 'charcoal' ? 'text-[#F7F3EF]' : 'text-[#29242A] dark:text-[#F7F3EF]';

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? `Progres ${clamped}%`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className={trackClass}
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className={indicatorClass}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={false}
          animate={{ strokeDashoffset }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.45, ease: [0.16, 1, 0.3, 1] }
          }
        />
      </svg>

      <span
        className={[
          'absolute font-semibold tabular-nums',
          size >= 80 ? 'text-base' : 'text-xs',
          textColor,
        ].join(' ')}
      >
        {clamped}%
      </span>
    </div>
  );
}
