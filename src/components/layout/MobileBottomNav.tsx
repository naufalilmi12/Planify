import { NavLink } from 'react-router-dom';
import { MOBILE_PRIMARY_NAV_KEYS, PLANIFY_MODULES } from '@/src/config/navigation';
import { getModuleIcon } from '@/src/components/layout/DesktopSidebar';

export function MobileBottomNav() {
  const mobileModules = MOBILE_PRIMARY_NAV_KEYS.map((key) =>
    PLANIFY_MODULES.find((item) => item.key === key)
  ).filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <nav
      aria-label="Navigasi bawah mobile"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[#29242A]/12 dark:border-[#F7F3EF]/12 bg-[#F7F3EF]/95 dark:bg-[#29242A]/95 backdrop-blur-sm pb-safe transition-colors duration-150"
    >
      <div className="grid grid-cols-5 h-16 items-center px-1">
        {mobileModules.map((mod) => {
          const Icon = getModuleIcon(mod.key);
          return (
            <NavLink
              key={mod.key}
              to={mod.path}
              className={({ isActive }) =>
                [
                  'flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-xl px-1 py-1.5 transition-colors',
                  isActive
                    ? 'text-[#783B4B] dark:text-[#F7F3EF] dark:bg-[#783B4B]/45'
                    : 'text-[#29242A]/62 dark:text-[#F7F3EF]/62 hover:text-[#29242A] dark:hover:text-[#F7F3EF]',
                ].join(' ')
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className="h-5 w-5 shrink-0"
                    strokeWidth={isActive ? 2.25 : 1.75}
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-medium leading-none truncate max-w-full">
                    {mod.shortLabel}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
