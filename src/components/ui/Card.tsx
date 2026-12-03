import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  tone?: 'paper' | 'ivory' | 'charcoal';
}

export function Card({ children, className = '', tone = 'paper' }: CardProps) {
  const toneClasses =
    tone === 'charcoal'
      ? 'bg-[#29242A] text-[#F7F3EF] border-[#29242A] dark:bg-[#1E1A20] dark:border-[#F7F3EF]/14'
      : tone === 'ivory'
        ? 'bg-[#F7F3EF] text-[#29242A] border-[#29242A]/12 dark:bg-[#231E24] dark:text-[#F7F3EF] dark:border-[#F7F3EF]/12'
        : 'bg-white text-[#29242A] border-[#29242A]/12 dark:bg-[#322C33] dark:text-[#F7F3EF] dark:border-[#F7F3EF]/14';

  return (
    <div
      className={['rounded-2xl border p-6', toneClasses, className].filter(Boolean).join(' ')}
    >
      {children}
    </div>
  );
}
