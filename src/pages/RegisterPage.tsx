import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { AuthLayout } from '@/src/components/auth/AuthLayout';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { registerWithEmail } from '@/src/services/authService';
import {
  validateConfirmPassword,
  validateDisplayName,
  validateEmail,
  validatePassword,
} from '@/src/utils/validation';

export function RegisterPage() {
  const { user, authReady, completeOnboardingSession } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [errors, setErrors] = useState<{
    displayName?: string | null;
    email?: string | null;
    password?: string | null;
    confirmPassword?: string | null;
  }>({});
  const [formError, setFormError] = useState<{ message: string; code?: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (authReady && user) {
    return <Navigate to={user.emailVerified ? '/dashboard' : '/verify-email'} replace />;
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const nextErrors = {
      displayName: validateDisplayName(displayName),
      email: validateEmail(email),
      password: validatePassword(password),
      confirmPassword: validateConfirmPassword(password, confirmPassword),
    };
    setErrors(nextErrors);

    if (
      nextErrors.displayName ||
      nextErrors.email ||
      nextErrors.password ||
      nextErrors.confirmPassword
    ) {
      return;
    }

    setSubmitting(true);
    try {
      await registerWithEmail(email, password, displayName);
      completeOnboardingSession();
      showToast({
        type: 'success',
        title: 'Akun berhasil dibuat',
        description: 'Tautan verifikasi telah dikirim ke email Anda.',
      });
      navigate('/verify-email', { replace: true });
    } catch (error) {
      const err = error as { message?: string; code?: string };
      setFormError({
        message: err?.message ?? 'Gagal membuat akun baru.',
        code: err?.code,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Buat Akun Planify"
      subtitle="Mulai kelola waktu, kebiasaan, dan tujuan pribadi dengan akun terpisah."
      footer={
        <span>
          Sudah punya akun?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#783B4B] hover:underline underline-offset-4"
          >
            Masuk di sini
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
          label="Nama Panggilan"
          type="text"
          name="displayName"
          autoComplete="given-name"
          placeholder="Contoh: Nadia"
          value={displayName}
          onChange={(e) => {
            setDisplayName(e.target.value);
            if (errors.displayName) setErrors((prev) => ({ ...prev, displayName: null }));
          }}
          error={errors.displayName}
          disabled={submitting}
          required
        />

        <Input
          label="Alamat Email"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="nama@domain.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (errors.email) setErrors((prev) => ({ ...prev, email: null }));
          }}
          error={errors.email}
          disabled={submitting}
          required
        />

        <Input
          label="Kata Sandi"
          type="password"
          name="password"
          autoComplete="new-password"
          placeholder="Minimal 8 karakter"
          helperText="Gunakan minimal 8 karakter dengan kombinasi huruf dan angka."
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (errors.password) setErrors((prev) => ({ ...prev, password: null }));
          }}
          error={errors.password}
          showPasswordToggle
          disabled={submitting}
          required
        />

        <Input
          label="Konfirmasi Kata Sandi"
          type="password"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Ulangi kata sandi"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: null }));
          }}
          error={errors.confirmPassword}
          showPasswordToggle
          disabled={submitting}
          required
        />

        <Button type="submit" variant="primary" fullWidth loading={submitting}>
          Daftar &amp; Verifikasi Email
        </Button>
      </form>
    </AuthLayout>
  );
}
