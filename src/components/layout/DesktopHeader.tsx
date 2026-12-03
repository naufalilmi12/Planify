import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Bell, Calendar, CheckCircle2, ShieldCheck, User as UserIcon } from 'lucide-react';
import {
  GROWTH_SUB_ROUTES,
  HEALTH_SUB_ROUTES,
  INSIGHTS_SUB_ROUTES,
  ORGANIZATION_SUB_ROUTES,
  PLANIFY_MODULES,
  PLANNER_SUB_ROUTES,
} from '@/src/config/navigation';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import { PWAInstallButton } from '@/src/components/pwa/PWAInstallButton';
import { formatDateByPreference, formatTimePreference, getTodayDateString } from '@/src/utils/date';

export function DesktopHeader() {
  const { user, userAccount } = useAuth();
  const { tasks, todayStats } = useWorkspaceData();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();

  const [notifOpen, setNotifOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);

  const activeModule =
    PLANIFY_MODULES.find((item) => location.pathname.startsWith(item.path)) ?? PLANIFY_MODULES[0];
  const activePlannerSub = location.pathname.startsWith('/planner')
    ? PLANNER_SUB_ROUTES.find((sub) => location.pathname === sub.path)
    : undefined;
  const activeGrowthSub = location.pathname.startsWith('/growth')
    ? GROWTH_SUB_ROUTES.find((sub) => location.pathname.startsWith(sub.path)) ??
      (location.pathname === '/growth' ? GROWTH_SUB_ROUTES[0] : undefined)
    : undefined;
  const activeHealthSub = location.pathname.startsWith('/health')
    ? HEALTH_SUB_ROUTES.find((sub) => location.pathname.startsWith(sub.path)) ??
      (location.pathname === '/health' ? HEALTH_SUB_ROUTES[0] : undefined)
    : undefined;
  const activeOrganizationSub = location.pathname.startsWith('/organization')
    ? ORGANIZATION_SUB_ROUTES.find((sub) => location.pathname.startsWith(sub.path)) ??
      (location.pathname === '/organization' ? ORGANIZATION_SUB_ROUTES[0] : undefined)
    : undefined;
  const activeInsightsSub = location.pathname.startsWith('/insights')
    ? INSIGHTS_SUB_ROUTES.find((sub) =>
        sub.path === '/insights'
          ? location.pathname === '/insights'
          : location.pathname.startsWith(sub.path)
      )
    : undefined;
  const activeSub =
    activePlannerSub ??
    activeGrowthSub ??
    activeHealthSub ??
    activeOrganizationSub ??
    activeInsightsSub;

  const displayName =
    userAccount?.profile?.displayName || user?.displayName || 'Pengguna';
  const photoUrl = userAccount?.profile?.photoUrl || user?.photoURL || '';
  const initials = displayName.slice(0, 2).toUpperCase();
  const timeFormat = userAccount?.preferences?.timeFormat ?? '24h';
  const dateFormat = userAccount?.preferences?.dateFormat ?? 'id-long';
  const todayStr = getTodayDateString();
  const todayFormatted = formatDateByPreference(new Date(), dateFormat);

  useEffect(() => {
    setImgError(false);
  }, [photoUrl]);

  const activeReminders = tasks
    .filter((t) => t.status === 'active' && t.reminderEnabled)
    .slice(0, 3);

  const notificationCount = activeReminders.length + (todayStats.overdueCount > 0 ? 1 : 0);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };
    if (notifOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [notifOpen]);

  return (
    <header className="hidden lg:flex h-16 items-center justify-between gap-6 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 bg-[#F7F3EF] dark:bg-[#29242A] px-8 sticky top-0 z-20 transition-colors duration-150">
      <div className="flex items-center gap-3 text-sm min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[#29242A]/50 dark:text-[#F7F3EF]/55 whitespace-nowrap">Planify</span>
          <span aria-hidden="true" className="text-[#29242A]/35 dark:text-[#F7F3EF]/35">
            /
          </span>
          <span className="font-semibold text-[#29242A] dark:text-[#F7F3EF] truncate">
            {activeModule.label}
          </span>
          {activeSub && (
            <>
              <span aria-hidden="true" className="text-[#29242A]/35 dark:text-[#F7F3EF]/35">
                /
              </span>
              <span className="text-[#783B4B] dark:text-[#F7F3EF]/85 font-medium truncate">
                {activeSub.label}
              </span>
            </>
          )}
        </div>

        <span aria-hidden="true" className="text-[#29242A]/25 dark:text-[#F7F3EF]/25">
          ·
        </span>

        <div className="inline-flex items-center gap-1.5 text-xs text-[#29242A]/68 dark:text-[#F7F3EF]/72 whitespace-nowrap tabular-nums">
          <Calendar className="h-3.5 w-3.5 text-[#783B4B] dark:text-[#F7F3EF]/75" aria-hidden="true" />
          <span>{todayFormatted}</span>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <PWAInstallButton variant="header" />

        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Buka notifikasi dan pengingat"
            aria-expanded={notifOpen}
            className="relative flex h-11 items-center gap-2 rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/16 bg-white dark:bg-[#322C33] px-3 text-[#29242A] dark:text-[#F7F3EF] hover:border-[#29242A]/28 dark:hover:border-[#F7F3EF]/35 transition-colors"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {notificationCount > 0 && (
              <span className="text-xs font-semibold text-[#783B4B] dark:text-[#F7F3EF] dark:bg-[#783B4B] dark:px-1.5 dark:py-0.5 dark:rounded-md tabular-nums">
                {notificationCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {notifOpen && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#29242A]/15 dark:border-[#F7F3EF]/16 bg-white dark:bg-[#322C33] p-4 space-y-3 z-30"
              >
                <div className="flex items-center justify-between border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-2.5">
                  <p className="text-sm font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                    Notifikasi &amp; Pengingat
                  </p>
                  <Link
                    to="/planner/reminders"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF] hover:underline"
                  >
                    Semua
                  </Link>
                </div>

                <div className="space-y-2 text-xs">
                  {todayStats.overdueCount > 0 && (
                    <Link
                      to="/planner/tasks"
                      onClick={() => setNotifOpen(false)}
                      className="block rounded-xl border border-[#783B4B]/25 dark:border-[#783B4B]/60 bg-[#783B4B]/8 dark:bg-[#783B4B]/30 p-3 hover:bg-[#783B4B]/12 dark:hover:bg-[#783B4B]/40 transition-colors"
                    >
                      <p className="font-semibold text-[#783B4B] dark:text-[#F7F3EF] tabular-nums">
                        {todayStats.overdueCount} tugas melewati tenggat
                      </p>
                      <p className="mt-0.5 text-[#29242A]/75 dark:text-[#F7F3EF]/80">
                        Ketuk untuk meninjau di Planner.
                      </p>
                    </Link>
                  )}

                  {activeReminders.length > 0 ? (
                    activeReminders.map((task) => (
                      <Link
                        key={task.id}
                        to="/planner/reminders"
                        onClick={() => setNotifOpen(false)}
                        className="flex items-start gap-2.5 rounded-xl bg-[#F7F3EF] dark:bg-[#231E24] p-3 hover:bg-[#29242A]/6 dark:hover:bg-[#F7F3EF]/10 transition-colors"
                      >
                        <CheckCircle2
                          className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-medium text-[#29242A] dark:text-[#F7F3EF] truncate">
                            {task.title}
                          </p>
                          <p className="text-[#29242A]/68 dark:text-[#F7F3EF]/70 tabular-nums">
                            {task.dueDate === todayStr ? 'Hari ini' : task.dueDate || 'Terjadwal'}
                            {task.reminderTime
                              ? ` · ${formatTimePreference(task.reminderTime, timeFormat)}`
                              : ''}
                          </p>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <div className="flex items-start gap-2.5 rounded-xl bg-[#F7F3EF] dark:bg-[#231E24] p-3">
                      <ShieldCheck
                        className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="space-y-0.5">
                        <p className="font-medium text-[#29242A] dark:text-[#F7F3EF]">
                          Belum ada pengingat aktif
                        </p>
                        <p className="text-[#29242A]/68 dark:text-[#F7F3EF]/70">
                          Aktifkan pengingat pada tugas di Planner agar muncul di sini.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <Link
          to="/settings"
          className="flex items-center gap-2.5 rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/16 bg-white dark:bg-[#322C33] pl-2 pr-3.5 py-1.5 min-h-[44px] hover:border-[#29242A]/28 dark:hover:border-[#F7F3EF]/35 transition-colors"
        >
          {photoUrl && !imgError ? (
            <img
              src={photoUrl}
              alt={displayName}
              onError={() => setImgError(true)}
              className="h-7 w-7 rounded-lg object-cover border border-[#29242A]/10 dark:border-[#F7F3EF]/15 shrink-0"
            />
          ) : (
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#783B4B] text-xs font-semibold text-[#F7F3EF] shrink-0">
              {initials || <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />}
            </span>
          )}
          <span className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF] max-w-[140px] truncate">
            {displayName}
          </span>
        </Link>
      </div>
    </header>
  );
}
