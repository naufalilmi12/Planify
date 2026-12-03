import type { ModuleConfig } from '@/src/types/navigation';

export const PLANIFY_MODULES: ModuleConfig[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    shortLabel: 'Home',
    path: '/dashboard',
    description: 'Ringkasan terpadu tugas harian, kebiasaan, jadwal, tujuan aktif, dan produktivitas.',
    phaseStatus: 'active-phase-1',
    subModules: [],
  },
  {
    key: 'planner',
    label: 'Planner',
    shortLabel: 'Planner',
    path: '/planner',
    description: 'Kelola tugas prioritas, kalender, jadwal harian, dan pengingat terstruktur.',
    phaseStatus: 'active-phase-1',
    subModules: [
      {
        id: 'tasks',
        label: 'Tasks',
        collectionName: 'tasks',
        summary: 'Daftar tugas harian dan prioritas dengan progres langsung ke Firestore.',
      },
      {
        id: 'calendar',
        label: 'Calendar',
        collectionName: 'tasks',
        summary: 'Tampilan agenda kalender bulanan dengan tanggal jatuh tempo.',
      },
      {
        id: 'schedule',
        label: 'Schedule',
        collectionName: 'tasks',
        summary: 'Blok waktu harian kronologis untuk fokus terstruktur.',
      },
      {
        id: 'reminders',
        label: 'Reminders',
        collectionName: 'tasks',
        summary: 'Pengingat berbasis waktu agar tidak ada komitmen yang terlewat.',
      },
    ],
  },
  {
    key: 'personal-development',
    label: 'Personal Development',
    shortLabel: 'Habits',
    path: '/growth',
    description: 'Bangun konsistensi kebiasaan, capai tujuan, milestone, dan refleksi jurnal.',
    phaseStatus: 'active-phase-1',
    subModules: [
      {
        id: 'habit-tracker',
        label: 'Habit Tracker',
        collectionName: 'habits & habit_logs',
        summary: 'Pelacakan kebiasaan harian dan konsistensi beruntun.',
      },
      {
        id: 'goals',
        label: 'Goals',
        collectionName: 'goals',
        summary: 'Sasaran jangka menengah dan panjang yang terukur.',
      },
      {
        id: 'milestones',
        label: 'Milestones',
        collectionName: 'milestones',
        summary: 'Tahapan pencapaian konkret menuju setiap target utama.',
      },
      {
        id: 'journal',
        label: 'Journal',
        collectionName: 'journals',
        summary: 'Ruang refleksi pribadi yang privat dan terenkripsi akun.',
      },
    ],
  },
  {
    key: 'health-fitness',
    label: 'Health & Fitness',
    shortLabel: 'Health',
    path: '/health',
    description: 'Rencanakan latihan fisik, pantau aktivitas harian, dan catat kualitas tidur.',
    phaseStatus: 'active-phase-1',
    subModules: [
      {
        id: 'workout-planner',
        label: 'Workout Planner',
        collectionName: 'workouts',
        summary: 'Jadwal latihan fisik terprogram sesuai ritme mingguan.',
      },
      {
        id: 'activity-tracker',
        label: 'Activity Tracker',
        collectionName: 'activities',
        summary: 'Catatan aktivitas fisik dan durasi gerak harian.',
      },
      {
        id: 'sleep-tracker',
        label: 'Sleep Tracker',
        collectionName: 'sleep_logs',
        summary: 'Pencatatan jam tidur dan pemulihan energi.',
      },
    ],
  },
  {
    key: 'organization',
    label: 'Organization',
    shortLabel: 'Organize',
    path: '/organization',
    description: 'Tata catatan, koleksi pribadi, dan daftar periksa yang rapi dalam satu tempat.',
    phaseStatus: 'active-phase-1',
    subModules: [
      {
        id: 'notes',
        label: 'Notes',
        collectionName: 'notes',
        summary: 'Catatan terstruktur untuk ide, ringkasan, dan referensi.',
      },
      {
        id: 'collections',
        label: 'Personal Collections',
        collectionName: 'collections',
        summary: 'Kurasi bacaan, proyek, dan daftar referensi pribadi.',
      },
      {
        id: 'checklist',
        label: 'Checklist',
        collectionName: 'checklists',
        summary: 'Daftar periksa berulang untuk rutinitas perjalanan dan kerja.',
      },
    ],
  },
  {
    key: 'insights-review',
    label: 'Insights & Review',
    shortLabel: 'Insights',
    path: '/insights',
    description: 'Tinjau statistik produktivitas serta refleksi mingguan dan bulanan.',
    phaseStatus: 'active-phase-1',
    subModules: [
      {
        id: 'productivity-stats',
        label: 'Insights Dashboard',
        collectionName: 'tasks, habits, goals, health',
        summary: 'Ringkasan capaian tugas, kebiasaan, tujuan, dan kebugaran.',
      },
      {
        id: 'weekly-review',
        label: 'Weekly Review',
        collectionName: 'weekly_reviews',
        summary: 'Evaluasi mingguan terstruktur untuk perbaikan berkelanjutan.',
      },
      {
        id: 'monthly-review',
        label: 'Monthly Review',
        collectionName: 'monthly_reviews',
        summary: 'Retrospektif bulanan dan penyesuaian fokus prioritas.',
      },
    ],
  },
  {
    key: 'settings-profile',
    label: 'Settings & Profile',
    shortLabel: 'Profile',
    path: '/settings',
    description: 'Kelola profil pribadi, preferensi ruang kerja, instalasi PWA, dan sesi akun.',
    phaseStatus: 'active-phase-1',
    subModules: [],
  },
];

export const PLANNER_SUB_ROUTES = [
  { key: 'tasks', label: 'Tasks', path: '/planner/tasks' },
  { key: 'calendar', label: 'Calendar', path: '/planner/calendar' },
  { key: 'schedule', label: 'Schedule', path: '/planner/schedule' },
  { key: 'reminders', label: 'Reminders', path: '/planner/reminders' },
] as const;

export const GROWTH_SUB_ROUTES = [
  { key: 'habits', label: 'Habits', path: '/growth/habits' },
  { key: 'goals', label: 'Goals', path: '/growth/goals' },
  { key: 'journal', label: 'Journal', path: '/growth/journal' },
] as const;

export const HEALTH_SUB_ROUTES = [
  { key: 'workouts', label: 'Workout Planner', path: '/health/workouts' },
  { key: 'activities', label: 'Activity Tracker', path: '/health/activities' },
  { key: 'sleep', label: 'Sleep Tracker', path: '/health/sleep' },
] as const;

export const ORGANIZATION_SUB_ROUTES = [
  { key: 'notes', label: 'Notes', path: '/organization/notes' },
  { key: 'collections', label: 'Collections', path: '/organization/collections' },
  { key: 'checklists', label: 'Checklist', path: '/organization/checklists' },
] as const;

export const INSIGHTS_SUB_ROUTES = [
  { key: 'dashboard', label: 'Insights', path: '/insights' },
  { key: 'weekly', label: 'Weekly Review', path: '/insights/weekly' },
  { key: 'monthly', label: 'Monthly Review', path: '/insights/monthly' },
] as const;

export const MOBILE_PRIMARY_NAV_KEYS = [
  'dashboard',
  'planner',
  'personal-development',
  'insights-review',
  'settings-profile',
] as const;
