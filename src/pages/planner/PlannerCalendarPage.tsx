import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { PlannerLayout } from '@/src/components/planner/PlannerLayout';
import { Card } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';
import { TaskRow } from '@/src/components/planner/TaskRow';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import {
  formatShortIndonesianDate,
  getMonthGridDays,
  getTodayDateString,
  getWeekdayHeaders,
} from '@/src/utils/date';

export function PlannerCalendarPage() {
  const { userAccount } = useAuth();
  const { tasks } = useWorkspaceData();

  const weekStartsOn = userAccount?.preferences?.weekStartsOn ?? 'monday';
  const timeFormat = userAccount?.preferences?.timeFormat ?? '24h';

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(getTodayDateString(now));

  const cells = useMemo(
    () => getMonthGridDays(viewYear, viewMonth, weekStartsOn),
    [viewYear, viewMonth, weekStartsOn]
  );
  const weekdayHeaders = getWeekdayHeaders(weekStartsOn);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, typeof tasks>();
    for (const task of tasks) {
      if (!task.dueDate) continue;
      const list = map.get(task.dueDate) ?? [];
      list.push(task);
      map.set(task.dueDate, list);
    }
    return map;
  }, [tasks]);

  const selectedDayTasks = tasksByDate.get(selectedDate) ?? [];

  const monthLabel = new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(viewYear, viewMonth, 1));

  const goToPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goToNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const jumpToToday = () => {
    const t = new Date();
    setViewYear(t.getFullYear());
    setViewMonth(t.getMonth());
    setSelectedDate(getTodayDateString(t));
  };

  return (
    <PlannerLayout>
      {({ openCreateModal, openEditModal, requestDeleteTask, handleToggleComplete }) => (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Monthly Calendar Grid */}
          <Card className="lg:col-span-7 p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold capitalize text-[#29242A] dark:text-[#F7F3EF]">
                {monthLabel}
              </h2>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={jumpToToday}
                  className="min-h-[40px] rounded-xl border border-[#29242A]/15 dark:border-[#F7F3EF]/18 px-3 text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] hover:bg-[#29242A]/5 dark:hover:bg-[#F7F3EF]/8"
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  onClick={goToPrevMonth}
                  aria-label="Bulan sebelumnya"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#29242A]/15 dark:border-[#F7F3EF]/18 text-[#29242A] dark:text-[#F7F3EF] hover:bg-[#29242A]/5 dark:hover:bg-[#F7F3EF]/8"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={goToNextMonth}
                  aria-label="Bulan berikutnya"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#29242A]/15 dark:border-[#F7F3EF]/18 text-[#29242A] dark:text-[#F7F3EF] hover:bg-[#29242A]/5 dark:hover:bg-[#F7F3EF]/8"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {weekdayHeaders.map((day) => (
                <div
                  key={day}
                  className="py-1.5 text-[11px] font-medium text-[#29242A]/55 dark:text-[#F7F3EF]/58"
                >
                  {day}
                </div>
              ))}

              {cells.map((cell) => {
                const dayTasks = tasksByDate.get(cell.dateStr) ?? [];
                const activeCount = dayTasks.filter((t) => t.status === 'active').length;
                const isSelected = cell.dateStr === selectedDate;

                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() => setSelectedDate(cell.dateStr)}
                    aria-label={`${cell.dateStr}, ${dayTasks.length} tugas`}
                    aria-pressed={isSelected}
                    className={[
                      'flex flex-col items-center justify-between rounded-xl p-1.5 min-h-[52px] text-xs transition-colors border',
                      isSelected
                        ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B]'
                        : cell.isToday
                          ? 'bg-[#F7F3EF] dark:bg-[#783B4B]/30 text-[#783B4B] dark:text-[#F7F3EF] border-[#783B4B]/45 dark:border-[#783B4B] font-semibold'
                          : cell.inCurrentMonth
                            ? 'bg-white dark:bg-[#221D23] text-[#29242A] dark:text-[#F7F3EF] border-[#29242A]/8 dark:border-[#F7F3EF]/12 hover:border-[#29242A]/25 dark:hover:border-[#F7F3EF]/30'
                            : 'bg-[#F7F3EF]/45 dark:bg-[#231E24]/50 text-[#29242A]/35 dark:text-[#F7F3EF]/35 border-transparent hover:border-[#29242A]/15 dark:hover:border-[#F7F3EF]/20',
                    ].join(' ')}
                  >
                    <span className="tabular-nums font-medium">{cell.dayNumber}</span>
                    {dayTasks.length > 0 ? (
                      <span
                        className={[
                          'text-[10px] tabular-nums leading-none',
                          isSelected
                            ? 'text-[#F7F3EF]/90'
                            : activeCount > 0
                              ? 'text-[#783B4B] dark:text-[#F7F3EF] font-semibold'
                              : 'text-[#29242A]/45 dark:text-[#F7F3EF]/45',
                        ].join(' ')}
                      >
                        {dayTasks.length}
                      </span>
                    ) : (
                      <span className="h-2.5" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Selected Date Agenda Panel */}
          <Card className="lg:col-span-5 p-0 overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 px-5 py-4">
              <div>
                <p className="text-xs text-[#29242A]/55 dark:text-[#F7F3EF]/60">Agenda Tanggal</p>
                <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                  {formatShortIndonesianDate(selectedDate)}
                </h2>
              </div>
              <Button
                variant="outline"
                onClick={() => openCreateModal({ dueDate: selectedDate })}
              >
                <Plus className="h-3.5 w-3.5 inline mr-1" aria-hidden="true" />
                Tambah
              </Button>
            </div>

            {selectedDayTasks.length > 0 ? (
              <div className="divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12">
                {selectedDayTasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    timeFormat={timeFormat}
                    onToggleComplete={handleToggleComplete}
                    onEdit={openEditModal}
                    onDelete={requestDeleteTask}
                    compact
                  />
                ))}
              </div>
            ) : (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
                  Tidak ada tugas pada tanggal ini
                </p>
                <p className="text-xs text-[#29242A]/65 dark:text-[#F7F3EF]/70">
                  Tambahkan tugas atau jadwal baru khusus untuk{' '}
                  {formatShortIndonesianDate(selectedDate)}.
                </p>
              </div>
            )}
          </Card>
        </div>
      )}
    </PlannerLayout>
  );
}
