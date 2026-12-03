import { BellOff, BellRing, Plus } from 'lucide-react';
import { PlannerLayout } from '@/src/components/planner/PlannerLayout';
import { Card } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';
import { AnimatedCheckbox } from '@/src/components/planner/AnimatedCheckbox';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import { toggleTaskReminder } from '@/src/services/taskService';
import type { PlannerTask } from '@/src/types/planner';
import {
  formatShortIndonesianDate,
  formatTimePreference,
  getTodayDateString,
} from '@/src/utils/date';

export function PlannerRemindersPage() {
  const { user, userAccount } = useAuth();
  const { tasks } = useWorkspaceData();
  const { showToast } = useToast();

  const timeFormat = userAccount?.preferences?.timeFormat ?? '24h';
  const todayStr = getTodayDateString();

  const reminderTasks = tasks.filter((t) => t.reminderEnabled);
  const activeReminders = reminderTasks.filter((t) => t.status === 'active');
  const completedReminders = reminderTasks.filter((t) => t.status === 'completed');

  const handleMuteReminder = async (task: PlannerTask) => {
    if (!user) return;
    try {
      await toggleTaskReminder(user.uid, task, false);
      showToast({
        type: 'info',
        title: 'Pengingat dimatikan',
        description: task.title,
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal mengubah pengingat',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    }
  };

  return (
    <PlannerLayout>
      {({ openCreateModal, openEditModal, handleToggleComplete }) => (
        <div className="space-y-6">
          <Card className="p-0 overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 px-6 py-4">
              <div className="flex items-center gap-2">
                <BellRing className="h-4 w-4 text-[#783B4B] dark:text-[#F7F3EF]/85" aria-hidden="true" />
                <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                  Pengingat Aktif
                </h2>
              </div>
              <Button
                variant="outline"
                onClick={() => openCreateModal({ dueDate: todayStr, reminder: true })}
              >
                <Plus className="h-3.5 w-3.5 inline mr-1" aria-hidden="true" />
                Pengingat Baru
              </Button>
            </div>

            {activeReminders.length > 0 ? (
              <div className="divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12">
                {activeReminders.map((task) => {
                  const isOverdue = Boolean(task.dueDate) && task.dueDate < todayStr;
                  return (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-3 px-6 py-3.5 hover:bg-[#F7F3EF]/60 dark:hover:bg-[#F7F3EF]/5 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AnimatedCheckbox
                          checked={false}
                          onChange={() => handleToggleComplete(task)}
                          label={`Selesaikan ${task.title}`}
                        />
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF] truncate">
                            {task.title}
                          </p>
                          <p className="text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/68 tabular-nums">
                            {isOverdue && (
                              <span className="font-semibold text-[#783B4B] dark:text-[#F7F3EF] mr-1.5">
                                Terlewat ·
                              </span>
                            )}
                            {task.dueDate === todayStr
                              ? 'Hari ini'
                              : formatShortIndonesianDate(task.dueDate)}
                            {task.reminderTime
                              ? ` · Pukul ${formatTimePreference(task.reminderTime, timeFormat)}`
                              : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(task)}
                          className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-[#29242A]/72 dark:text-[#F7F3EF]/75 hover:bg-[#29242A]/6 dark:hover:bg-[#F7F3EF]/10"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMuteReminder(task)}
                          aria-label={`Nonaktifkan pengingat ${task.title}`}
                          className="flex h-10 w-10 items-center justify-center rounded-xl text-[#29242A]/55 dark:text-[#F7F3EF]/65 hover:bg-[#783B4B]/10 dark:hover:bg-[#783B4B]/40 hover:text-[#783B4B] dark:hover:text-[#F7F3EF]"
                        >
                          <BellOff className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
                  Tidak ada pengingat aktif saat ini
                </p>
                <p className="text-xs text-[#29242A]/65 dark:text-[#F7F3EF]/70 max-w-sm mx-auto leading-relaxed">
                  Buat pengingat baru atau aktifkan opsi pengingat saat menyunting tugas di Planner.
                </p>
                <Button
                  variant="primary"
                  onClick={() => openCreateModal({ dueDate: todayStr, reminder: true })}
                >
                  <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
                  Buat Pengingat
                </Button>
              </div>
            )}
          </Card>

          {completedReminders.length > 0 && (
            <Card className="p-0 overflow-hidden">
              <div className="border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 px-6 py-3.5">
                <h3 className="text-sm font-semibold text-[#29242A]/75 dark:text-[#F7F3EF]/80">
                  Riwayat Pengingat Selesai ({completedReminders.length})
                </h3>
              </div>
              <div className="divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12">
                {completedReminders.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-3 px-6 py-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AnimatedCheckbox
                        checked={true}
                        onChange={() => handleToggleComplete(task)}
                        label={`Buka kembali ${task.title}`}
                      />
                      <span className="text-sm line-through text-[#29242A]/45 dark:text-[#F7F3EF]/45 truncate">
                        {task.title}
                      </span>
                    </div>
                    <span className="text-xs text-[#29242A]/50 dark:text-[#F7F3EF]/55 tabular-nums shrink-0">
                      {formatShortIndonesianDate(task.dueDate)}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </PlannerLayout>
  );
}
