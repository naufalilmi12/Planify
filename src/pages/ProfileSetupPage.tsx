import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { AuthLayout } from '@/src/components/auth/AuthLayout';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { PageSkeleton } from '@/src/components/feedback/Skeleton';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { saveUserProfileSetup } from '@/src/services/userService';
import type { TimeFormatOption, WeekStartOption } from '@/src/types/user';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  FOCUS_AREA_OPTIONS,
  VALIDATION_LIMITS,
  validateBio,
  validateDailyGoal,
  validateDisplayName,
  validateFullName,
} from '@/src/utils/validation';

const TIMEZONE_OPTIONS = [
  'Asia/Jakarta',
  'Asia/Makassar',
  'Asia/Jayapura',
  'Asia/Singapore',
  'UTC',
];

export function ProfileSetupPage() {
  const { user, userAccount, authReady, profileLoading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const detectedTimezone = (() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta';
    } catch {
      return 'Asia/Jakarta';
    }
  })();

  const [fullName, setFullName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [dailyRoutineGoal, setDailyRoutineGoal] = useState('');
  const [focusAreas, setFocusAreas] = useState<string[]>(['Produktivitas Harian']);
  const [timezone, setTimezone] = useState(
    TIMEZONE_OPTIONS.includes(detectedTimezone) ? detectedTimezone : 'Asia/Jakarta'
  );
  const [weekStartsOn, setWeekStartsOn] = useState<WeekStartOption>('monday');
  const [timeFormat, setTimeFormat] = useState<TimeFormatOption>('24h');
  const [emailReminders, setEmailReminders] = useState(true);

  const [errors, setErrors] = useState<{
    fullName?: string | null;
    displayName?: string | null;
    bio?: string | null;
    dailyRoutineGoal?: string | null;
  }>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (userAccount?.profile) {
      setFullName(userAccount.profile.fullName || '');
      setDisplayName(userAccount.profile.displayName || user?.displayName || '');
      setBio(userAccount.profile.bio || '');
      setDailyRoutineGoal(userAccount.profile.dailyRoutineGoal || '');
      if (userAccount.profile.focusAreas?.length) {
        setFocusAreas(userAccount.profile.focusAreas);
      }
      if (userAccount.profile.timezone) {
        setTimezone(userAccount.profile.timezone);
      }
    } else if (user?.displayName) {
      setDisplayName(user.displayName);
      setFullName(user.displayName);
    }

    if (userAccount?.preferences) {
      setWeekStartsOn(userAccount.preferences.weekStartsOn);
      setTimeFormat(userAccount.preferences.timeFormat);
      setEmailReminders(userAccount.preferences.emailReminders);
    }
  }, [user, userAccount]);

  if (!authReady || profileLoading) {
    return (
      <div className="min-h-dvh bg-[#F7F3EF]">
        <PageSkeleton />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!user.emailVerified) {
    return <Navigate to="/verify-email" replace />;
  }

  if (userAccount?.profile?.profileCompleted) {
    return <Navigate to="/dashboard" replace />;
  }

  const toggleFocusArea = (area: string) => {
    if (focusAreas.includes(area)) {
      setFocusAreas((prev) => prev.filter((item) => item !== area));
      return;
    }
    if (focusAreas.length >= VALIDATION_LIMITS.FOCUS_AREA_MAX_COUNT) {
      showToast({
        type: 'info',
        title: 'Maksimal 6 area fokus',
        description: 'Lepaskan salah satu pilihan untuk mengganti fokus utama.',
      });
      return;
    }
    setFocusAreas((prev) => [...prev, area]);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    const nextErrors = {
      fullName: validateFullName(fullName),
      displayName: validateDisplayName(displayName),
      bio: validateBio(bio),
      dailyRoutineGoal: validateDailyGoal(dailyRoutineGoal),
    };
    setErrors(nextErrors);

    if (
      nextErrors.fullName ||
      nextErrors.displayName ||
      nextErrors.bio ||
      nextErrors.dailyRoutineGoal
    ) {
      return;
    }

    setSubmitting(true);
    try {
      await saveUserProfileSetup(
        user,
        {
          fullName,
          displayName,
          bio,
          focusAreas,
          dailyRoutineGoal,
          timezone,
          preferences: {
            weekStartsOn,
            timeFormat,
            emailReminders,
            compactDensity: false,
            theme: 'light',
            dateFormat: 'id-long',
            browserNotifications: false,
            notificationSettings: DEFAULT_NOTIFICATION_SETTINGS,
          },
        },
        userAccount
      );

      showToast({
        type: 'success',
        title: 'Profil tersimpan ke Firestore',
        description: 'Ruang kerja Planify Anda kini siap digunakan.',
      });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const err = error as Error;
      showToast({
        type: 'error',
        title: 'Gagal menyimpan profil',
        description: err.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Lengkapi Profil Planify"
      subtitle="Sesuaikan identitas dan preferensi ruang kerja pribadi Anda sebelum masuk ke dashboard."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          label="Nama Lengkap"
          name="fullName"
          placeholder="Contoh: Nadia Kusuma"
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: null }));
          }}
          error={errors.fullName}
          disabled={submitting}
          required
        />

        <Input
          label="Nama Panggilan"
          name="displayName"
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

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="profile-bio" className="block text-sm font-medium text-[#29242A]">
              Niat atau Bio Singkat (Opsional)
            </label>
            <span className="text-xs text-[#29242A]/50 tabular-nums">
              {bio.length}/{VALIDATION_LIMITS.BIO_MAX}
            </span>
          </div>
          <textarea
            id="profile-bio"
            rows={2}
            maxLength={VALIDATION_LIMITS.BIO_MAX}
            placeholder="Contoh: Membangun rutinitas pagi yang konsisten dan fokus kerja mendalam."
            value={bio}
            onChange={(e) => {
              setBio(e.target.value);
              if (errors.bio) setErrors((prev) => ({ ...prev, bio: null }));
            }}
            disabled={submitting}
            className="w-full rounded-xl border border-[#29242A]/16 bg-white px-4 py-2.5 text-sm text-[#29242A] placeholder:text-[#29242A]/40 focus:border-[#783B4B] focus:outline-none focus:ring-2 focus:ring-[#783B4B]/25"
          />
          {errors.bio && (
            <p role="alert" className="text-xs font-medium text-[#783B4B]">
              {errors.bio}
            </p>
          )}
        </div>

        <Input
          label="Target Rutinitas Harian (Opsional)"
          name="dailyRoutineGoal"
          placeholder="Contoh: 2 jam deep work + 30 menit olahraga"
          value={dailyRoutineGoal}
          onChange={(e) => {
            setDailyRoutineGoal(e.target.value);
            if (errors.dailyRoutineGoal) {
              setErrors((prev) => ({ ...prev, dailyRoutineGoal: null }));
            }
          }}
          error={errors.dailyRoutineGoal}
          disabled={submitting}
        />

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#29242A]">Fokus Utama</span>
            <span className="text-xs text-[#29242A]/55 tabular-nums">
              {focusAreas.length}/{VALIDATION_LIMITS.FOCUS_AREA_MAX_COUNT} dipilih
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {FOCUS_AREA_OPTIONS.map((area) => {
              const selected = focusAreas.includes(area);
              return (
                <button
                  key={area}
                  type="button"
                  onClick={() => toggleFocusArea(area)}
                  aria-pressed={selected}
                  className={[
                    'flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 min-h-[44px] text-left text-xs font-medium transition-colors',
                    selected
                      ? 'border-[#783B4B] bg-[#783B4B] text-[#F7F3EF]'
                      : 'border-[#29242A]/15 bg-white text-[#29242A] hover:border-[#29242A]/30',
                  ].join(' ')}
                >
                  <span className="truncate">{area}</span>
                  {selected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="space-y-1.5">
            <label htmlFor="pref-timezone" className="block text-xs font-medium text-[#29242A]/80">
              Zona Waktu
            </label>
            <select
              id="pref-timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              disabled={submitting}
              className="w-full min-h-[44px] rounded-xl border border-[#29242A]/16 bg-white px-3 text-xs font-medium text-[#29242A] focus:border-[#783B4B] focus:outline-none"
            >
              {!TIMEZONE_OPTIONS.includes(timezone) && (
                <option value={timezone}>{timezone}</option>
              )}
              {TIMEZONE_OPTIONS.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="pref-week" className="block text-xs font-medium text-[#29242A]/80">
              Awal Pekan &amp; Jam
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setWeekStartsOn((p) => (p === 'monday' ? 'sunday' : 'monday'))}
                className="min-h-[44px] rounded-xl border border-[#29242A]/16 bg-white px-2.5 text-xs font-medium text-[#29242A] hover:border-[#29242A]/30"
              >
                {weekStartsOn === 'monday' ? 'Senin' : 'Minggu'}
              </button>
              <button
                type="button"
                onClick={() => setTimeFormat((p) => (p === '24h' ? '12h' : '24h'))}
                className="min-h-[44px] rounded-xl border border-[#29242A]/16 bg-white px-2.5 text-xs font-medium text-[#29242A] hover:border-[#29242A]/30 tabular-nums"
              >
                {timeFormat}
              </button>
            </div>
          </div>
        </div>

        <label className="flex items-center justify-between gap-3 rounded-xl border border-[#29242A]/12 bg-[#F7F3EF] px-4 py-3 cursor-pointer">
          <span className="text-xs font-medium text-[#29242A]">
            Aktifkan preferensi pengingat email
          </span>
          <input
            type="checkbox"
            checked={emailReminders}
            onChange={(e) => setEmailReminders(e.target.checked)}
            className="h-4 w-4 accent-[#783B4B]"
          />
        </label>

        <Button type="submit" variant="primary" fullWidth loading={submitting}>
          Simpan &amp; Masuk ke Dashboard
        </Button>
      </form>
    </AuthLayout>
  );
}
