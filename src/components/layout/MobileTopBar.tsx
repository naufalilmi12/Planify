import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Bell, LogOut, MoreHorizontal } from 'lucide-react';
import {
  GROWTH_SUB_ROUTES,
  HEALTH_SUB_ROUTES,
  INSIGHTS_SUB_ROUTES,
  ORGANIZATION_SUB_ROUTES,
  PLANIFY_MODULES,
  PLANNER_SUB_ROUTES,
} from '@/src/config/navigation';
import { PlanifyMark } from '@/src/components/auth/AuthLayout';
import { getModuleIcon } from '@/src/components/layout/DesktopSidebar';
import { Modal } from '@/src/components/ui/Modal';
import { PWAInstallButton } from '@/src/components/pwa/PWAInstallButton';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import { formatDateByPreference } from '@/src/utils/date';

interface MobileTopBarProps {
  onLogoutRequest: () => void;
}

export function MobileTopBar({ onLogoutRequest }: MobileTopBarProps) {
  const location = useLocation();
  const { userAccount } = useAuth();
  const { todayStats } = useWorkspaceData();
  const [moreOpen, setMoreOpen] = useState(false);

  const activeModule =
    PLANIFY_MODULES.find((item) => location.pathname.startsWith(item.path)) ?? PLANIFY_MODULES[0];

  const dateFormat = userAccount?.preferences?.dateFormat ?? 'id-long';
  const todayFormatted =
    dateFormat === 'id-long'
      ? new Intl.DateTimeFormat('id-ID', {
          day: 'numeric',
          month: 'short',
        }).format(new Date())
      : formatDateByPreference(new Date(), dateFormat);

  return (
    <>
      <header className="lg:hidden sticky top-0 z-30 h-14 pt-safe bg-[#F7F3EF]/95 dark:bg-[#29242A]/95 backdrop-blur-sm border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 px-4 flex items-center justify-between gap-2 transition-colors duration-150">
        <div className="flex items-center gap-2.5 min-w-0">
          <PlanifyMark size={28} />
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF] truncate leading-tight">
              {activeModule.label}
            </p>
            <p className="text-[11px] text-[#29242A]/58 dark:text-[#F7F3EF]/62 tabular-nums leading-tight">
              {todayFormatted}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Link
            to="/planner/reminders"
            aria-label="Pengingat dan notifikasi"
            className="flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/16 bg-white dark:bg-[#322C33] px-2.5 text-[#29242A] dark:text-[#F7F3EF]"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {todayStats.reminderCount > 0 && (
              <span className="text-xs font-semibold text-[#783B4B] dark:text-[#F7F3EF] tabular-nums">
                {todayStats.reminderCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-label="Menu lainnya"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/16 bg-white dark:bg-[#322C33] text-[#29242A] dark:text-[#F7F3EF]"
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      <Modal
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        title="Menu Lainnya"
        description="Akses semua modul Planify, evaluasi mingguan/bulanan, dan pengaturan perangkat."
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#29242A]/55 dark:text-[#F7F3EF]/60">
              Semua Modul
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              {PLANIFY_MODULES.map((mod) => {
                const Icon = getModuleIcon(mod.key);
                return (
                  <NavLink
                    key={mod.key}
                    to={mod.path}
                    onClick={() => setMoreOpen(false)}
                    className={({ isActive }) =>
                      [
                        'flex items-center gap-3 rounded-xl px-4 py-2.5 min-h-[44px] text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-[#783B4B] text-[#F7F3EF]'
                          : 'bg-white dark:bg-[#322C33] text-[#29242A] dark:text-[#F7F3EF] border border-[#29242A]/10 dark:border-[#F7F3EF]/12 hover:bg-[#29242A]/5 dark:hover:bg-[#F7F3EF]/8',
                      ].join(' ')
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{mod.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12 pt-3">
            <p className="text-xs font-medium text-[#29242A]/55 dark:text-[#F7F3EF]/60">
              Pintasan Planner
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {PLANNER_SUB_ROUTES.map((sub) => (
                <Link
                  key={sub.key}
                  to={sub.path}
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center justify-center rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] px-3 py-2.5 min-h-[44px] text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] hover:border-[#783B4B]"
                >
                  {sub.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12 pt-3">
            <p className="text-xs font-medium text-[#29242A]/55 dark:text-[#F7F3EF]/60">
              Personal Development
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {GROWTH_SUB_ROUTES.map((sub) => (
                <Link
                  key={sub.key}
                  to={sub.path}
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center justify-center rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] px-3 py-2.5 min-h-[44px] text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] hover:border-[#783B4B]"
                >
                  {sub.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12 pt-3">
            <p className="text-xs font-medium text-[#29242A]/55 dark:text-[#F7F3EF]/60">
              Health &amp; Fitness
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {HEALTH_SUB_ROUTES.map((sub) => (
                <Link
                  key={sub.key}
                  to={sub.path}
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center justify-center text-center rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] px-2 py-2.5 min-h-[44px] text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] hover:border-[#783B4B]"
                >
                  {sub.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12 pt-3">
            <p className="text-xs font-medium text-[#29242A]/55 dark:text-[#F7F3EF]/60">
              Organization
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {ORGANIZATION_SUB_ROUTES.map((sub) => (
                <Link
                  key={sub.key}
                  to={sub.path}
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center justify-center text-center rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] px-2 py-2.5 min-h-[44px] text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] hover:border-[#783B4B]"
                >
                  {sub.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12 pt-3">
            <p className="text-xs font-medium text-[#29242A]/55 dark:text-[#F7F3EF]/60">
              Insights &amp; Review
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {INSIGHTS_SUB_ROUTES.map((sub) => (
                <Link
                  key={sub.key}
                  to={sub.path}
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center justify-center text-center rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] px-2 py-2.5 min-h-[44px] text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] hover:border-[#783B4B]"
                >
                  {sub.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12 pt-3">
            <PWAInstallButton variant="card" />

            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                onLogoutRequest();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#783B4B]/25 dark:border-[#783B4B]/60 bg-[#783B4B]/8 dark:bg-[#783B4B]/30 px-4 py-3 min-h-[44px] text-sm font-medium text-[#783B4B] dark:text-[#F7F3EF]"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Keluar dari Akun</span>
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
