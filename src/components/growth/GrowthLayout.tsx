import type { ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { BookOpen, Compass, Plus, Target } from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import { Button } from '@/src/components/ui/Button';
import { GROWTH_SUB_ROUTES } from '@/src/config/navigation';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';

interface GrowthLayoutProps {
  actionLabel?: string;
  onAction?: () => void;
  children: ReactNode;
}

const SUB_ICONS = {
  habits: Compass,
  goals: Target,
  journal: BookOpen,
} as const;

export function GrowthLayout({ actionLabel, onAction, children }: GrowthLayoutProps) {
  const location = useLocation();
  const { habits, goals, journals } = useWorkspaceData();

  const activeGoalsCount = goals.filter((g) => g.status === 'active').length;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-5 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h1 className="text-2xl font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF]">
                Personal Development
              </h1>
              <p className="text-sm text-[#29242A]/68 dark:text-[#F7F3EF]/72 tabular-nums">
                {habits.length} kebiasaan · {activeGoalsCount} tujuan aktif · {journals.length}{' '}
                catatan jurnal
              </p>
            </div>

            {actionLabel && onAction && (
              <Button variant="primary" onClick={onAction}>
                <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
                {actionLabel}
              </Button>
            )}
          </div>

          <nav
            aria-label="Navigasi modul Personal Development"
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
          >
            {GROWTH_SUB_ROUTES.map((sub) => {
              const Icon = SUB_ICONS[sub.key];
              const isHabitsAlias = sub.key === 'habits' && location.pathname === '/growth';
              const isSubMatch = location.pathname.startsWith(sub.path);
              const active = isHabitsAlias || isSubMatch;

              return (
                <NavLink
                  key={sub.key}
                  to={sub.path}
                  className={[
                    'inline-flex items-center gap-2 rounded-xl px-4 py-2.5 min-h-[44px] text-xs font-medium whitespace-nowrap shrink-0 transition-colors',
                    active
                      ? 'bg-[#29242A] text-[#F7F3EF] dark:bg-[#783B4B] dark:text-[#F7F3EF]'
                      : 'bg-white dark:bg-[#322C33] border border-[#29242A]/12 dark:border-[#F7F3EF]/14 text-[#29242A]/78 dark:text-[#F7F3EF]/80 hover:border-[#29242A]/28 dark:hover:border-[#F7F3EF]/35 hover:text-[#29242A] dark:hover:text-[#F7F3EF]',
                  ].join(' ')}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{sub.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {children}
      </div>
    </AppShell>
  );
}
