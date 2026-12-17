import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  Info,
  KeyRound,
  LogOut,
  Moon,
  RefreshCw,
  Send,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  UserCircle2,
} from 'lucide-react';
import packageJson from '@/package.json';
import { AppShell } from '@/src/components/layout/AppShell';
import { Card } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { Modal } from '@/src/components/ui/Modal';
import { PWAInstallButton } from '@/src/components/pwa/PWAInstallButton';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { requestPasswordReset } from '@/src/services/authService';
import {
  deactivateCurrentFcmToken,
  getFcmCapabilities,
  readLocalNotificationSettingsFallback,
  registerAndSyncFcmToken,
  sendTestPushNotification,
  subscribeUserFcmTokens,
  type FcmCapabilities,
  type FcmSyncResult,
} from '@/src/services/fcmService';
import { saveUserProfileSetup, updateUserPreferences } from '@/src/services/userService';
import type {
  DateFormatOption,
  FcmTokenDocument,
  NotificationModuleKey,
  NotificationSettingsData,
  ThemeMode,
  TimeFormatOption,
  WeekStartOption,
} from '@/src/types/user';
import { formatDateByPreference } from '@/src/utils/date';
import { getUserFriendlyErrorMessage } from '@/src/utils/firestoreError';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  FOCUS_AREA_OPTIONS,
  LEAD_TIME_OPTIONS,
  VALIDATION_LIMITS,
  normalizeNotificationSettings,
  validateBio,
  validateDailyGoal,
  validateDisplayName,
  validateFullName,
  validatePhotoUrl,
} from '@/src/utils/validation';

const TIMEZONE_OPTIONS = [
  'Asia/Jakarta',
  'Asia/Makassar',
  'Asia/Jayapura',
  'Asia/Singapore',
  'UTC',
];

const DATE_FORMAT_OPTIONS: { value: DateFormatOption; label: string }[] = [
  { value: 'id-long', label: 'Lengkap Indonesia (Kamis, 3 Des 2026)' },
  { value: 'dd-mm-yyyy', label: 'DD/MM/YYYY (03/12/2026)' },
  { value: 'yyyy-mm-dd', label: 'ISO YYYY-MM-DD (2026-12-03)' },
];

const NOTIFICATION_TYPE_OPTIONS: {
  key: NotificationModuleKey;
  label: string;
  description: string;
}[] = [
  {
    key: 'tasks',
    label: 'Tugas & Deadline',
    description: 'Pengingat tugas Planner sebelum batas waktu berakhir.',
  },
  {
    key: 'calendarSchedule',
    label: 'Kalender & Jadwal',
    description: 'Notifikasi sebelum jadwal berwaktu pada Planner dimulai.',
  },
  {
    key: 'reminders',
    label: 'Pengingat Pribadi',
    description: 'Pengingat cepat dan checklist pengingat pribadi.',
  },
  {
    key: 'habits',
    label: 'Habit Tracker',
    description: 'Pengingat harian kebiasaan sesuai hari dan jam pilihan.',
  },
  {
    key: 'workouts',
    label: 'Workout Planner',
    description: 'Pengingat sesi olahraga yang dijadwalkan.',
  },
  {
    key: 'goals',
    label: 'Tujuan & Milestone',
    description: 'Pengingat tanggal target tujuan dan tenggat milestone.',
  },
];

type BrowserNotificationStatus = 'unsupported' | NotificationPermission;

function readBrowserNotificationStatus(): BrowserNotificationStatus {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export function SettingsProfilePage() {
  const { user, userAccount, connectionStatus, applyThemeMode, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoLoadError, setPhotoLoadError] = useState(false);
  const [bio, setBio] = useState('');
  const [dailyRoutineGoal, setDailyRoutineGoal] = useState('');
  const [focusAreas, setFocusAreas] = useState<string[]>([]);
  const [timezone, setTimezone] = useState('Asia/Jakarta');
  const [weekStartsOn, setWeekStartsOn] = useState<WeekStartOption>('monday');
  const [timeFormat, setTimeFormat] = useState<TimeFormatOption>('24h');
  const [dateFormat, setDateFormat] = useState<DateFormatOption>('id-long');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [emailReminders, setEmailReminders] = useState(true);
  const [browserNotifications, setBrowserNotifications] = useState(false);
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettingsData>(
    DEFAULT_NOTIFICATION_SETTINGS
  );
  const [compactDensity, setCompactDensity] = useState(false);

  const [notifStatus, setNotifStatus] = useState<BrowserNotificationStatus>(() =>
    readBrowserNotificationStatus()
  );
  const [fcmCapabilities, setFcmCapabilities] = useState<FcmCapabilities | null>(null);
  const [fcmSyncResult, setFcmSyncResult] = useState<FcmSyncResult | null>(null);
  const [registeredDevices, setRegisteredDevices] = useState<FcmTokenDocument[]>([]);
  const [fcmRulesPending, setFcmRulesPending] = useState(false);
  const [requestingNotif, setRequestingNotif] = useState(false);
  const [sendingTestPush, setSendingTestPush] = useState(false);
  const [savingTheme, setSavingTheme] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [resetSentNotice, setResetSentNotice] = useState<string | null>(null);

  const [errors, setErrors] = useState<{
    fullName?: string | null;
    displayName?: string | null;
    photoUrl?: string | null;
    bio?: string | null;
    dailyRoutineGoal?: string | null;
  }>({});
  const [saving, setSaving] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!userAccount) return;
    setFullName(userAccount.profile.fullName || '');
    setDisplayName(userAccount.profile.displayName || '');
    setPhotoUrl(userAccount.profile.photoUrl || user?.photoURL || '');
    setPhotoLoadError(false);
    setBio(userAccount.profile.bio || '');
    setDailyRoutineGoal(userAccount.profile.dailyRoutineGoal || '');
    setFocusAreas(userAccount.profile.focusAreas || []);
    setTimezone(userAccount.profile.timezone || 'Asia/Jakarta');
    setWeekStartsOn(userAccount.preferences.weekStartsOn);
    setTimeFormat(userAccount.preferences.timeFormat);
    setDateFormat(userAccount.preferences.dateFormat ?? 'id-long');
    setTheme(userAccount.preferences.theme ?? 'light');
    setEmailReminders(userAccount.preferences.emailReminders);
    const normalizedNotif = normalizeNotificationSettings(
      userAccount.preferences.notificationSettings ??
        readLocalNotificationSettingsFallback(user?.uid),
      userAccount.preferences.browserNotifications
    );
    setNotificationSettings(normalizedNotif);
    setBrowserNotifications(normalizedNotif.enabled);
    setCompactDensity(userAccount.preferences.compactDensity);
  }, [userAccount, user?.uid, user?.photoURL]);

  useEffect(() => {
    let active = true;
    void getFcmCapabilities().then((caps) => {
      if (!active) return;
      setFcmCapabilities(caps);
      setNotifStatus(caps.permission);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user?.uid || !user.emailVerified) {
      setRegisteredDevices([]);
      setFcmRulesPending(false);
      return;
    }

    let unsubscribe = () => {};
    try {
      unsubscribe = subscribeUserFcmTokens(
        user.uid,
        (tokens) => {
          setRegisteredDevices(tokens);
          setFcmRulesPending(false);
        },
        (err) => {
          setRegisteredDevices([]);
          if (err.message === 'RULES_NOT_DEPLOYED') {
            setFcmRulesPending(true);
          }
        }
      );
    } catch {
      setRegisteredDevices([]);
    }
    return () => unsubscribe();
  }, [user?.uid, user?.emailVerified]);

  const datePreview = useMemo(
    () => formatDateByPreference(new Date(), dateFormat),
    [dateFormat]
  );

  const initials = useMemo(() => {
    const src = (displayName || fullName || user?.email || 'P').trim();
    return src.slice(0, 2).toUpperCase();
  }, [displayName, fullName, user?.email]);

  const trimmedPhoto = photoUrl.trim();
  const hasValidPreviewUrl = /^https:\/\/.+/.test(trimmedPhoto) && !photoLoadError;

  const toggleFocusArea = (area: string) => {
    if (focusAreas.includes(area)) {
      setFocusAreas((prev) => prev.filter((item) => item !== area));
      return;
    }
    if (focusAreas.length >= VALIDATION_LIMITS.FOCUS_AREA_MAX_COUNT) {
      showToast({
        type: 'info',
        title: 'Maksimal 6 area fokus',
        description: 'Lepaskan salah satu pilihan sebelum menambah fokus baru.',
      });
      return;
    }
    setFocusAreas((prev) => [...prev, area]);
  };

  const handleThemeSwitch = async (nextTheme: ThemeMode) => {
    if (nextTheme === theme && !savingTheme) return;
    setTheme(nextTheme);
    applyThemeMode(nextTheme);

    if (!user) return;
    setSavingTheme(true);
    try {
      await updateUserPreferences(user.uid, {
        weekStartsOn,
        timeFormat,
        emailReminders,
        compactDensity,
        theme: nextTheme,
        dateFormat,
        browserNotifications: notificationSettings.enabled,
        notificationSettings,
      });
      showToast({
        type: 'success',
        title: nextTheme === 'dark' ? 'Mode Gelap aktif' : 'Mode Terang aktif',
        description: 'Preferensi tema disimpan ke akun Anda.',
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menyimpan tema',
        description: getUserFriendlyErrorMessage(error, 'Silakan coba lagi.'),
      });
    } finally {
      setSavingTheme(false);
    }
  };

  const syncDeviceNotifications = async (requestPermissionIfDefault: boolean) => {
    if (!user?.uid) return;
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifStatus('unsupported');
      showToast({
        type: 'info',
        title: 'Tidak didukung peramban',
        description: 'Peramban ini tidak menyediakan API notifikasi web.',
      });
      return;
    }

    setRequestingNotif(true);
    try {
      const result = await registerAndSyncFcmToken(
        user.uid,
        timezone,
        requestPermissionIfDefault
      );
      setFcmSyncResult(result);
      const caps = await getFcmCapabilities();
      setFcmCapabilities(caps);
      setNotifStatus(caps.permission);

      if (result.status === 'synced') {
        setFcmRulesPending(false);
        const nextSettings: NotificationSettingsData = {
          ...notificationSettings,
          enabled: true,
        };
        setNotificationSettings(nextSettings);
        setBrowserNotifications(true);
        await updateUserPreferences(user.uid, {
          weekStartsOn,
          timeFormat,
          emailReminders,
          compactDensity,
          theme,
          dateFormat,
          browserNotifications: true,
          notificationSettings: nextSettings,
        });
        showToast({
          type: 'success',
          title: 'Perangkat siap menerima push FCM',
          description:
            'Notifikasi real-time Planify aktif meski aplikasi ditutup atau layar HP terkunci.',
        });
      } else if (
        result.status === 'rules_pending' ||
        result.status === 'vapid_missing' ||
        result.status === 'unsupported'
      ) {
        if (result.status === 'rules_pending') {
          setFcmRulesPending(true);
        }
        if (caps.permission === 'granted') {
          const nextSettings: NotificationSettingsData = {
            ...notificationSettings,
            enabled: true,
          };
          setNotificationSettings(nextSettings);
          setBrowserNotifications(true);
        }
        showToast({
          type: 'info',
          title:
            result.status === 'rules_pending'
              ? 'Menunggu Deploy Firestore Rules'
              : 'Mode Fallback Lokal Aktif',
          description: result.message || 'Notifikasi berjalan melalui Service Worker lokal.',
        });
      } else if (result.status === 'permission_denied') {
        setNotificationSettings((prev) => ({ ...prev, enabled: false }));
        setBrowserNotifications(false);
        showToast({
          type: 'error',
          title: 'Izin notifikasi diblokir',
          description:
            'Aktifkan izin notifikasi di pengaturan situs Chrome/Android agar pengingat dapat tampil.',
        });
      } else if (result.status === 'offline') {
        showToast({
          type: 'info',
          title: 'Perangkat sedang offline',
          description:
            'Preferensi tetap disimpan lokal dan token FCM akan disinkronkan saat koneksi kembali.',
        });
      } else {
        showToast({
          type: 'info',
          title: 'Status notifikasi diperbarui',
          description: result.message || 'Izin notifikasi belum diberikan.',
        });
      }
    } finally {
      setRequestingNotif(false);
    }
  };

  const handleToggleMasterNotification = async (checked: boolean) => {
    const nextSettings: NotificationSettingsData = {
      ...notificationSettings,
      enabled: checked,
    };
    setNotificationSettings(nextSettings);
    setBrowserNotifications(checked);

    if (checked) {
      await syncDeviceNotifications(true);
    } else if (user?.uid) {
      await deactivateCurrentFcmToken(user.uid);
      setFcmSyncResult(null);
    }
  };

  const handleToggleNotificationType = (key: NotificationModuleKey) => {
    setNotificationSettings((prev) => ({
      ...prev,
      types: {
        ...prev.types,
        [key]: !prev.types[key],
      },
    }));
  };

  const handleSendTestPush = async () => {
    setSendingTestPush(true);
    try {
      const res = await sendTestPushNotification();
      showToast({
        type: 'success',
        title:
          res.mode === 'fcm'
            ? `Notifikasi uji FCM dikirim (${res.sentCount} perangkat)`
            : 'Notifikasi uji lokal ditampilkan',
        description:
          res.mode === 'fcm'
            ? 'Periksa panel notifikasi perangkat Anda.'
            : 'Ditampilkan via Service Worker perangkat saat ini.',
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal mengirim notifikasi uji',
        description: getUserFriendlyErrorMessage(
          error,
          'Pastikan izin notifikasi telah diaktifkan.'
        ),
      });
    } finally {
      setSendingTestPush(false);
    }
  };

  const handleSendPasswordReset = async () => {
    if (!user?.email || sendingReset) return;
    setSendingReset(true);
    setResetSentNotice(null);
    try {
      await requestPasswordReset(user.email);
      const notice = `Tautan reset kata sandi telah dikirim ke ${user.email}.`;
      setResetSentNotice(notice);
      showToast({
        type: 'success',
        title: 'Email reset kata sandi terkirim',
        description: 'Periksa kotak masuk atau folder spam email Anda.',
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal mengirim email reset',
        description: getUserFriendlyErrorMessage(error, 'Coba beberapa saat lagi.'),
      });
    } finally {
      setSendingReset(false);
    }
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!user) return;

    const nextErrors = {
      fullName: validateFullName(fullName),
      displayName: validateDisplayName(displayName),
      photoUrl: validatePhotoUrl(photoUrl),
      bio: validateBio(bio),
      dailyRoutineGoal: validateDailyGoal(dailyRoutineGoal),
    };
    setErrors(nextErrors);

    if (
      nextErrors.fullName ||
      nextErrors.displayName ||
      nextErrors.photoUrl ||
      nextErrors.bio ||
      nextErrors.dailyRoutineGoal
    ) {
      return;
    }

    setSaving(true);
    try {
      const normalizedNotif = normalizeNotificationSettings(
        notificationSettings,
        browserNotifications
      );
      await saveUserProfileSetup(
        user,
        {
          fullName,
          displayName,
          photoUrl: trimmedPhoto,
          bio,
          focusAreas,
          dailyRoutineGoal,
          timezone,
          preferences: {
            weekStartsOn,
            timeFormat,
            emailReminders,
            compactDensity,
            theme,
            dateFormat,
            browserNotifications: normalizedNotif.enabled,
            notificationSettings: normalizedNotif,
          },
        },
        userAccount
      );
      applyThemeMode(theme);
      if (normalizedNotif.enabled && notifStatus === 'granted') {
        void registerAndSyncFcmToken(user.uid, timezone, false);
      }

      showToast({
        type: 'success',
        title: 'Perubahan tersimpan',
        description: 'Profil dan seluruh preferensi Anda telah diperbarui di Cloud Firestore.',
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menyimpan perubahan',
        description: getUserFriendlyErrorMessage(error, 'Silakan periksa koneksi Anda dan coba lagi.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setLogoutModalOpen(false);
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const notifStatusLabel =
    notifStatus === 'granted'
      ? 'Diizinkan oleh peramban'
      : notifStatus === 'denied'
        ? 'Diblokir oleh peramban'
        : notifStatus === 'default'
          ? 'Belum diminta'
          : 'Tidak didukung peramban ini';

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-6 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF]">
            Settings &amp; Profile
          </h1>
          <p className="text-sm text-[#29242A]/68 dark:text-[#F7F3EF]/72">
            Kelola profil pribadi, tema tampilan, format tanggal, notifikasi, keamanan akun, dan
            instalasi PWA.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Editable Form */}
          <Card className="lg:col-span-8">
            <form onSubmit={handleSave} className="space-y-6" noValidate>
              {/* Profile Section */}
              <div className="space-y-5">
                <div className="flex items-center gap-2 text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                  <UserCircle2
                    className="h-5 w-5 text-[#783B4B] dark:text-[#F7F3EF]"
                    aria-hidden="true"
                  />
                  <h2>Identitas Profil</h2>
                </div>

                {/* Live Avatar Preview + Photo URL Input */}
                <div className="flex flex-col sm:flex-row sm:items-start gap-4 rounded-xl border border-[#29242A]/10 dark:border-[#F7F3EF]/12 bg-[#F7F3EF]/65 dark:bg-[#231E24] p-4">
                  <div className="flex items-center gap-3 shrink-0">
                    {hasValidPreviewUrl ? (
                      <img
                        src={trimmedPhoto}
                        alt={`Foto profil ${displayName || fullName || 'Pengguna'}`}
                        onError={() => setPhotoLoadError(true)}
                        className="h-14 w-14 rounded-2xl object-cover border border-[#29242A]/15 dark:border-[#F7F3EF]/20"
                      />
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#783B4B] text-[#F7F3EF] text-base font-semibold">
                        {initials}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-2 min-w-0">
                    <Input
                      label="URL Foto Profil (HTTPS, Opsional)"
                      type="url"
                      placeholder="https://contoh.com/foto-profil.jpg"
                      value={photoUrl}
                      onChange={(e) => {
                        setPhotoUrl(e.target.value);
                        setPhotoLoadError(false);
                        if (errors.photoUrl) setErrors((p) => ({ ...p, photoUrl: null }));
                      }}
                      error={errors.photoUrl}
                      disabled={saving}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] text-[#29242A]/62 dark:text-[#F7F3EF]/62 leading-relaxed">
                        Masukkan tautan gambar HTTPS publik untuk foto profil Anda.
                      </p>
                      {trimmedPhoto && (
                        <button
                          type="button"
                          onClick={() => {
                            setPhotoUrl('');
                            setPhotoLoadError(false);
                            setErrors((p) => ({ ...p, photoUrl: null }));
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF] hover:underline"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          Hapus Foto
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Nama Lengkap"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (errors.fullName) setErrors((p) => ({ ...p, fullName: null }));
                    }}
                    error={errors.fullName}
                    disabled={saving}
                    required
                  />
                  <Input
                    label="Nama Panggilan"
                    value={displayName}
                    onChange={(e) => {
                      setDisplayName(e.target.value);
                      if (errors.displayName) setErrors((p) => ({ ...p, displayName: null }));
                    }}
                    error={errors.displayName}
                    disabled={saving}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="settings-bio"
                      className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]"
                    >
                      Bio / Catatan Pribadi
                    </label>
                    <span className="text-xs text-[#29242A]/50 dark:text-[#F7F3EF]/50 tabular-nums">
                      {bio.length}/{VALIDATION_LIMITS.BIO_MAX}
                    </span>
                  </div>
                  <textarea
                    id="settings-bio"
                    rows={3}
                    maxLength={VALIDATION_LIMITS.BIO_MAX}
                    value={bio}
                    onChange={(e) => {
                      setBio(e.target.value);
                      if (errors.bio) setErrors((p) => ({ ...p, bio: null }));
                    }}
                    disabled={saving}
                    className="w-full rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-4 py-2.5 text-sm text-[#29242A] dark:text-[#F7F3EF] focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/25 dark:focus:ring-[#F7F3EF]/15"
                  />
                  {errors.bio && (
                    <p role="alert" className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                      {errors.bio}
                    </p>
                  )}
                </div>

                <Input
                  label="Target Rutinitas Harian"
                  value={dailyRoutineGoal}
                  onChange={(e) => {
                    setDailyRoutineGoal(e.target.value);
                    if (errors.dailyRoutineGoal) {
                      setErrors((p) => ({ ...p, dailyRoutineGoal: null }));
                    }
                  }}
                  error={errors.dailyRoutineGoal}
                  disabled={saving}
                />

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
                      Area Fokus
                    </span>
                    <span className="text-xs text-[#29242A]/55 dark:text-[#F7F3EF]/55 tabular-nums">
                      {focusAreas.length}/{VALIDATION_LIMITS.FOCUS_AREA_MAX_COUNT}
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
                            'flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 min-h-[44px] text-left text-xs font-medium transition-colors',
                            selected
                              ? 'border-[#783B4B] bg-[#783B4B] text-[#F7F3EF]'
                              : 'border-[#29242A]/15 dark:border-[#F7F3EF]/16 bg-[#F7F3EF]/60 dark:bg-[#231E24] text-[#29242A] dark:text-[#F7F3EF]/85 hover:border-[#29242A]/30 dark:hover:border-[#F7F3EF]/35',
                          ].join(' ')}
                        >
                          <span className="truncate">{area}</span>
                          {selected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Theme & Appearance Section */}
              <div className="space-y-4 border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12 pt-6">
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                    Tema &amp; Preferensi Tampilan
                  </h2>
                  <p className="text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/65">
                    Pilih nuansa Ivory Terang atau Charcoal Gelap dengan palet konsisten Planify.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={savingTheme}
                    onClick={() => handleThemeSwitch('light')}
                    aria-pressed={theme === 'light'}
                    className={[
                      'flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-colors',
                      theme === 'light'
                        ? 'border-[#783B4B] bg-[#783B4B]/10 dark:bg-[#783B4B]/35'
                        : 'border-[#29242A]/14 dark:border-[#F7F3EF]/16 bg-white dark:bg-[#231E24] hover:border-[#29242A]/30 dark:hover:border-[#F7F3EF]/35',
                    ].join(' ')}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7F3EF] text-[#29242A] border border-[#29242A]/15">
                        <Sun className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                          Mode Terang
                        </p>
                        <p className="text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/65">
                          Latar Ivory #F7F3EF
                        </p>
                      </div>
                    </div>
                    {theme === 'light' && (
                      <Check
                        className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={savingTheme}
                    onClick={() => handleThemeSwitch('dark')}
                    aria-pressed={theme === 'dark'}
                    className={[
                      'flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-colors',
                      theme === 'dark'
                        ? 'border-[#783B4B] dark:border-[#F7F3EF]/45 bg-[#783B4B]/10 dark:bg-[#783B4B]/35'
                        : 'border-[#29242A]/14 dark:border-[#F7F3EF]/16 bg-white dark:bg-[#231E24] hover:border-[#29242A]/30 dark:hover:border-[#F7F3EF]/35',
                    ].join(' ')}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#29242A] text-[#F7F3EF] border border-[#F7F3EF]/20">
                        <Moon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                          Mode Gelap
                        </p>
                        <p className="text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/65">
                          Latar Charcoal #29242A
                        </p>
                      </div>
                    </div>
                    {theme === 'dark' && (
                      <Check
                        className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </div>

                {/* Date Format, Timezone, Week Start, Time Format */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="settings-date-format"
                      className="text-xs font-medium text-[#29242A]/75 dark:text-[#F7F3EF]/75"
                    >
                      Format Tanggal
                    </label>
                    <select
                      id="settings-date-format"
                      value={dateFormat}
                      onChange={(e) => setDateFormat(e.target.value as DateFormatOption)}
                      disabled={saving}
                      className="w-full min-h-[44px] rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3 text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none"
                    >
                      {DATE_FORMAT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-[#29242A]/60 dark:text-[#F7F3EF]/60">
                      Pratinjau: <strong className="font-medium">{datePreview}</strong>
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="settings-tz"
                      className="text-xs font-medium text-[#29242A]/75 dark:text-[#F7F3EF]/75"
                    >
                      Zona Waktu
                    </label>
                    <select
                      id="settings-tz"
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      disabled={saving}
                      className="w-full min-h-[44px] rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3 text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none"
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
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <span className="block text-xs font-medium text-[#29242A]/75 dark:text-[#F7F3EF]/75">
                      Awal Pekan
                    </span>
                    <button
                      type="button"
                      onClick={() => setWeekStartsOn((p) => (p === 'monday' ? 'sunday' : 'monday'))}
                      className="w-full min-h-[44px] rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3 text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] hover:border-[#29242A]/30 dark:hover:border-[#F7F3EF]/35"
                    >
                      {weekStartsOn === 'monday' ? 'Senin' : 'Minggu'}
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-xs font-medium text-[#29242A]/75 dark:text-[#F7F3EF]/75">
                      Format Jam
                    </span>
                    <button
                      type="button"
                      onClick={() => setTimeFormat((p) => (p === '24h' ? '12h' : '24h'))}
                      className="w-full min-h-[44px] rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3 text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] hover:border-[#29242A]/30 dark:hover:border-[#F7F3EF]/35 tabular-nums"
                    >
                      {timeFormat}
                    </button>
                  </div>
                </div>
              </div>

              {/* Notifications & Density Section */}
              <div className="space-y-4 border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12 pt-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                    <Bell className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF]" aria-hidden="true" />
                    <h2>Notifikasi &amp; Pengingat Real-Time (FCM)</h2>
                  </div>
                  <span className="text-[11px] font-medium text-[#29242A]/65 dark:text-[#F7F3EF]/65">
                    {fcmCapabilities?.deviceLabel || 'Perangkat Web'}
                  </span>
                </div>

                {/* Master Push / Real-Time Toggle + Device Sync */}
                <div className="rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-[#F7F3EF] dark:bg-[#231E24] px-4 py-3.5 space-y-3">
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <div className="space-y-0.5">
                      <span className="block text-xs font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                        Aktifkan notifikasi real-time &amp; background push
                      </span>
                      <span className="block text-[11px] text-[#29242A]/65 dark:text-[#F7F3EF]/65">
                        Pengingat tetap muncul di Android meski aplikasi ditutup atau layar terkunci.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={notificationSettings.enabled}
                      onChange={(e) => void handleToggleMasterNotification(e.target.checked)}
                      className="h-4 w-4 accent-[#783B4B] shrink-0"
                    />
                  </label>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#29242A]/70 dark:text-[#F7F3EF]/70 border-t border-[#29242A]/8 dark:border-[#F7F3EF]/10 pt-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span>Status izin: {notifStatusLabel}</span>
                      {connectionStatus === 'offline' && (
                        <span className="font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                          • Mode offline (sinkronisasi otomatis saat online)
                        </span>
                      )}
                      {fcmCapabilities && !fcmCapabilities.vapidConfigured && (
                        <span className="font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                          • Fallback lokal aktif (VITE_FIREBASE_VAPID_KEY belum diatur)
                        </span>
                      )}
                      {fcmCapabilities?.vapidConfigured &&
                        notifStatus === 'granted' &&
                        registeredDevices.length > 0 && (
                          <span className="inline-flex items-center gap-1 font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            FCM Aktif ({registeredDevices.length} perangkat)
                          </span>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {notifStatus !== 'unsupported' && (
                        <Button
                          variant="outline"
                          loading={requestingNotif}
                          onClick={() => void syncDeviceNotifications(true)}
                        >
                          <RefreshCw className="h-3.5 w-3.5 inline mr-1.5" aria-hidden="true" />
                          {notifStatus === 'granted'
                            ? 'Sinkronkan Perangkat'
                            : 'Izinkan & Aktifkan Push'}
                        </Button>
                      )}
                      {notifStatus === 'granted' && notificationSettings.enabled && (
                        <Button
                          variant="outline"
                          loading={sendingTestPush}
                          onClick={() => void handleSendTestPush()}
                        >
                          <Send className="h-3.5 w-3.5 inline mr-1.5" aria-hidden="true" />
                          Uji Notifikasi
                        </Button>
                      )}
                    </div>
                  </div>

                  {notifStatus === 'denied' && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-lg border border-[#783B4B]/25 bg-[#783B4B]/8 dark:bg-[#783B4B]/25 px-3 py-2.5 text-[11px] text-[#29242A] dark:text-[#F7F3EF]"
                    >
                      <AlertTriangle
                        className="h-4 w-4 shrink-0 text-[#783B4B] dark:text-[#F7F3EF] mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="space-y-0.5 leading-relaxed">
                        <p className="font-semibold">Izin notifikasi diblokir oleh perangkat/browser.</p>
                        <p>
                          Untuk Android Chrome/PWA: ketuk ikon pengaturan situs di bilah alamat (atau
                          tahan ikon aplikasi Planify → Info Aplikasi → Izin → Notifikasi → Izinkan),
                          lalu tekan <strong>Sinkronkan Perangkat</strong>.
                        </p>
                      </div>
                    </div>
                  )}

                  {fcmRulesPending && (
                    <div className="flex items-start gap-2 rounded-lg border border-[#29242A]/15 dark:border-[#F7F3EF]/20 bg-white dark:bg-[#221D23] px-3 py-2.5 text-[11px] text-[#29242A]/85 dark:text-[#F7F3EF]/85">
                      <Info
                        className="h-4 w-4 shrink-0 text-[#783B4B] dark:text-[#F7F3EF] mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="space-y-0.5 leading-relaxed">
                        <p className="font-semibold">
                          Aturan Firestore (firestore.rules) belum di-deploy ke Firebase project.
                        </p>
                        <p>
                          Jalankan{' '}
                          <code className="font-mono text-[10px] px-1 py-0.5 rounded bg-[#29242A]/8 dark:bg-[#F7F3EF]/12">
                            npx firebase-tools deploy --only firestore,functions
                          </code>{' '}
                          agar penyimpanan token FCM dan push background aktif. Pengingat lokal
                          tetap berjalan selama browser terbuka.
                        </p>
                      </div>
                    </div>
                  )}

                  {fcmSyncResult?.message && fcmSyncResult.status !== 'synced' && notifStatus !== 'denied' && !fcmRulesPending && (
                    <p className="text-[11px] text-[#29242A]/68 dark:text-[#F7F3EF]/68">
                      {fcmSyncResult.message}
                    </p>
                  )}
                </div>

                {/* Timing & Lead Time Settings */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="notif-lead-time"
                      className="block text-xs font-medium text-[#29242A]/80 dark:text-[#F7F3EF]/80"
                    >
                      Pengingat Sebelum Deadline
                    </label>
                    <select
                      id="notif-lead-time"
                      value={notificationSettings.leadTimeMinutes}
                      onChange={(e) =>
                        setNotificationSettings((prev) => ({
                          ...prev,
                          leadTimeMinutes: Number(e.target.value),
                        }))
                      }
                      disabled={saving}
                      className="w-full min-h-[44px] rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3 text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none"
                    >
                      {LEAD_TIME_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="notif-default-hour"
                      className="block text-xs font-medium text-[#29242A]/80 dark:text-[#F7F3EF]/80"
                    >
                      Jam Pengingat Default
                    </label>
                    <input
                      id="notif-default-hour"
                      type="time"
                      value={notificationSettings.defaultReminderHour}
                      onChange={(e) =>
                        setNotificationSettings((prev) => ({
                          ...prev,
                          defaultReminderHour: e.target.value || '08:00',
                        }))
                      }
                      disabled={saving}
                      className="w-full min-h-[44px] rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3 text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] tabular-nums focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="notif-habit-hour"
                      className="block text-xs font-medium text-[#29242A]/80 dark:text-[#F7F3EF]/80"
                    >
                      Jam Pengingat Kebiasaan
                    </label>
                    <input
                      id="notif-habit-hour"
                      type="time"
                      value={notificationSettings.habitReminderHour}
                      onChange={(e) =>
                        setNotificationSettings((prev) => ({
                          ...prev,
                          habitReminderHour: e.target.value || '08:00',
                        }))
                      }
                      disabled={saving}
                      className="w-full min-h-[44px] rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3 text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] tabular-nums focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-[#29242A]/60 dark:text-[#F7F3EF]/60">
                  Jadwal pengiriman mengikuti zona waktu lokal Anda ({timezone}). Jam pengingat default
                  dipakai untuk tugas, latihan, atau target yang tidak memiliki jam spesifik.
                </p>

                {/* Per-Module Notification Types */}
                <div className="space-y-2">
                  <span className="block text-xs font-medium text-[#29242A]/80 dark:text-[#F7F3EF]/80">
                    Jenis Notifikasi yang Diterima
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {NOTIFICATION_TYPE_OPTIONS.map((item) => (
                      <label
                        key={item.key}
                        className="flex items-start justify-between gap-3 rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-[#F7F3EF] dark:bg-[#231E24] px-3.5 py-2.5 cursor-pointer"
                      >
                        <div className="space-y-0.5">
                          <span className="block text-xs font-medium text-[#29242A] dark:text-[#F7F3EF]">
                            {item.label}
                          </span>
                          <span className="block text-[11px] text-[#29242A]/60 dark:text-[#F7F3EF]/60 leading-snug">
                            {item.description}
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={notificationSettings.types[item.key]}
                          onChange={() => handleToggleNotificationType(item.key)}
                          className="mt-0.5 h-4 w-4 accent-[#783B4B] shrink-0"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Registered Active Devices */}
                {registeredDevices.length > 0 && (
                  <div className="rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#221D23] px-4 py-3 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                      <Smartphone
                        className="h-3.5 w-3.5 text-[#783B4B] dark:text-[#F7F3EF]"
                        aria-hidden="true"
                      />
                      <span>Perangkat Push Terdaftar ({registeredDevices.length})</span>
                    </div>
                    <ul className="space-y-1.5">
                      {registeredDevices.map((dev) => (
                        <li
                          key={dev.id}
                          className="flex items-center justify-between gap-2 text-[11px] text-[#29242A]/75 dark:text-[#F7F3EF]/75"
                        >
                          <span className="font-medium truncate">{dev.deviceLabel}</span>
                          <span className="text-[#29242A]/55 dark:text-[#F7F3EF]/55 shrink-0">
                            {dev.timezone}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <label className="flex items-center justify-between gap-3 rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-[#F7F3EF] dark:bg-[#231E24] px-4 py-3 cursor-pointer">
                  <span className="text-xs font-medium text-[#29242A] dark:text-[#F7F3EF]">
                    Preferensi pengingat email
                  </span>
                  <input
                    type="checkbox"
                    checked={emailReminders}
                    onChange={(e) => setEmailReminders(e.target.checked)}
                    className="h-4 w-4 accent-[#783B4B]"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-[#F7F3EF] dark:bg-[#231E24] px-4 py-3 cursor-pointer">
                  <span className="text-xs font-medium text-[#29242A] dark:text-[#F7F3EF]">
                    Tampilan daftar ringkas (compact density)
                  </span>
                  <input
                    type="checkbox"
                    checked={compactDensity}
                    onChange={(e) => setCompactDensity(e.target.checked)}
                    className="h-4 w-4 accent-[#783B4B]"
                  />
                </label>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" variant="primary" loading={saving}>
                  Simpan Perubahan
                </Button>
              </div>
            </form>
          </Card>

          {/* Right Column: Account, Security, PWA & App Info */}
          <div className="lg:col-span-4 space-y-5">
            <Card>
              <div className="space-y-4">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                  <ShieldCheck
                    className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF]"
                    aria-hidden="true"
                  />
                  <span>Informasi &amp; Keamanan Akun</span>
                </div>

                <dl className="space-y-3 text-xs">
                  <div>
                    <dt className="text-[#29242A]/55 dark:text-[#F7F3EF]/55">Email Terdaftar</dt>
                    <dd className="mt-0.5 font-medium text-[#29242A] dark:text-[#F7F3EF] break-all">
                      {user?.email}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#29242A]/55 dark:text-[#F7F3EF]/55">Status Verifikasi</dt>
                    <dd className="mt-0.5 font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                      {user?.emailVerified ? 'Email Terverifikasi' : 'Belum Terverifikasi'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#29242A]/55 dark:text-[#F7F3EF]/55">Isolasi Data</dt>
                    <dd className="mt-0.5 font-medium text-[#29242A] dark:text-[#F7F3EF]">
                      Terkunci khusus untuk akun Anda
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#29242A]/55 dark:text-[#F7F3EF]/55">Status Sinkronisasi</dt>
                    <dd className="mt-0.5 font-medium text-[#29242A] dark:text-[#F7F3EF]">
                      {connectionStatus === 'connected'
                        ? 'Terhubung'
                        : connectionStatus === 'checking'
                          ? 'Memeriksa koneksi...'
                          : connectionStatus === 'offline'
                            ? 'Sedang offline'
                            : 'Belum terkonfigurasi'}
                    </dd>
                  </div>
                </dl>

                <div className="border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12 pt-4 space-y-2.5">
                  <Button
                    variant="outline"
                    fullWidth
                    loading={sendingReset}
                    onClick={handleSendPasswordReset}
                  >
                    <KeyRound className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
                    Kirim Email Reset Kata Sandi
                  </Button>

                  {resetSentNotice && (
                    <p className="text-[11px] text-[#783B4B] dark:text-[#F7F3EF]/85 leading-relaxed">
                      {resetSentNotice}
                    </p>
                  )}

                  <Button
                    variant="outline"
                    fullWidth
                    onClick={() => setLogoutModalOpen(true)}
                  >
                    <LogOut className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
                    Keluar dari Akun
                  </Button>
                </div>
              </div>
            </Card>

            <Card tone="ivory">
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                  Aplikasi PWA
                </h3>
                <p className="text-xs leading-relaxed text-[#29242A]/70 dark:text-[#F7F3EF]/70">
                  Pasang Planify di layar utama Android atau Desktop untuk peluncuran cepat tanpa
                  bilah peramban.
                </p>
                <PWAInstallButton variant="card" />
              </div>
            </Card>

            <Card>
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                  <Info className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF]" aria-hidden="true" />
                  <span>Tentang Aplikasi</span>
                </div>
                <dl className="space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#29242A]/60 dark:text-[#F7F3EF]/60">Nama</dt>
                    <dd className="font-semibold text-[#29242A] dark:text-[#F7F3EF]">Planify</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#29242A]/60 dark:text-[#F7F3EF]/60">Versi</dt>
                    <dd className="font-mono text-[#29242A] dark:text-[#F7F3EF]">
                      v{packageJson.version}
                    </dd>
                  </div>
                  <div className="pt-1 border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12">
                    <dt className="text-[#29242A]/60 dark:text-[#F7F3EF]/60">Tagline</dt>
                    <dd className="mt-0.5 font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                      Plan your life. Own your time.
                    </dd>
                  </div>
                </dl>
              </div>
            </Card>
          </div>
        </div>
      </div>

      <Modal
        open={logoutModalOpen}
        onClose={() => !loggingOut && setLogoutModalOpen(false)}
        title="Keluar dari Akun?"
        description="Anda dapat masuk kembali kapan saja menggunakan email dan kata sandi Anda."
      >
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <Button
            variant="outline"
            onClick={() => setLogoutModalOpen(false)}
            disabled={loggingOut}
          >
            Batal
          </Button>
          <Button variant="primary" loading={loggingOut} onClick={handleLogout}>
            Ya, Keluar
          </Button>
        </div>
      </Modal>
    </AppShell>
  );
}
