import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { AuthLayout } from '@/src/components/auth/AuthLayout';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { loginWithEmail } from '@/src/services/authService';
import { validateEmail } from '@/src/utils/validation';

export function LoginPage() {
  const { user, userAccount, authReady, profileLoading, completeOnboardingSession } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<{ message: string; code?: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (authReady && user) {
    if (!user.emailVerified) {
      return <Navigate to="/verify-email" replace />;
    }
    if (!profileLoading && !userAccount?.profile?.profileCompleted) {
      return <Navigate to="/profile-setup" replace />;
    }
    if (!profileLoading) {
      const target = (location.state as { from?: string } | null)?.from || '/dashboard';
      return <Navigate to={target} replace />;
    }
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const eErr = validateEmail(email);
    const pErr = password ? null : 'Kata sandi wajib diisi.';
    setEmailError(eErr);
    setPasswordError(pErr);

    if (eErr || pErr) return;

    setSubmitting(true);
    try {
      const signedInUser = await loginWithEmail(email, password);
      completeOnboardingSession();

      showToast({
        type: 'success',
        title: 'Berhasil masuk',
        description: signedInUser.emailVerified
          ? 'Selamat datang kembali di Planify.'
          : 'Silakan selesaikan verifikasi email Anda terlebih dahulu.',
      });

      if (!signedInUser.emailVerified) {
        navigate('/verify-email', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (error) {
      const err = error as { message?: string; code?: string };
      setFormError({
        message: err?.message ?? 'Gagal masuk ke akun.',
        code: err?.code,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Masuk ke Planify"
      subtitle="Gunakan akun email Anda untuk mengakses ruang kerja pribadi."
      footer={
        <span>
          Belum memiliki akun?{' '}
          <Link
            to="/register"
            className="font-semibold text-[#783B4B] hover:underline underline-offset-4"
          >
            Daftar sekarang
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-[#783B4B]/30 bg-[#783B4B]/8 p-3.5 text-xs text-[#29242A] space-y-1.5"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 text-[#783B4B] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="font-medium leading-relaxed">{formError.message}</p>
            </div>
            {formError.code === 'auth/operation-not-allowed' && (
              <p className="pl-6 text-[#29242A]/75 leading-relaxed">
                Buka Firebase Console → Authentication → Sign-in method → aktifkan{' '}
                <strong>Email/Password</strong>.
              </p>
            )}
          </div>
        )}

        <Input
          label="Alamat Email"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="nama@domain.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (emailError) setEmailError(null);
          }}
          error={emailError}
          disabled={submitting}
          required
        />

        <div className="space-y-1.5">
          <Input
            label="Kata Sandi"
            type="password"
            name="password"
            autoComplete="current-password"
            placeholder="Masukkan kata sandi"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (passwordError) setPasswordError(null);
            }}
            error={passwordError}
            showPasswordToggle
            disabled={submitting}
            required
          />
          <div className="flex justify-end">
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-[#783B4B] hover:underline underline-offset-4 py-1"
            >
              Lupa kata sandi?
            </Link>
          </div>
        </div>

        <Button type="submit" variant="primary" fullWidth loading={submitting}>
          Masuk
        </Button>
      </form>
    </AuthLayout>
  );
}
