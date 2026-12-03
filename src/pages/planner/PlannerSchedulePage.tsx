import { useMemo, useState } from 'react';
import { Clock, Plus } from 'lucide-react';
import { PlannerLayout } from '@/src/components/planner/PlannerLayout';
import { Card } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';
import { AnimatedCheckbox } from '@/src/components/planner/AnimatedCheckbox';
import { TaskRow } from '@/src/components/planner/TaskRow';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import {
  formatShortIndonesianDate,
  formatTimePreference,
  getTodayDateString,
} from '@/src/utils/date';

export function PlannerSchedulePage() {
  const { userAccount } = useAuth();
  const { tasks } = useWorkspaceData();
  const timeFormat = userAccount?.preferences?.timeFormat ?? '24h';

  const todayStr = getTodayDateString();
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = getTodayDateString(tomorrow);

  const [selectedDate, setSelectedDate] = useState(todayStr);

  const dayTasks = useMemo(
    () => tasks.filter((t) => t.dueDate === selectedDate),
    [tasks, selectedDate]
  );

  const timedBlocks = useMemo(
    () =>
      dayTasks
        .filter((t) => Boolean(t.scheduledTime))
        .sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime)),
    [dayTasks]
  );

  const unscheduledForDay = useMemo(
    () => dayTasks.filter((t) => !t.scheduledTime),
    [dayTasks]
  );

  return (
    <PlannerLayout>
      {({ openCreateModal, openEditModal, requestDeleteTask, handleToggleComplete }) => (
        <div className="space-y-6">
          {/* Date Selector Bar */}
          <Card className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedDate(todayStr)}
                className={[
                  'min-h-[40px] rounded-xl px-4 text-xs font-medium transition-colors',
                  selectedDate === todayStr
                    ? 'bg-[#783B4B] text-[#F7F3EF]'
                    : 'bg-[#F7F3EF] dark:bg-[#231E24] text-[#29242A] dark:text-[#F7F3EF] hover:bg-[#29242A]/8 dark:hover:bg-[#F7F3EF]/10',
                ].join(' ')}
              >
                Hari Ini
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(tomorrowStr)}
                className={[
                  'min-h-[40px] rounded-xl px-4 text-xs font-medium transition-colors',
                  selectedDate === tomorrowStr
                    ? 'bg-[#783B4B] text-[#F7F3EF]'
                    : 'bg-[#F7F3EF] dark:bg-[#231E24] text-[#29242A] dark:text-[#F7F3EF] hover:bg-[#29242A]/8 dark:hover:bg-[#F7F3EF]/10',
                ].join(' ')}
              >
                Besok
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <label htmlFor="schedule-date-picker" className="text-xs text-[#29242A]/68 dark:text-[#F7F3EF]/72">
                Pilih Tanggal:
              </label>
              <input
                id="schedule-date-picker"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value || todayStr)}
                className="min-h-[40px] rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3 text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] tabular-nums focus:border-[#783B4B] focus:outline-none"
              />
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Chronological Time Blocks */}
            <Card className="lg:col-span-7 p-0 overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 px-6 py-4">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF]/85" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                    Lini Waktu · {formatShortIndonesianDate(selectedDate)}
                  </h2>
                </div>
                <Button
                  variant="outline"
                  onClick={() => openCreateModal({ dueDate: selectedDate })}
                >
                  <Plus className="h-3.5 w-3.5 inline mr-1" aria-hidden="true" />
                  Blok Waktu
                </Button>
              </div>

              {timedBlocks.length > 0 ? (
                <div className="divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12">
                  {timedBlocks.map((block) => {
                    const isDone = block.status === 'completed';
                    return (
                      <div
                        key={block.id}
                        className="flex items-start gap-4 px-6 py-4 hover:bg-[#F7F3EF]/60 dark:hover:bg-[#F7F3EF]/5 transition-colors"
                      >
                        <div className="w-20 shrink-0 pt-2.5">
                          <p className="text-sm font-semibold text-[#783B4B] dark:text-[#F7F3EF] tabular-nums">
                            {formatTimePreference(block.scheduledTime, timeFormat)}
                          </p>
                          {block.durationMinutes > 0 && (
                            <p className="text-[11px] text-[#29242A]/55 dark:text-[#F7F3EF]/60 tabular-nums">
                              {block.durationMinutes} mnt
                            </p>
                          )}
                        </div>

                        <div className="flex-1 min-w-0 flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 min-w-0">
                            <AnimatedCheckbox
                              checked={isDone}
                              onChange={() => handleToggleComplete(block)}
                              label={`Ubah status ${block.title}`}
                            />
                            <div className="pt-2 min-w-0">
                              <p
                                className={[
                                  'text-sm font-medium',
                                  isDone
                                    ? 'line-through text-[#29242A]/45 dark:text-[#F7F3EF]/45'
                                    : 'text-[#29242A] dark:text-[#F7F3EF]',
                                ].join(' ')}
                              >
                                {block.title}
                              </p>
                              {block.notes && (
                                <p className="mt-0.5 text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/68 line-clamp-2">
                                  {block.notes}
                                </p>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => openEditModal(block)}
                            className="min-h-[40px] px-2.5 text-xs font-medium text-[#29242A]/68 dark:text-[#F7F3EF]/72 hover:text-[#783B4B] dark:hover:text-[#F7F3EF] shrink-0"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-8 text-center space-y-3">
                  <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
                    Belum ada blok jadwal teratur
                  </p>
                  <p className="text-xs text-[#29242A]/65 dark:text-[#F7F3EF]/70 max-w-sm mx-auto leading-relaxed">
                    Tambahkan jam mulai pada tugas untuk menyusun agenda harian secara kronologis.
                  </p>
                </div>
              )}
            </Card>

            {/* Unscheduled Tasks for Selected Day */}
            <Card className="lg:col-span-5 p-0 overflow-hidden">
              <div className="border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 px-5 py-4">
                <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                  Belum Dijadwalkan Jamnya
                </h2>
                <p className="text-xs text-[#29242A]/60 dark:text-[#F7F3EF]/65 mt-0.5">
                  Tugas pada tanggal ini yang belum memiliki jam mulai.
                </p>
              </div>

              {unscheduledForDay.length > 0 ? (
                <div className="divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12">
                  {unscheduledForDay.map((task) => (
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
                <div className="p-6 text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/68">
                  Tidak ada tugas tanpa jam pada tanggal ini.
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </PlannerLayout>
  );
}
