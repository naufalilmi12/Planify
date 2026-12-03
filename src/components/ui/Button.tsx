import { type ButtonHTMLAttributes, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Loader2 } from 'lucide-react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#783B4B] text-[#F7F3EF] hover:bg-[#66313F] border border-[#783B4B]',
  secondary:
    'bg-[#29242A] text-[#F7F3EF] hover:bg-[#3A333B] border border-[#29242A] dark:bg-[#F7F3EF] dark:text-[#29242A] dark:border-[#F7F3EF] dark:hover:bg-[#F7F3EF]/90',
  outline:
    'bg-transparent text-[#29242A] border border-[#29242A]/20 hover:bg-[#29242A]/5 hover:border-[#29242A]/35 dark:text-[#F7F3EF] dark:border-[#F7F3EF]/24 dark:hover:bg-[#F7F3EF]/10 dark:hover:border-[#F7F3EF]/40',
  ghost:
    'bg-transparent text-[#29242A]/80 border border-transparent hover:bg-[#29242A]/6 hover:text-[#29242A] dark:text-[#F7F3EF]/80 dark:hover:bg-[#F7F3EF]/10 dark:hover:text-[#F7F3EF]',
};

export function Button({
  variant = 'primary',
  loading = false,
  fullWidth = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const prefersReducedMotion = useReducedMotion();
  const isDisabled = disabled || loading;

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      whileTap={prefersReducedMotion || isDisabled ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
      className={[
        'inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 min-h-[44px] text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...(props as Record<string, unknown>)}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />}
      <span>{children}</span>
    </motion.button>
  );
}
