import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/src/contexts/AuthContext';
import { PageSkeleton } from '@/src/components/feedback/Skeleton';

interface ProtectedRouteProps {
  children: ReactNode;
  requireVerified?: boolean;
  requireProfileComplete?: boolean;
}

export function ProtectedRoute({
  children,
  requireVerified = true,
  requireProfileComplete = true,
}: ProtectedRouteProps) {
  const { user, userAccount, authReady, profileLoading } = useAuth();
  const location = useLocation();

  if (!authReady) {
    return (
      <div className="min-h-dvh bg-[#F7F3EF] dark:bg-[#29242A]">
        <PageSkeleton />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (requireVerified && !user.emailVerified) {
    return <Navigate to="/verify-email" replace />;
  }

  if (requireProfileComplete) {
    if (profileLoading) {
      return (
        <div className="min-h-dvh bg-[#F7F3EF] dark:bg-[#29242A]">
          <PageSkeleton />
        </div>
      );
    }

    if (!userAccount?.profile?.profileCompleted) {
      return <Navigate to="/profile-setup" replace />;
    }
  }

  return <>{children}</>;
}
