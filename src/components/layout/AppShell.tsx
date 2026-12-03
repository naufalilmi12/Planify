import { useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { DesktopSidebar } from '@/src/components/layout/DesktopSidebar';
import { DesktopHeader } from '@/src/components/layout/DesktopHeader';
import { MobileTopBar } from '@/src/components/layout/MobileTopBar';
import { MobileBottomNav } from '@/src/components/layout/MobileBottomNav';
import { Modal } from '@/src/components/ui/Modal';
import { Button } from '@/src/components/ui/Button';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { userAccount, logout } = useAuth();
  const { showToast } = useToast();
  const compactDensity = Boolean(userAccount?.preferences?.compactDensity);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setLogoutModalOpen(false);
      showToast({
        type: 'info',
        title: 'Sesi berakhir',
        description: 'Anda telah keluar dari Planify dengan aman.',
      });
      navigate('/login', { replace: true });
    } catch {
      showToast({
        type: 'error',
        title: 'Gagal keluar',
        description: 'Silakan coba lagi.',
      });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div
      data-density={compactDensity ? 'compact' : 'comfortable'}
      className="min-h-dvh bg-[#F7F3EF] text-[#29242A] dark:bg-[#29242A] dark:text-[#F7F3EF] transition-colors duration-150"
    >
      <DesktopSidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onLogoutRequest={() => setLogoutModalOpen(true)}
      />

      <div
        className={[
          'flex min-h-dvh flex-col transition-[padding] duration-200 ease-out',
          sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64',
        ].join(' ')}
      >
        <DesktopHeader />
        <MobileTopBar onLogoutRequest={() => setLogoutModalOpen(true)} />

        <main
          className={[
            'flex-1 px-4 sm:px-6 transition-[padding] duration-150',
            compactDensity
              ? 'py-4 lg:px-8 lg:py-5 pb-20 lg:pb-8'
              : 'py-6 lg:px-10 lg:py-8 pb-24 lg:pb-12',
          ].join(' ')}
        >
          <motion.div
            key={location.pathname}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto w-full max-w-6xl"
          >
            {children}
          </motion.div>
        </main>
      </div>

      <MobileBottomNav />

      <Modal
        open={logoutModalOpen}
        onClose={() => !loggingOut && setLogoutModalOpen(false)}
        title="Keluar dari Planify?"
        description="Sesi perangkat ini akan ditutup dan Anda perlu masuk kembali untuk mengakses data pribadi."
      >
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <Button
            variant="outline"
            onClick={() => setLogoutModalOpen(false)}
            disabled={loggingOut}
          >
            Batal
          </Button>
          <Button variant="primary" loading={loggingOut} onClick={handleConfirmLogout}>
            Ya, Keluar
          </Button>
        </div>
      </Modal>
    </div>
  );
}
