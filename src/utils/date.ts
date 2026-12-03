import type { DateFormatOption, TimeFormatOption, WeekStartOption } from '@/src/types/user';

export function getTodayDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTimeBasedGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour >= 4 && hour < 11) return 'Selamat pagi';
  if (hour >= 11 && hour < 15) return 'Selamat siang';
  if (hour >= 15 && hour < 19) return 'Selamat sore';
  return 'Selamat malam';
}

export function formatFullIndonesianDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatDateByPreference(
  dateOrStr: Date | string,
  dateFormat: DateFormatOption = 'id-long'
): string {
  let date: Date;
  if (typeof dateOrStr === 'string') {
    const [y, m, d] = dateOrStr.split('-').map(Number);
    if (!y || !m || !d) return dateOrStr;
    date = new Date(y, m - 1, d);
  } else {
    date = dateOrStr;
  }

  if (dateFormat === 'yyyy-mm-dd') {
    return getTodayDateString(date);
  }
  if (dateFormat === 'dd-mm-yyyy') {
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yyyy = date.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }
  return formatFullIndonesianDate(date);
}

export function formatShortIndonesianDate(dateStr: string): string {
  if (!dateStr) return 'Tanpa tanggal';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function formatTimePreference(hhmm: string, format: TimeFormatOption = '24h'): string {
  if (!hhmm) return '';
  if (format === '24h') return hhmm;
  const [hStr, mStr] = hhmm.split(':');
  const hour = Number(hStr);
  const minute = Number(mStr);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return hhmm;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${String(minute).padStart(2, '0')} ${suffix}`;
}

export function getWeekRangeDates(
  offsetWeeks: number = 0,
  weekStartsOn: WeekStartOption = 'monday'
): {
  weekStart: string;
  weekEnd: string;
  label: string;
  days: string[];
} {
  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetWeeks * 7);
  const weekday = base.getDay(); // 0=Sun..6=Sat
  const diffToStart =
    weekStartsOn === 'monday' ? (weekday === 0 ? -6 : 1 - weekday) : -weekday;

  const start = new Date(base.getFullYear(), base.getMonth(), base.getDate() + diffToStart);
  const days: string[] = [];
  for (let i = 0; i < 7; i++) {
    days.push(getTodayDateString(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)));
  }
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);

  const fmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' });
  const yearFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  const label = `${fmt.format(start)} – ${yearFmt.format(end)}`;

  return {
    weekStart: days[0],
    weekEnd: days[6],
    label,
    days,
  };
}

export function getMonthKeyAndLabel(offsetMonths: number = 0): {
  monthKey: string;
  label: string;
  year: number;
  monthIndex: number;
} {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() + offsetMonths, 1);
  const year = target.getFullYear();
  const monthIndex = target.getMonth();
  const monthKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  const label = new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(target);
  return { monthKey, label, year, monthIndex };
}

export function getPreviousMonthKey(monthKey: string): {
  monthKey: string;
  label: string;
  year: number;
  monthIndex: number;
} {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr) || new Date().getFullYear();
  const m = Number(mStr) || 1;
  const target = new Date(y, m - 2, 1);
  const year = target.getFullYear();
  const monthIndex = target.getMonth();
  return {
    monthKey: `${year}-${String(monthIndex + 1).padStart(2, '0')}`,
    label: new Intl.DateTimeFormat('id-ID', {
      month: 'long',
      year: 'numeric',
    }).format(target),
    year,
    monthIndex,
  };
}

export interface CalendarCell {
  dateStr: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
}

export function getMonthGridDays(
  year: number,
  monthIndex: number,
  weekStartsOn: WeekStartOption = 'monday'
): CalendarCell[] {
  const todayStr = getTodayDateString();
  const firstOfMonth = new Date(year, monthIndex, 1);
  const firstWeekday = firstOfMonth.getDay(); // 0=Sun..6=Sat
  const offset =
    weekStartsOn === 'monday' ? (firstWeekday === 0 ? 6 : firstWeekday - 1) : firstWeekday;

  const startDate = new Date(year, monthIndex, 1 - offset);
  const cells: CalendarCell[] = [];

  for (let i = 0; i < 42; i++) {
    const current = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate() + i
    );
    const dateStr = getTodayDateString(current);
    cells.push({
      dateStr,
      dayNumber: current.getDate(),
      inCurrentMonth: current.getMonth() === monthIndex,
      isToday: dateStr === todayStr,
    });
  }

  return cells;
}

export function getWeekdayHeaders(weekStartsOn: WeekStartOption = 'monday'): string[] {
  return weekStartsOn === 'monday'
    ? ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
    : ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
}
