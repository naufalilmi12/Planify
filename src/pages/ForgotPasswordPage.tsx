import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '@/src/components/auth/AuthLayout';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { useToast } from '@/src/contexts/ToastContext';
import { requestPasswordReset } from '@/src/services/authService';
import { validateEmail } from '@/src/utils/validation';

export function ForgotPasswordPage() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const err = validateEmail(email);
    setEmailError(err);
    if (err) return;

    setSubmitting(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
      showToast({
        type: 'success',
        title: 'Tautan pemulihan dikirim',
        description: `Periksa kotak masuk ${email.trim()} untuk mengatur ulang kata sandi.`,
      });
    } catch (error) {
      const parsed = error as { message?: string };
      setFormError(parsed?.message ?? 'Gagal mengirim email pemulihan kata sandi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Atur Ulang Kata Sandi"
      subtitle="Masukkan alamat email terdaftar untuk menerima tautan pemulihan kata sandi."
      footer={
        <span>
          Ingat kata sandi Anda?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#783B4B] hover:underline underline-offset-4"
          >
            Kembali ke halaman masuk
          </Link>
        </span>
      }
    >
      {sent ? (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#29242A]/15 bg-[#F7F3EF] p-4 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-[#783B4B] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1 text-sm">
              <p className="font-medium text-[#29242A]">Email pemulihan telah dikirim</p>
              <p className="text-xs leading-relaxed text-[#29242A]/72">
                Kami mengirimkan instruksi pengaturan ulang kata sandi ke{' '}
                <strong className="text-[#29242A]">{email.trim()}</strong>. Periksa juga folder
                spam bila belum muncul.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <Button variant="primary" fullWidth onClick={() => setSent(false)}>
              Kirim ke Email Lain
            </Button>
            <Link to="/login" className="block">
              <Button variant="outline" fullWidth>
                Kembali ke Masuk
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-[#783B4B]/30 bg-[#783B4B]/8 p-3.5 text-xs text-[#29242A] flex items-start gap-2.5"
            >
              <AlertCircle className="h-4 w-4 text-[#783B4B] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="font-medium leading-relaxed">{formError}</p>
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

          <Button type="submit" variant="primary" fullWidth loading={submitting}>
            Kirim Tautan Pemulihan
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
