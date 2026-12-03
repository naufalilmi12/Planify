import type { Timestamp } from 'firebase/firestore';
import type { ChecklistItem } from '@/src/types/organization';

export const NOTE_CATEGORIES = [
  'Umum',
  'Ide',
  'Pekerjaan',
  'Belajar',
  'Referensi',
  'Pribadi',
] as const;

export function getChecklistProgress(items: ChecklistItem[]): {
  total: number;
  completed: number;
  percent: number;
} {
  const total = items.length;
  if (total === 0) {
    return { total: 0, completed: 0, percent: 0 };
  }
  const completed = items.filter((item) => item.completed).length;
  const percent = Math.round((completed / total) * 100);
  return { total, completed, percent };
}

export function formatRelativeOrShortTimestamp(ts: Timestamp | null): string {
  if (!ts?.toDate) return 'Baru saja';
  const date = ts.toDate();
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function getNoteSnippet(content: string, maxLength = 150): string {
  const plain = content
    .replace(/^#{1,3}\s+/gm, '')
    .replace(/^-\s+/gm, '')
    .replace(/\*\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!plain) return 'Belum ada isi catatan.';
  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength).trimEnd()}...`;
}
