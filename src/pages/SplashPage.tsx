import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { useAuth } from '@/src/contexts/AuthContext';
import { PlanifyMark } from '@/src/components/auth/AuthLayout';

export function SplashPage() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { user, userAccount, authReady, profileLoading, hasSeenOnboarding } = useAuth();

  useEffect(() => {
    if (!authReady) return;
    if (user && user.emailVerified && profileLoading) return;

    const delay = prefersReducedMotion ? 150 : 900;
    const timer = window.setTimeout(() => {
      if (!user) {
        navigate(hasSeenOnboarding ? '/login' : '/onboarding', { replace: true });
        return;
      }

      if (!user.emailVerified) {
        navigate('/verify-email', { replace: true });
        return;
      }

      if (!userAccount?.profile?.profileCompleted) {
        navigate('/profile-setup', { replace: true });
        return;
      }

      navigate('/dashboard', { replace: true });
    }, delay);

    return () => window.clearTimeout(timer);
  }, [authReady, profileLoading, user, userAccount, hasSeenOnboarding, navigate, prefersReducedMotion]);

  return (
    <div className="min-h-dvh bg-[#F7F3EF] text-[#29242A] flex flex-col items-center justify-center p-6">
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center text-center space-y-5"
      >
        <PlanifyMark size={64} />

        <div className="space-y-1.5">
          <h1 className="text-3xl font-semibold tracking-tight text-[#29242A]">Planify</h1>
          <p className="text-sm text-[#29242A]/68">Plan your life. Own your time.</p>
        </div>

        <div className="w-36 h-1 overflow-hidden rounded-full bg-[#29242A]/12" aria-hidden="true">
          <motion.div
            initial={prefersReducedMotion ? { x: 0 } : { x: '-100%' }}
            animate={{ x: '0%' }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            className="h-full w-full bg-[#783B4B]"
          />
        </div>
      </motion.div>
    </div>
  );
}
