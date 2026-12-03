import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { MailCheck, RefreshCw } from 'lucide-react';
import { AuthLayout } from '@/src/components/auth/AuthLayout';
import { Button } from '@/src/components/ui/Button';
import { PageSkeleton } from '@/src/components/feedback/Skeleton';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { resendVerificationEmail } from '@/src/services/authService';
import { getUserFriendlyErrorMessage } from '@/src/utils/firestoreError';

export function EmailVerificationPage() {
  const { user, userAccount, authReady, profileLoading, refreshUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  if (!authReady) {
    return (
      <div className="min-h-dvh bg-[#F7F3EF] dark:bg-[#29242A]">
        <PageSkeleton />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.emailVerified) {
    if (profileLoading) {
      return (
        <div className="min-h-dvh bg-[#F7F3EF] dark:bg-[#29242A]">
          <PageSkeleton />
        </div>
      );
    }
    return (
      <Navigate
        to={userAccount?.profile?.profileCompleted ? '/dashboard' : '/profile-setup'}
        replace
      />
    );
  }

  const handleCheckVerification = async () => {
    setChecking(true);
    try {
      const updated = await refreshUser();
      if (updated?.emailVerified) {
        showToast({
          type: 'success',
          title: 'Email terverifikasi',
          description: 'Lanjutkan dengan melengkapi profil Planify Anda.',
        });
        navigate('/profile-setup', { replace: true });
      } else {
        showToast({
          type: 'info',
          title: 'Belum terverifikasi',
          description: 'Klik tautan verifikasi di kotak masuk email Anda terlebih dahulu.',
        });
      }
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal memeriksa status',
        description: getUserFriendlyErrorMessage(error, 'Silakan coba beberapa saat lagi.'),
      });
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setResending(true);
    try {
      await resendVerificationEmail(user);
      setCooldown(60);
      showToast({
        type: 'success',
        title: 'Email verifikasi dikirim ulang',
        description: `Periksa kotak masuk atau folder spam pada ${user.email}.`,
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal mengirim ulang email',
        description: getUserFriendlyErrorMessage(error, 'Tunggu sebentar sebelum mencoba lagi.'),
      });
    } finally {
      setResending(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <AuthLayout
      title="Verifikasi Email Anda"
      subtitle="Demi keamanan data pribadi Anda, verifikasi email wajib dilakukan sebelum memasuki ruang kerja."
    >
      <div className="space-y-5">
        <div className="rounded-xl border border-[#29242A]/12 bg-[#F7F3EF] p-4 flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#783B4B]/12 text-[#783B4B] shrink-0">
            <MailCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1 text-sm min-w-0">
            <p className="font-medium text-[#29242A]">Tautan verifikasi dikirim ke:</p>
            <p className="text-sm font-semibold text-[#783B4B] truncate">{user.email}</p>
            <p className="text-xs leading-relaxed text-[#29242A]/70 pt-1">
              Buka email dari Firebase / Planify, klik tautan konfirmasi, lalu kembali ke halaman
              ini dan tekan tombol verifikasi di bawah.
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <Button
            variant="primary"
            fullWidth
            loading={checking}
            onClick={handleCheckVerification}
          >
            <RefreshCw className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
            Saya Sudah Verifikasi Email
          </Button>

          <Button
            variant="outline"
            fullWidth
            loading={resending}
            disabled={cooldown > 0}
            onClick={handleResend}
          >
            {cooldown > 0 ? (
              <span className="tabular-nums">Kirim Ulang Dalam {cooldown}d</span>
            ) : (
              'Kirim Ulang Email Verifikasi'
            )}
          </Button>
        </div>

        <div className="border-t border-[#29242A]/10 pt-4 text-center">
          <button
            type="button"
            onClick={handleLogout}
            className="text-xs font-medium text-[#29242A]/68 hover:text-[#783B4B] transition-colors py-1"
          >
            Ganti akun atau keluar
          </button>
        </div>
      </div>
    </AuthLayout>
  );
}
