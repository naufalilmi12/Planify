import type { ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { CheckSquare, FolderOpen, Plus, StickyNote } from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import { Button } from '@/src/components/ui/Button';
import { ORGANIZATION_SUB_ROUTES } from '@/src/config/navigation';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';

interface OrganizationLayoutProps {
  actionLabel?: string;
  onAction?: () => void;
  children: ReactNode;
}

const SUB_ICONS = {
  notes: StickyNote,
  collections: FolderOpen,
  checklists: CheckSquare,
} as const;

export function OrganizationLayout({
  actionLabel,
  onAction,
  children,
}: OrganizationLayoutProps) {
  const location = useLocation();
  const { notes, collections, checklists } = useWorkspaceData();

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-5 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h1 className="text-2xl font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF]">
                Organization
              </h1>
              <p className="text-sm text-[#29242A]/68 dark:text-[#F7F3EF]/72 tabular-nums">
                {notes.length} catatan · {collections.length} collection · {checklists.length}{' '}
                checklist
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
            aria-label="Navigasi modul Organization"
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
          >
            {ORGANIZATION_SUB_ROUTES.map((sub) => {
              const Icon = SUB_ICONS[sub.key];
              const isNotesAlias = sub.key === 'notes' && location.pathname === '/organization';
              const isSubMatch = location.pathname.startsWith(sub.path);
              const active = isNotesAlias || isSubMatch;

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
