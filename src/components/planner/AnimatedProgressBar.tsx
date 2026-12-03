import { motion, useReducedMotion } from 'motion/react';

interface AnimatedProgressBarProps {
  value: number; // 0 to 100
  label?: string;
  tone?: 'ivory' | 'charcoal';
}

export function AnimatedProgressBar({
  value,
  label,
  tone = 'ivory',
}: AnimatedProgressBarProps) {
  const prefersReducedMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, Math.round(value)));

  const trackClass =
    tone === 'charcoal'
      ? 'bg-[#F7F3EF]/16'
      : 'bg-[#29242A]/10 dark:bg-[#F7F3EF]/16';
  const fillClass = tone === 'charcoal' ? 'bg-[#F7F3EF]' : 'bg-[#783B4B]';

  return (
    <div
      className={['h-2 w-full overflow-hidden rounded-full', trackClass].join(' ')}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <motion.div
        initial={false}
        animate={{ width: `${clamped}%` }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.4, ease: [0.16, 1, 0.3, 1] }
        }
        className={['h-full rounded-full', fillClass].join(' ')}
      />
    </div>
  );
}
