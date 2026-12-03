import type { JournalMood } from '@/src/types/growth';

export const JOURNAL_MOODS: {
  key: JournalMood;
  label: string;
  description: string;
}[] = [
  { key: 'tenang', label: 'Tenang', description: 'Pikiran jernih dan seimbang' },
  { key: 'bersemangat', label: 'Bersemangat', description: 'Penuh energi dan antusias' },
  { key: 'fokus', label: 'Fokus', description: 'Terarah pada hal penting' },
  { key: 'bersyukur', label: 'Bersyukur', description: 'Menghargai momen hari ini' },
  { key: 'reflektif', label: 'Reflektif', description: 'Meninjau pelajaran bermakna' },
  { key: 'lelah', label: 'Lelah', description: 'Perlu jeda dan pemulihan' },
];

export function getJournalMoodLabel(mood: JournalMood): string {
  return JOURNAL_MOODS.find((item) => item.key === mood)?.label ?? mood;
}
