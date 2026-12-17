// Blueprint-synchronized validation constants (matches firebase-blueprint.json & firestore.rules)
export const VALIDATION_LIMITS = {
  UID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  EMAIL_MAX: 254,
  PASSWORD_MIN: 8,
  PASSWORD_MAX: 128,
  FULL_NAME_MIN: 2,
  FULL_NAME_MAX: 80,
  DISPLAY_NAME_MIN: 2,
  DISPLAY_NAME_MAX: 40,
  BIO_MAX: 280,
  FOCUS_AREA_MAX_COUNT: 6,
  FOCUS_AREA_ITEM_MAX: 40,
  DAILY_GOAL_MAX: 140,
  TIMEZONE_MIN: 2,
  TIMEZONE_MAX: 64,
  TASK_TITLE_MIN: 1,
  TASK_TITLE_MAX: 200,
  TASK_NOTES_MAX: 4000,
  TASK_DURATION_MAX: 1440,
  HABIT_TITLE_MAX: 120,
  HABIT_DESC_MAX: 1000,
  GOAL_TITLE_MAX: 160,
  GOAL_DESC_MAX: 2000,
  MILESTONE_TITLE_MAX: 200,
  JOURNAL_TITLE_MAX: 200,
  JOURNAL_CONTENT_MAX: 20000,
  WORKOUT_TITLE_MAX: 160,
  ACTIVITY_TYPE_MAX: 80,
  HEALTH_NOTES_MAX: 2000,
  HEALTH_DURATION_MAX: 1440,
  NOTE_TITLE_MAX: 200,
  NOTE_CONTENT_MAX: 30000,
  NOTE_CATEGORY_MAX: 50,
  COLLECTION_NAME_MAX: 120,
  COLLECTION_DESC_MAX: 1000,
  CHECKLIST_TITLE_MAX: 160,
  CHECKLIST_DESC_MAX: 1000,
  CHECKLIST_ITEM_TITLE_MAX: 200,
  PHOTO_URL_MAX: 500,
  REVIEW_TITLE_MAX: 160,
  REVIEW_REFLECTION_MAX: 5000,
  REVIEW_HIGHLIGHTS_MAX: 4000,
  REVIEW_IMPROVEMENTS_MAX: 4000,
  REVIEW_TARGETS_MAX: 4000,
  REVIEW_FOCUS_MAX: 2000,
} as const;

export const FOCUS_AREA_OPTIONS = [
  'Produktivitas Harian',
  'Kebiasaan Positif',
  'Tujuan Jangka Panjang',
  'Kesehatan & Kebugaran',
  'Kualitas Tidur',
  'Jurnal & Refleksi',
  'Manajemen Catatan',
  'Evaluasi Mingguan',
] as const;

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Email wajib diisi.';
  if (trimmed.length > VALIDATION_LIMITS.EMAIL_MAX) {
    return `Email maksimal ${VALIDATION_LIMITS.EMAIL_MAX} karakter.`;
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmed)) {
    return 'Format alamat email tidak valid.';
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Kata sandi wajib diisi.';
  if (password.length < VALIDATION_LIMITS.PASSWORD_MIN) {
    return `Kata sandi minimal ${VALIDATION_LIMITS.PASSWORD_MIN} karakter.`;
  }
  if (password.length > VALIDATION_LIMITS.PASSWORD_MAX) {
    return `Kata sandi maksimal ${VALIDATION_LIMITS.PASSWORD_MAX} karakter.`;
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Kata sandi harus mengandung kombinasi huruf dan angka.';
  }
  return null;
}

export function validateConfirmPassword(password: string, confirmPassword: string): string | null {
  if (!confirmPassword) return 'Konfirmasi kata sandi wajib diisi.';
  if (password !== confirmPassword) {
    return 'Konfirmasi kata sandi tidak cocok.';
  }
  return null;
}

export function validateFullName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Nama lengkap wajib diisi.';
  if (trimmed.length < VALIDATION_LIMITS.FULL_NAME_MIN) {
    return `Nama lengkap minimal ${VALIDATION_LIMITS.FULL_NAME_MIN} karakter.`;
  }
  if (trimmed.length > VALIDATION_LIMITS.FULL_NAME_MAX) {
    return `Nama lengkap maksimal ${VALIDATION_LIMITS.FULL_NAME_MAX} karakter.`;
  }
  return null;
}

export function validateDisplayName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Nama panggilan wajib diisi.';
  if (trimmed.length < VALIDATION_LIMITS.DISPLAY_NAME_MIN) {
    return `Nama panggilan minimal ${VALIDATION_LIMITS.DISPLAY_NAME_MIN} karakter.`;
  }
  if (trimmed.length > VALIDATION_LIMITS.DISPLAY_NAME_MAX) {
    return `Nama panggilan maksimal ${VALIDATION_LIMITS.DISPLAY_NAME_MAX} karakter.`;
  }
  return null;
}

export function validateBio(bio: string): string | null {
  if (bio.trim().length > VALIDATION_LIMITS.BIO_MAX) {
    return `Bio maksimal ${VALIDATION_LIMITS.BIO_MAX} karakter.`;
  }
  return null;
}

export function validateDailyGoal(goal: string): string | null {
  if (goal.trim().length > VALIDATION_LIMITS.DAILY_GOAL_MAX) {
    return `Target harian maksimal ${VALIDATION_LIMITS.DAILY_GOAL_MAX} karakter.`;
  }
  return null;
}

export function validateTaskTitle(title: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return 'Judul tugas wajib diisi.';
  if (trimmed.length > VALIDATION_LIMITS.TASK_TITLE_MAX) {
    return `Judul tugas maksimal ${VALIDATION_LIMITS.TASK_TITLE_MAX} karakter.`;
  }
  return null;
}

export function validateTaskNotes(notes: string): string | null {
  if (notes.trim().length > VALIDATION_LIMITS.TASK_NOTES_MAX) {
    return `Catatan maksimal ${VALIDATION_LIMITS.TASK_NOTES_MAX} karakter.`;
  }
  return null;
}

export function validateHabitTitle(title: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return 'Nama kebiasaan wajib diisi.';
  if (trimmed.length > VALIDATION_LIMITS.HABIT_TITLE_MAX) {
    return `Nama kebiasaan maksimal ${VALIDATION_LIMITS.HABIT_TITLE_MAX} karakter.`;
  }
  return null;
}

export function validateHabitDescription(desc: string): string | null {
  if (desc.trim().length > VALIDATION_LIMITS.HABIT_DESC_MAX) {
    return `Deskripsi maksimal ${VALIDATION_LIMITS.HABIT_DESC_MAX} karakter.`;
  }
  return null;
}

export function validateGoalTitle(title: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return 'Judul tujuan wajib diisi.';
  if (trimmed.length > VALIDATION_LIMITS.GOAL_TITLE_MAX) {
    return `Judul tujuan maksimal ${VALIDATION_LIMITS.GOAL_TITLE_MAX} karakter.`;
  }
  return null;
}

export function validateGoalDescription(desc: string): string | null {
  if (desc.trim().length > VALIDATION_LIMITS.GOAL_DESC_MAX) {
    return `Deskripsi tujuan maksimal ${VALIDATION_LIMITS.GOAL_DESC_MAX} karakter.`;
  }
  return null;
}

export function validateMilestoneTitle(title: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return 'Judul milestone wajib diisi.';
  if (trimmed.length > VALIDATION_LIMITS.MILESTONE_TITLE_MAX) {
    return `Judul milestone maksimal ${VALIDATION_LIMITS.MILESTONE_TITLE_MAX} karakter.`;
  }
  return null;
}

export function validateJournalTitle(title: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return 'Judul jurnal wajib diisi.';
  if (trimmed.length > VALIDATION_LIMITS.JOURNAL_TITLE_MAX) {
    return `Judul jurnal maksimal ${VALIDATION_LIMITS.JOURNAL_TITLE_MAX} karakter.`;
  }
  return null;
}

export function validateJournalContent(content: string): string | null {
  const trimmed = content.trim();
  if (!trimmed) return 'Isi refleksi jurnal wajib diisi.';
  if (trimmed.length > VALIDATION_LIMITS.JOURNAL_CONTENT_MAX) {
    return `Isi jurnal maksimal ${VALIDATION_LIMITS.JOURNAL_CONTENT_MAX} karakter.`;
  }
  return null;
}

export function validateWorkoutTitle(title: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return 'Nama latihan wajib diisi.';
  if (trimmed.length > VALIDATION_LIMITS.WORKOUT_TITLE_MAX) {
    return `Nama latihan maksimal ${VALIDATION_LIMITS.WORKOUT_TITLE_MAX} karakter.`;
  }
  return null;
}

export function validateActivityType(activityType: string): string | null {
  const trimmed = activityType.trim();
  if (!trimmed) return 'Jenis aktivitas wajib diisi.';
  if (trimmed.length > VALIDATION_LIMITS.ACTIVITY_TYPE_MAX) {
    return `Jenis aktivitas maksimal ${VALIDATION_LIMITS.ACTIVITY_TYPE_MAX} karakter.`;
  }
  return null;
}

export function validateHealthDuration(minutes: number): string | null {
  if (!Number.isFinite(minutes) || Math.round(minutes) < 1) {
    return 'Durasi minimal 1 menit.';
  }
  if (Math.round(minutes) > VALIDATION_LIMITS.HEALTH_DURATION_MAX) {
    return `Durasi maksimal ${VALIDATION_LIMITS.HEALTH_DURATION_MAX} menit (24 jam).`;
  }
  return null;
}

export function validateHealthNotes(notes: string): string | null {
  if (notes.trim().length > VALIDATION_LIMITS.HEALTH_NOTES_MAX) {
    return `Catatan maksimal ${VALIDATION_LIMITS.HEALTH_NOTES_MAX} karakter.`;
  }
  return null;
}

export function validateTimeHHMM(value: string, label: string): string | null {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    return `${label} harus menggunakan format jam JJ:MM yang valid.`;
  }
  return null;
}

export function validateRequiredDateStr(value: string, label: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return `${label} wajib dipilih.`;
  }
  return null;
}

export function validateNoteTitle(title: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return 'Judul catatan wajib diisi.';
  if (trimmed.length > VALIDATION_LIMITS.NOTE_TITLE_MAX) {
    return `Judul catatan maksimal ${VALIDATION_LIMITS.NOTE_TITLE_MAX} karakter.`;
  }
  return null;
}

export function validateNoteContent(content: string): string | null {
  if (content.trim().length > VALIDATION_LIMITS.NOTE_CONTENT_MAX) {
    return `Isi catatan maksimal ${VALIDATION_LIMITS.NOTE_CONTENT_MAX} karakter.`;
  }
  return null;
}

export function validateNoteCategory(category: string): string | null {
  const trimmed = category.trim();
  if (!trimmed) return 'Kategori catatan wajib dipilih atau diisi.';
  if (trimmed.length > VALIDATION_LIMITS.NOTE_CATEGORY_MAX) {
    return `Kategori maksimal ${VALIDATION_LIMITS.NOTE_CATEGORY_MAX} karakter.`;
  }
  return null;
}

export function validateCollectionName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Nama collection wajib diisi.';
  if (trimmed.length > VALIDATION_LIMITS.COLLECTION_NAME_MAX) {
    return `Nama collection maksimal ${VALIDATION_LIMITS.COLLECTION_NAME_MAX} karakter.`;
  }
  return null;
}

export function validateCollectionDescription(desc: string): string | null {
  if (desc.trim().length > VALIDATION_LIMITS.COLLECTION_DESC_MAX) {
    return `Deskripsi collection maksimal ${VALIDATION_LIMITS.COLLECTION_DESC_MAX} karakter.`;
  }
  return null;
}

export function validateChecklistTitle(title: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return 'Judul checklist wajib diisi.';
  if (trimmed.length > VALIDATION_LIMITS.CHECKLIST_TITLE_MAX) {
    return `Judul checklist maksimal ${VALIDATION_LIMITS.CHECKLIST_TITLE_MAX} karakter.`;
  }
  return null;
}

export function validateChecklistDescription(desc: string): string | null {
  if (desc.trim().length > VALIDATION_LIMITS.CHECKLIST_DESC_MAX) {
    return `Deskripsi checklist maksimal ${VALIDATION_LIMITS.CHECKLIST_DESC_MAX} karakter.`;
  }
  return null;
}

export function validateChecklistItemTitle(title: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return 'Judul item checklist wajib diisi.';
  if (trimmed.length > VALIDATION_LIMITS.CHECKLIST_ITEM_TITLE_MAX) {
    return `Item checklist maksimal ${VALIDATION_LIMITS.CHECKLIST_ITEM_TITLE_MAX} karakter.`;
  }
  return null;
}

export function validatePhotoUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.length > VALIDATION_LIMITS.PHOTO_URL_MAX) {
    return `URL foto profil maksimal ${VALIDATION_LIMITS.PHOTO_URL_MAX} karakter.`;
  }
  if (!/^https:\/\/.+/.test(trimmed)) {
    return 'URL foto profil harus dimulai dengan https:// yang valid.';
  }
  return null;
}

export function validateReviewTitle(title: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return 'Judul evaluasi wajib diisi.';
  if (trimmed.length > VALIDATION_LIMITS.REVIEW_TITLE_MAX) {
    return `Judul evaluasi maksimal ${VALIDATION_LIMITS.REVIEW_TITLE_MAX} karakter.`;
  }
  return null;
}

export function validateReviewText(value: string, max: number, label: string): string | null {
  if (value.trim().length > max) {
    return `${label} maksimal ${max} karakter.`;
  }
  return null;
}

export function sanitizeFocusAreas(areas: string[]): string[] {
  return areas
    .map((item) => item.trim().slice(0, VALIDATION_LIMITS.FOCUS_AREA_ITEM_MAX))
    .filter((item) => item.length > 0)
    .slice(0, VALIDATION_LIMITS.FOCUS_AREA_MAX_COUNT);
}

export function getFirebaseAuthErrorMessage(error: unknown): { message: string; code?: string } {
  const errObj = error as { code?: string; message?: string };
  const code = errObj?.code ?? '';

  switch (code) {
    case 'auth/email-already-in-use':
      return { code, message: 'Email ini sudah terdaftar. Silakan masuk atau gunakan email lain.' };
    case 'auth/invalid-email':
      return { code, message: 'Format email tidak valid.' };
    case 'auth/weak-password':
      return { code, message: 'Kata sandi terlalu lemah. Gunakan minimal 8 karakter dengan huruf dan angka.' };
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return { code, message: 'Email atau kata sandi tidak sesuai.' };
    case 'auth/too-many-requests':
      return { code, message: 'Terlalu banyak percobaan. Silakan tunggu beberapa saat sebelum mencoba lagi.' };
    case 'auth/network-request-failed':
      return { code, message: 'Koneksi jaringan gagal. Periksa internet Anda dan coba lagi.' };
    case 'auth/user-disabled':
      return { code, message: 'Akun ini sedang dinonaktifkan.' };
    case 'auth/operation-not-allowed':
      return {
        code,
        message:
          'Provider Email/Password belum diaktifkan di Firebase Console (Authentication → Sign-in method → Email/Password).',
      };
    case 'auth/requires-recent-login':
      return { code, message: 'Demi keamanan, silakan masuk ulang sebelum melakukan tindakan ini.' };
    default:
      return {
        code,
        message: errObj?.message || 'Terjadi kendala saat memproses autentikasi. Silakan coba lagi.',
      };
  }
}

export const LEAD_TIME_OPTIONS: { value: number; label: string }[] = [
  { value: 0, label: 'Tepat pada waktunya' },
  { value: 5, label: '5 menit sebelumnya' },
  { value: 10, label: '10 menit sebelumnya' },
  { value: 15, label: '15 menit sebelumnya' },
  { value: 30, label: '30 menit sebelumnya' },
  { value: 60, label: '1 jam sebelumnya' },
  { value: 120, label: '2 jam sebelumnya' },
  { value: 1440, label: '1 hari sebelumnya' },
];

export const DEFAULT_NOTIFICATION_SETTINGS = {
  enabled: false,
  leadTimeMinutes: 15,
  defaultReminderHour: '08:00',
  habitReminderHour: '08:00',
  types: {
    tasks: true,
    calendarSchedule: true,
    reminders: true,
    habits: true,
    workouts: true,
    goals: true,
  },
};

export function isValidHHMM(value: string | undefined | null): value is string {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function normalizeNotificationSettings(
  input?: {
    enabled?: boolean;
    leadTimeMinutes?: number;
    defaultReminderHour?: string;
    habitReminderHour?: string;
    types?: Partial<{
      tasks: boolean;
      calendarSchedule: boolean;
      reminders: boolean;
      habits: boolean;
      workouts: boolean;
      goals: boolean;
    }>;
  },
  legacyBrowserNotifications?: boolean
) {
  const leadRaw = Number(input?.leadTimeMinutes);
  const leadTimeMinutes = Number.isFinite(leadRaw)
    ? Math.max(0, Math.min(1440, Math.round(leadRaw)))
    : DEFAULT_NOTIFICATION_SETTINGS.leadTimeMinutes;

  return {
    enabled:
      typeof input?.enabled === 'boolean'
        ? input.enabled
        : Boolean(legacyBrowserNotifications),
    leadTimeMinutes,
    defaultReminderHour: isValidHHMM(input?.defaultReminderHour)
      ? input.defaultReminderHour
      : DEFAULT_NOTIFICATION_SETTINGS.defaultReminderHour,
    habitReminderHour: isValidHHMM(input?.habitReminderHour)
      ? input.habitReminderHour
      : DEFAULT_NOTIFICATION_SETTINGS.habitReminderHour,
    types: {
      tasks:
        typeof input?.types?.tasks === 'boolean'
          ? input.types.tasks
          : DEFAULT_NOTIFICATION_SETTINGS.types.tasks,
      calendarSchedule:
        typeof input?.types?.calendarSchedule === 'boolean'
          ? input.types.calendarSchedule
          : DEFAULT_NOTIFICATION_SETTINGS.types.calendarSchedule,
      reminders:
        typeof input?.types?.reminders === 'boolean'
          ? input.types.reminders
          : DEFAULT_NOTIFICATION_SETTINGS.types.reminders,
      habits:
        typeof input?.types?.habits === 'boolean'
          ? input.types.habits
          : DEFAULT_NOTIFICATION_SETTINGS.types.habits,
      workouts:
        typeof input?.types?.workouts === 'boolean'
          ? input.types.workouts
          : DEFAULT_NOTIFICATION_SETTINGS.types.workouts,
      goals:
        typeof input?.types?.goals === 'boolean'
          ? input.types.goals
          : DEFAULT_NOTIFICATION_SETTINGS.types.goals,
    },
  };
}

