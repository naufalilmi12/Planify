import { useMemo, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { Plus, Search } from 'lucide-react';
import { PlannerLayout } from '@/src/components/planner/PlannerLayout';
import { Card } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';
import { SkeletonBlock } from '@/src/components/feedback/Skeleton';
import { TaskRow } from '@/src/components/planner/TaskRow';
import { AnimatedProgressBar } from '@/src/components/planner/AnimatedProgressBar';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import type { TaskPriority } from '@/src/types/planner';
import { getTodayDateString } from '@/src/utils/date';

type StatusFilter = 'all' | 'active' | 'today' | 'completed';
type PriorityFilter = 'all' | TaskPriority;

export function PlannerTasksPage() {
  const { userAccount } = useAuth();
  const { tasks, loading, dataError } = useWorkspaceData();
  const timeFormat = userAccount?.preferences?.timeFormat ?? '24h';

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');

  const todayStr = getTodayDateString();

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      if (statusFilter === 'active' && task.status !== 'active') return false;
      if (statusFilter === 'completed' && task.status !== 'completed') return false;
      if (statusFilter === 'today' && task.dueDate !== todayStr) return false;
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
      if (q) {
        const matchTitle = task.title.toLowerCase().includes(q);
        const matchNotes = task.notes.toLowerCase().includes(q);
        if (!matchTitle && !matchNotes) return false;
      }
      return true;
    });
  }, [tasks, searchQuery, statusFilter, priorityFilter, todayStr]);

  const completedInView = filteredTasks.filter((t) => t.status === 'completed').length;
  const viewPercent =
    filteredTasks.length > 0 ? Math.round((completedInView / filteredTasks.length) * 100) : 0;

  return (
    <PlannerLayout>
      {({ openCreateModal, openEditModal, requestDeleteTask, handleToggleComplete }) => (
        <div className="space-y-5">
          {/* Search & Filters */}
          <Card className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#29242A]/45 dark:text-[#F7F3EF]/45"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul atau catatan tugas..."
                  aria-label="Cari tugas"
                  className="w-full min-h-[44px] rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-[#F7F3EF]/60 dark:bg-[#221D23] pl-10 pr-4 text-sm text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/45 dark:placeholder:text-[#F7F3EF]/45 focus:border-[#783B4B] focus:bg-white dark:focus:bg-[#221D23] focus:outline-none"
                />
              </div>

              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as PriorityFilter)}
                aria-label="Filter prioritas"
                className="min-h-[44px] rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3.5 text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] focus:border-[#783B4B] focus:outline-none"
              >
                <option value="all">Semua Prioritas</option>
                <option value="high">Prioritas Tinggi</option>
                <option value="medium">Prioritas Sedang</option>
                <option value="low">Prioritas Rendah</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter status tugas">
                {(
                  [
                    { key: 'all', label: 'Semua' },
                    { key: 'active', label: 'Aktif' },
                    { key: 'today', label: 'Hari Ini' },
                    { key: 'completed', label: 'Selesai' },
                  ] as const
                ).map((item) => {
                  const active = statusFilter === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setStatusFilter(item.key)}
                      aria-pressed={active}
                      className={[
                        'min-h-[40px] rounded-xl px-3.5 text-xs font-medium transition-colors whitespace-nowrap',
                        active
                          ? 'bg-[#783B4B] text-[#F7F3EF]'
                          : 'bg-[#F7F3EF] dark:bg-[#231E24] text-[#29242A]/75 dark:text-[#F7F3EF]/75 hover:text-[#29242A] dark:hover:text-[#F7F3EF]',
                      ].join(' ')}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <span className="text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/68 tabular-nums">
                {completedInView}/{filteredTasks.length} selesai ({viewPercent}%)
              </span>
            </div>

            <AnimatedProgressBar value={viewPercent} label="Progres tugas pada tampilan saat ini" />
          </Card>

          {dataError && (
            <div
              role="alert"
              className="rounded-xl border border-[#783B4B]/30 dark:border-[#783B4B]/60 bg-[#783B4B]/8 dark:bg-[#783B4B]/30 p-4 text-xs text-[#29242A] dark:text-[#F7F3EF]"
            >
              <p className="font-semibold text-[#783B4B] dark:text-[#F7F3EF]">
                Gagal memuat daftar tugas
              </p>
              <p className="mt-1 text-[#29242A]/75 dark:text-[#F7F3EF]/80">{dataError}</p>
            </div>
          )}

          {/* Task List */}
          <Card className="p-0 overflow-hidden">
            {loading ? (
              <div className="p-5 space-y-3">
                <SkeletonBlock className="h-14 w-full" />
                <SkeletonBlock className="h-14 w-full" />
                <SkeletonBlock className="h-14 w-full" />
              </div>
            ) : filteredTasks.length > 0 ? (
              <div className="divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12">
                <AnimatePresence initial={false}>
                  {filteredTasks.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      timeFormat={timeFormat}
                      compact={Boolean(userAccount?.preferences?.compactDensity)}
                      onToggleComplete={handleToggleComplete}
                      onEdit={openEditModal}
                      onDelete={requestDeleteTask}
                    />
                  ))}
                </AnimatePresence>
              </div>
            ) : (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
                  {tasks.length === 0
                    ? 'Belum ada tugas tersimpan'
                    : 'Tidak ada tugas yang sesuai filter'}
                </p>
                <p className="text-xs text-[#29242A]/65 dark:text-[#F7F3EF]/70 max-w-sm mx-auto leading-relaxed">
                  {tasks.length === 0
                    ? 'Mulai dengan menambahkan tugas pertama Anda. Data tersimpan otomatis di Cloud Firestore.'
                    : 'Ubah kata kunci pencarian atau pilih filter status lain.'}
                </p>
                {tasks.length === 0 && (
                  <Button variant="primary" onClick={() => openCreateModal()}>
                    <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
                    Buat Tugas Pertama
                  </Button>
                )}
              </div>
            )}
          </Card>
        </div>
      )}
    </PlannerLayout>
  );
}
