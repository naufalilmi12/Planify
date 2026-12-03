import { useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { BellRing, CalendarDays, Clock, ListChecks, Plus } from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import { Button } from '@/src/components/ui/Button';
import { Modal } from '@/src/components/ui/Modal';
import { TaskFormModal } from '@/src/components/planner/TaskFormModal';
import { PLANNER_SUB_ROUTES } from '@/src/config/navigation';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import {
  createTask,
  deleteTask,
  toggleTaskCompletion,
  updateTask,
} from '@/src/services/taskService';
import type { PlannerTask, TaskFormValues } from '@/src/types/planner';
import { getTodayDateString } from '@/src/utils/date';

interface PlannerContextCallbacks {
  openCreateModal: (options?: { dueDate?: string; reminder?: boolean }) => void;
  openEditModal: (task: PlannerTask) => void;
  requestDeleteTask: (task: PlannerTask) => void;
  handleToggleComplete: (task: PlannerTask) => Promise<void>;
}

interface PlannerLayoutProps {
  children: (actions: PlannerContextCallbacks) => ReactNode;
}

const SUB_ICONS = {
  tasks: ListChecks,
  calendar: CalendarDays,
  schedule: Clock,
  reminders: BellRing,
} as const;

export function PlannerLayout({ children }: PlannerLayoutProps) {
  const { user } = useAuth();
  const { todayStats } = useWorkspaceData();
  const { showToast } = useToast();
  const location = useLocation();

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<PlannerTask | null>(null);
  const [defaultDueDate, setDefaultDueDate] = useState<string>(getTodayDateString());
  const [defaultReminder, setDefaultReminder] = useState(false);

  const [taskToDelete, setTaskToDelete] = useState<PlannerTask | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openCreateModal = (options?: { dueDate?: string; reminder?: boolean }) => {
    setEditingTask(null);
    setDefaultDueDate(options?.dueDate ?? getTodayDateString());
    setDefaultReminder(Boolean(options?.reminder));
    setFormOpen(true);
  };

  const openEditModal = (task: PlannerTask) => {
    setEditingTask(task);
    setFormOpen(true);
  };

  const handleSubmitForm = async (values: TaskFormValues) => {
    if (!user) return;
    try {
      if (editingTask) {
        await updateTask(user.uid, editingTask.id, values);
        showToast({
          type: 'success',
          title: 'Tugas diperbarui',
          description: `"${values.title.trim()}" berhasil disimpan.`,
        });
      } else {
        await createTask(user.uid, values);
        showToast({
          type: 'success',
          title: 'Tugas dibuat',
          description: `"${values.title.trim()}" ditambahkan ke Planner.`,
        });
      }
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menyimpan tugas',
        description: error instanceof Error ? error.message : 'Periksa koneksi Anda.',
      });
      throw error;
    }
  };

  const handleToggleComplete = async (task: PlannerTask) => {
    if (!user) return;
    try {
      await toggleTaskCompletion(user.uid, task);
      showToast({
        type: task.status === 'completed' ? 'info' : 'success',
        title: task.status === 'completed' ? 'Tugas dibuka kembali' : 'Tugas selesai',
        description: task.title,
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal memperbarui status',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !taskToDelete) return;
    setDeleting(true);
    try {
      await deleteTask(user.uid, taskToDelete.id);
      showToast({
        type: 'info',
        title: 'Tugas dihapus',
        description: `"${taskToDelete.title}" telah dihapus dari Firestore.`,
      });
      setTaskToDelete(null);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menghapus tugas',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Planner Top Header & Segmented Sub-navigation */}
        <div className="flex flex-col gap-5 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h1 className="text-2xl font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF]">
                Planner
              </h1>
              <p className="text-sm text-[#29242A]/68 dark:text-[#F7F3EF]/72 tabular-nums">
                {todayStats.activeTotal} tugas aktif · {todayStats.completedToday} selesai hari ini
                · {todayStats.reminderCount} pengingat
              </p>
            </div>

            <Button
              variant="primary"
              onClick={() =>
                openCreateModal({
                  reminder: location.pathname.includes('/reminders'),
                })
              }
            >
              <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
              Tugas Baru
            </Button>
          </div>

          <nav
            aria-label="Navigasi modul Planner"
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
          >
            {PLANNER_SUB_ROUTES.map((sub) => {
              const Icon = SUB_ICONS[sub.key];
              const isTasksAlias = sub.key === 'tasks' && location.pathname === '/planner';
              return (
                <NavLink
                  key={sub.key}
                  to={sub.path}
                  className={({ isActive }) =>
                    [
                      'inline-flex items-center gap-2 rounded-xl px-4 py-2.5 min-h-[44px] text-xs font-medium whitespace-nowrap shrink-0 transition-colors',
                      isActive || isTasksAlias
                        ? 'bg-[#29242A] text-[#F7F3EF] dark:bg-[#783B4B] dark:text-[#F7F3EF]'
                        : 'bg-white dark:bg-[#322C33] border border-[#29242A]/12 dark:border-[#F7F3EF]/14 text-[#29242A]/78 dark:text-[#F7F3EF]/80 hover:border-[#29242A]/28 dark:hover:border-[#F7F3EF]/35 hover:text-[#29242A] dark:hover:text-[#F7F3EF]',
                    ].join(' ')
                  }
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{sub.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {children({
          openCreateModal,
          openEditModal,
          requestDeleteTask: (task) => setTaskToDelete(task),
          handleToggleComplete,
        })}
      </div>

      <TaskFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmitForm}
        initialTask={editingTask}
        defaultDueDate={defaultDueDate}
        defaultReminder={defaultReminder}
      />

      <Modal
        open={Boolean(taskToDelete)}
        onClose={() => !deleting && setTaskToDelete(null)}
        title="Hapus Tugas?"
        description={
          taskToDelete
            ? `Tugas "${taskToDelete.title}" akan dihapus secara permanen dari akun Anda.`
            : undefined
        }
      >
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <Button
            variant="outline"
            onClick={() => setTaskToDelete(null)}
            disabled={deleting}
          >
            Batal
          </Button>
          <Button variant="primary" loading={deleting} onClick={handleConfirmDelete}>
            Hapus Tugas
          </Button>
        </div>
      </Modal>
    </AppShell>
  );
}
