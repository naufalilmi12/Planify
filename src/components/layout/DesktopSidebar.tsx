import { NavLink, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  BarChart3,
  CalendarDays,
  Compass,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
} from 'lucide-react';
import {
  GROWTH_SUB_ROUTES,
  HEALTH_SUB_ROUTES,
  INSIGHTS_SUB_ROUTES,
  ORGANIZATION_SUB_ROUTES,
  PLANIFY_MODULES,
  PLANNER_SUB_ROUTES,
} from '@/src/config/navigation';
import type { NavModuleKey } from '@/src/types/navigation';
import { PlanifyMark } from '@/src/components/auth/AuthLayout';

export function getModuleIcon(key: NavModuleKey) {
  switch (key) {
    case 'dashboard':
      return LayoutDashboard;
    case 'planner':
      return CalendarDays;
    case 'personal-development':
      return Compass;
    case 'health-fitness':
      return Activity;
    case 'organization':
      return FolderKanban;
    case 'insights-review':
      return BarChart3;
    case 'settings-profile':
      return Settings;
  }
}

interface DesktopSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onLogoutRequest: () => void;
}

export function DesktopSidebar({
  collapsed,
  onToggleCollapse,
  onLogoutRequest,
}: DesktopSidebarProps) {
  const prefersReducedMotion = useReducedMotion();
  const location = useLocation();
  const isPlannerRoute = location.pathname.startsWith('/planner');
  const isGrowthRoute = location.pathname.startsWith('/growth');
  const isHealthRoute = location.pathname.startsWith('/health');
  const isOrganizationRoute = location.pathname.startsWith('/organization');
  const isInsightsRoute = location.pathname.startsWith('/insights');

  return (
    <motion.aside
      aria-label="Navigasi utama"
      initial={false}
      animate={{ width: collapsed ? 80 : 256 }}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
      }
      className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 bg-[#29242A] dark:bg-[#1E1A20] text-[#F7F3EF] border-r border-[#29242A] dark:border-[#F7F3EF]/12 z-30 overflow-hidden"
    >
      <div
        className={[
          'flex h-16 items-center border-b border-[#F7F3EF]/10 shrink-0',
          collapsed ? 'justify-center px-2' : 'justify-between px-4',
        ].join(' ')}
      >
        {!collapsed && (
          <div className="flex items-center gap-3 min-w-0 pl-2">
            <PlanifyMark size={30} />
            <span className="text-lg font-semibold tracking-tight text-[#F7F3EF] truncate">
              Planify
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
          title={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-[#F7F3EF]/75 hover:bg-[#F7F3EF]/10 hover:text-[#F7F3EF] transition-colors shrink-0"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
        {PLANIFY_MODULES.map((mod) => {
          const Icon = getModuleIcon(mod.key);
          const isPlanner = mod.key === 'planner';
          const isGrowth = mod.key === 'personal-development';
          const isHealth = mod.key === 'health-fitness';
          const isOrganization = mod.key === 'organization';
          const isInsights = mod.key === 'insights-review';

          return (
            <div key={mod.key} className="space-y-1">
              <NavLink
                to={mod.path}
                title={collapsed ? mod.label : undefined}
                aria-label={collapsed ? mod.label : undefined}
                className={({ isActive }) =>
                  [
                    'flex items-center rounded-xl py-2.5 min-h-[44px] text-sm font-medium transition-colors duration-150 whitespace-nowrap',
                    collapsed ? 'justify-center px-0' : 'gap-3 px-3.5',
                    isActive
                      ? 'bg-[#783B4B] text-[#F7F3EF]'
                      : 'text-[#F7F3EF]/72 hover:bg-[#F7F3EF]/8 hover:text-[#F7F3EF]',
                  ].join(' ')
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span className="truncate">{mod.label}</span>}
              </NavLink>

              {isPlanner && isPlannerRoute && !collapsed && (
                <div className="ml-5 pl-3 border-l border-[#F7F3EF]/14 space-y-0.5 py-0.5">
                  {PLANNER_SUB_ROUTES.map((sub) => (
                    <NavLink
                      key={sub.key}
                      to={sub.path}
                      className={({ isActive }) =>
                        [
                          'block rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap',
                          isActive ||
                          (sub.key === 'tasks' && location.pathname === '/planner')
                            ? 'text-[#F7F3EF] bg-[#F7F3EF]/10'
                            : 'text-[#F7F3EF]/62 hover:text-[#F7F3EF] hover:bg-[#F7F3EF]/6',
                        ].join(' ')
                      }
                    >
                      {sub.label}
                    </NavLink>
                  ))}
                </div>
              )}

              {isGrowth && isGrowthRoute && !collapsed && (
                <div className="ml-5 pl-3 border-l border-[#F7F3EF]/14 space-y-0.5 py-0.5">
                  {GROWTH_SUB_ROUTES.map((sub) => (
                    <NavLink
                      key={sub.key}
                      to={sub.path}
                      className={({ isActive }) =>
                        [
                          'block rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap',
                          isActive ||
                          (sub.key === 'habits' && location.pathname === '/growth')
                            ? 'text-[#F7F3EF] bg-[#F7F3EF]/10'
                            : 'text-[#F7F3EF]/62 hover:text-[#F7F3EF] hover:bg-[#F7F3EF]/6',
                        ].join(' ')
                      }
                    >
                      {sub.label}
                    </NavLink>
                  ))}
                </div>
              )}

              {isHealth && isHealthRoute && !collapsed && (
                <div className="ml-5 pl-3 border-l border-[#F7F3EF]/14 space-y-0.5 py-0.5">
                  {HEALTH_SUB_ROUTES.map((sub) => (
                    <NavLink
                      key={sub.key}
                      to={sub.path}
                      className={({ isActive }) =>
                        [
                          'block rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap',
                          isActive ||
                          (sub.key === 'workouts' && location.pathname === '/health')
                            ? 'text-[#F7F3EF] bg-[#F7F3EF]/10'
                            : 'text-[#F7F3EF]/62 hover:text-[#F7F3EF] hover:bg-[#F7F3EF]/6',
                        ].join(' ')
                      }
                    >
                      {sub.label}
                    </NavLink>
                  ))}
                </div>
              )}

              {isOrganization && isOrganizationRoute && !collapsed && (
                <div className="ml-5 pl-3 border-l border-[#F7F3EF]/14 space-y-0.5 py-0.5">
                  {ORGANIZATION_SUB_ROUTES.map((sub) => (
                    <NavLink
                      key={sub.key}
                      to={sub.path}
                      className={({ isActive }) =>
                        [
                          'block rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap',
                          isActive ||
                          (sub.key === 'notes' && location.pathname === '/organization')
                            ? 'text-[#F7F3EF] bg-[#F7F3EF]/10'
                            : 'text-[#F7F3EF]/62 hover:text-[#F7F3EF] hover:bg-[#F7F3EF]/6',
                        ].join(' ')
                      }
                    >
                      {sub.label}
                    </NavLink>
                  ))}
                </div>
              )}

              {isInsights && isInsightsRoute && !collapsed && (
                <div className="ml-5 pl-3 border-l border-[#F7F3EF]/14 space-y-0.5 py-0.5">
                  {INSIGHTS_SUB_ROUTES.map((sub) => (
                    <NavLink
                      key={sub.key}
                      to={sub.path}
                      end={sub.path === '/insights'}
                      className={({ isActive }) =>
                        [
                          'block rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap',
                          isActive
                            ? 'text-[#F7F3EF] bg-[#F7F3EF]/10'
                            : 'text-[#F7F3EF]/62 hover:text-[#F7F3EF] hover:bg-[#F7F3EF]/6',
                        ].join(' ')
                      }
                    >
                      {sub.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#F7F3EF]/10 space-y-3 shrink-0">
        {!collapsed && (
          <p className="px-2.5 text-xs leading-relaxed text-[#F7F3EF]/50">
            Plan your life. Own your time.
          </p>
        )}

        <button
          type="button"
          onClick={onLogoutRequest}
          title={collapsed ? 'Keluar' : undefined}
          aria-label="Keluar dari akun"
          className={[
            'flex w-full items-center rounded-xl py-2.5 min-h-[44px] text-sm font-medium text-[#F7F3EF]/80 hover:bg-[#F7F3EF]/8 hover:text-[#F7F3EF] transition-colors',
            collapsed ? 'justify-center px-0' : 'gap-3 px-3.5',
          ].join(' ')}
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span>Keluar</span>}
        </button>
      </div>
    </motion.aside>
  );
}
