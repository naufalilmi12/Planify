import { motion, useReducedMotion } from 'motion/react';

interface AnimatedCheckboxProps {
  checked: boolean;
  onChange: () => void;
  label: string;
  disabled?: boolean;
}

export function AnimatedCheckbox({
  checked,
  onChange,
  label,
  disabled = false,
}: AnimatedCheckboxProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className="flex h-11 w-11 -ml-2 items-center justify-center rounded-xl shrink-0 hover:bg-[#29242A]/5 dark:hover:bg-[#F7F3EF]/10 transition-colors disabled:opacity-50"
    >
      <motion.span
        initial={false}
        animate={{
          scale: checked && !prefersReducedMotion ? [1, 1.08, 1] : 1,
        }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className={[
          'flex h-5 w-5 items-center justify-center rounded-md border-[1.5px] transition-colors',
          checked
            ? 'bg-[#783B4B] border-[#783B4B]'
            : 'bg-white dark:bg-[#221D23] border-[#29242A]/28 dark:border-[#F7F3EF]/35',
        ].join(' ')}
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
        >
          <motion.path
            d="M2.5 6.2L5 8.7L9.5 3.5"
            stroke="#F7F3EF"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{
              pathLength: checked ? 1 : 0,
              opacity: checked ? 1 : 0,
            }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.2,
              ease: [0.16, 1, 0.3, 1],
            }}
          />
        </svg>
      </motion.span>
    </button>
  );
}
