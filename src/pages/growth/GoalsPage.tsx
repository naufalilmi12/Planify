import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { AnimatedProgressRing } from '@/src/components/growth/AnimatedProgressRing';
import { GoalFormModal } from '@/src/components/growth/GoalFormModal';
import { GrowthLayout } from '@/src/components/growth/GrowthLayout';
import { SkeletonBlock } from '@/src/components/feedback/Skeleton';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Modal } from '@/src/components/ui/Modal';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import {
  createGoal,
  deleteGoal,
  toggleGoalCompletion,
  updateGoal,
} from '@/src/services/goalService';
import type { Goal, GoalFormValues } from '@/src/types/growth';
import { formatShortIndonesianDate, getTodayDateString } from '@/src/utils/date';

type GoalFilter = 'all' | 'active' | 'overdue' | 'completed';

export function GoalsPage() {
  const { user } = useAuth();
  const { goals, milestones, growthLoading, dataError } = useWorkspaceData();
  const { showToast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const [filter, setFilter] = useState<GoalFilter>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [goalToDelete, setGoalToDelete] = useState<Goal | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingGoalId, setTogglingGoalId] = useState<string | null>(null);

  const todayStr = getTodayDateString();

  const milestonesByGoal = useMemo(() => {
    const map = new Map<string, typeof milestones>();
    for (const ms of milestones) {
      if (!map.has(ms.goalId)) map.set(ms.goalId, []);
      map.get(ms.goalId)!.push(ms);
    }
    return map;
  }, [milestones]);

  const counts = useMemo(() => {
    let active = 0;
    let overdue = 0;
    let completed = 0;
    let totalProgressSum = 0;

    for (const goal of goals) {
      const childMs = milestonesByGoal.get(goal.id) ?? [];
      const doneMs = childMs.filter((m) => m.status === 'completed').length;
      const pct =
        goal.status === 'completed'
          ? 100
          : childMs.length > 0
            ? Math.round((doneMs / childMs.length) * 100)
            : 0;
      totalProgressSum += pct;

      if (goal.status === 'completed') {
        completed += 1;
      } else {
        active += 1;
        if (goal.targetDate && goal.targetDate < todayStr) {
          overdue += 1;
        }
      }
    }

    const overallPercent =
      goals.length > 0 ? Math.round(totalProgressSum / goals.length) : 0;

    return {
      all: goals.length,
      active,
      overdue,
      completed,
      overallPercent,
    };
  }, [goals, milestonesByGoal, todayStr]);

  const filteredGoals = useMemo(() => {
    return goals.filter((goal) => {
      const isOverdue =
        goal.status === 'active' && Boolean(goal.targetDate) && goal.targetDate < todayStr;
      if (filter === 'active') return goal.status === 'active';
      if (filter === 'overdue') return isOverdue;
      if (filter === 'completed') return goal.status === 'completed';
      return true;
    });
  }, [goals, filter, todayStr]);

  const openCreateModal = () => {
    setEditingGoal(null);
    setFormOpen(true);
  };

  const openEditModal = (goal: Goal) => {
    setEditingGoal(goal);
    setFormOpen(true);
  };

  const handleSubmitForm = async (values: GoalFormValues) => {
    if (!user) return;
    try {
      if (editingGoal) {
        await updateGoal(user.uid, editingGoal.id, values);
        showToast({
          type: 'success',
          title: 'Tujuan diperbarui',
          description: `"${values.title.trim()}" berhasil disimpan.`,
        });
      } else {
        await createGoal(user.uid, values);
        showToast({
          type: 'success',
          title: 'Tujuan ditambahkan',
          description: `"${values.title.trim()}" siap dipecah menjadi milestone.`,
        });
      }
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menyimpan tujuan',
        description: error instanceof Error ? error.message : 'Periksa koneksi Anda.',
      });
      throw error;
    }
  };

  const handleToggleGoal = async (goal: Goal) => {
    if (!user || togglingGoalId === goal.id) return;
    setTogglingGoalId(goal.id);
    try {
      await toggleGoalCompletion(user.uid, goal);
      showToast({
        type: goal.status === 'completed' ? 'info' : 'success',
        title: goal.status === 'completed' ? 'Tujuan diaktifkan kembali' : 'Tujuan tercapai',
        description: goal.title,
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal memperbarui status tujuan',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setTogglingGoalId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !goalToDelete) return;
    setDeleting(true);
    try {
      const childMs = milestonesByGoal.get(goalToDelete.id) ?? [];
      await deleteGoal(user.uid, goalToDelete.id, childMs);
      showToast({
        type: 'info',
        title: 'Tujuan dihapus',
        description: `"${goalToDelete.title}" beserta milestonenya telah dihapus.`,
      });
      setGoalToDelete(null);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menghapus tujuan',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <GrowthLayout actionLabel="Tujuan Baru" onAction={openCreateModal}>
      <div className="space-y-6">
        {dataError && (
          <div
            role="alert"
            className="rounded-xl border border-[#783B4B]/30 dark:border-[#F7F3EF]/20 bg-[#783B4B]/8 dark:bg-[#783B4B]/28 p-4 text-xs text-[#29242A] dark:text-[#F7F3EF]"
          >
            <p className="font-semibold text-[#783B4B] dark:text-[#F7F3EF]">
              Kendala memuat data Firestore
            </p>
            <p className="mt-1 text-[#29242A]/75 dark:text-[#F7F3EF]/80">{dataError}</p>
          </div>
        )}

        {/* Summary Card */}
        <Card tone="charcoal" className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#F7F3EF]/72">
                Ringkasan Tujuan &amp; Milestone
              </p>
              <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
                <div className="tabular-nums">
                  <span className="text-3xl font-semibold text-[#F7F3EF]">{counts.active}</span>
                  <span className="ml-1.5 text-xs text-[#F7F3EF]/72">aktif</span>
                </div>
                <div className="tabular-nums">
                  <span className="text-3xl font-semibold text-[#F7F3EF]">
                    {counts.completed}
                  </span>
                  <span className="ml-1.5 text-xs text-[#F7F3EF]/72">selesai</span>
                </div>
                {counts.overdue > 0 && (
                  <div className="tabular-nums">
                    <span className="text-3xl font-semibold text-[#F7F3EF]">
                      {counts.overdue}
                    </span>
                    <span className="ml-1.5 text-xs text-[#F7F3EF]/80 underline underline-offset-4">
                      melewati target
                    </span>
                  </div>
                )}
              </div>
              <p className="text-xs text-[#F7F3EF]/65">
                Progres tujuan dihitung otomatis berdasarkan penyelesaian milestone masing-masing.
              </p>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <AnimatedProgressRing
                value={counts.overallPercent}
                size={76}
                strokeWidth={6}
                tone="charcoal"
                label="Rata-rata progres seluruh tujuan"
              />
              <div className="text-xs text-[#F7F3EF]/72">
                <p className="font-semibold text-[#F7F3EF]">Rata-rata Progres</p>
                <p className="tabular-nums">{counts.all} total tujuan</p>
              </div>
            </div>
          </div>
        </Card>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              { key: 'all', label: `Semua (${counts.all})` },
              { key: 'active', label: `Aktif (${counts.active})` },
              { key: 'overdue', label: `Terlambat (${counts.overdue})` },
              { key: 'completed', label: `Selesai (${counts.completed})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={[
                'rounded-xl px-4 py-2.5 min-h-[44px] text-xs font-medium border whitespace-nowrap shrink-0 transition-colors tabular-nums',
                filter === tab.key
                  ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B]'
                  : 'bg-white dark:bg-[#322C33] text-[#29242A]/78 dark:text-[#F7F3EF]/78 border-[#29242A]/12 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/28 dark:hover:border-[#F7F3EF]/28',
              ].join(' ')}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Goals List */}
        {growthLoading ? (
          <div className="space-y-3">
            <SkeletonBlock className="h-32 w-full" />
            <SkeletonBlock className="h-32 w-full" />
          </div>
        ) : goals.length === 0 ? (
          <Card className="p-10 text-center space-y-4">
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                Belum ada tujuan pribadi
              </h2>
              <p className="text-sm text-[#29242A]/65 dark:text-[#F7F3EF]/65 leading-relaxed">
                Buat tujuan pertama Anda dan pecah menjadi milestone terukur agar progres terasa
                lebih ringan dan jelas.
              </p>
            </div>
            <Button variant="primary" onClick={openCreateModal}>
              <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
              Buat Tujuan Pertama
            </Button>
          </Card>
        ) : filteredGoals.length === 0 ? (
          <Card className="p-8 text-center space-y-3">
            <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
              Tidak ada tujuan pada kategori filter ini
            </p>
            <Button variant="outline" onClick={() => setFilter('all')}>
              Tampilkan Semua Tujuan
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AnimatePresence initial={false}>
              {filteredGoals.map((goal) => {
                const childMs = milestonesByGoal.get(goal.id) ?? [];
                const completedMs = childMs.filter((m) => m.status === 'completed').length;
                const progressPercent =
                  goal.status === 'completed'
                    ? 100
                    : childMs.length > 0
                      ? Math.round((completedMs / childMs.length) * 100)
                      : 0;
                const isCompleted = goal.status === 'completed';
                const isOverdue =
                  !isCompleted && Boolean(goal.targetDate) && goal.targetDate < todayStr;

                return (
                  <motion.div
                    key={goal.id}
                    layout={!prefersReducedMotion}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <Card className="p-5 h-full flex flex-col justify-between gap-5">
                      <div className="flex items-start gap-4">
                        <AnimatedProgressRing
                          value={progressPercent}
                          size={64}
                          strokeWidth={5}
                          label={`Progres ${goal.title}`}
                        />

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                              {goal.category}
                            </span>
                            {isCompleted && (
                              <>
                                <span
                                  aria-hidden="true"
                                  className="text-[#29242A]/30 dark:text-[#F7F3EF]/30"
                                >
                                  ·
                                </span>
                                <span className="inline-flex items-center gap-1 font-medium text-[#29242A] dark:text-[#F7F3EF]">
                                  <CheckCircle2
                                    className="h-3.5 w-3.5 text-[#783B4B] dark:text-[#F7F3EF]"
                                    aria-hidden="true"
                                  />
                                  Selesai
                                </span>
                              </>
                            )}
                            {isOverdue && (
                              <>
                                <span
                                  aria-hidden="true"
                                  className="text-[#29242A]/30 dark:text-[#F7F3EF]/30"
                                >
                                  ·
                                </span>
                                <span className="inline-flex items-center gap-1 font-semibold text-[#783B4B] dark:text-[#F7F3EF]">
                                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                  Terlambat
                                </span>
                              </>
                            )}
                          </div>

                          <Link
                            to={`/growth/goals/${goal.id}`}
                            className="block text-base font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF] hover:text-[#783B4B] dark:hover:text-[#F7F3EF]/80 transition-colors"
                          >
                            {goal.title}
                          </Link>

                          {goal.description && (
                            <p className="text-xs text-[#29242A]/68 dark:text-[#F7F3EF]/68 line-clamp-2 leading-relaxed">
                              {goal.description}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#29242A]/60 dark:text-[#F7F3EF]/62 pt-1 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Calendar
                                className="h-3.5 w-3.5 text-[#783B4B] dark:text-[#F7F3EF]"
                                aria-hidden="true"
                              />
                              {goal.targetDate
                                ? `Target ${formatShortIndonesianDate(goal.targetDate)}`
                                : 'Tanpa tenggat'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {childMs.length > 0
                                ? `${completedMs}/${childMs.length} milestone`
                                : 'Belum ada milestone'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12 pt-3">
                        <Link
                          to={`/growth/goals/${goal.id}`}
                          className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#783B4B] dark:text-[#F7F3EF] hover:bg-[#783B4B]/8 dark:hover:bg-[#783B4B]/28 transition-colors"
                        >
                          <span>Kelola Milestone</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={togglingGoalId === goal.id}
                            onClick={() => handleToggleGoal(goal)}
                            aria-label={
                              isCompleted
                                ? `Aktifkan kembali ${goal.title}`
                                : `Tandai ${goal.title} selesai`
                            }
                            title={isCompleted ? 'Aktifkan kembali' : 'Tandai selesai'}
                            className={[
                              'flex h-10 items-center gap-1 rounded-xl px-3 text-xs font-medium transition-colors',
                              isCompleted
                                ? 'bg-[#29242A]/8 dark:bg-[#F7F3EF]/14 text-[#29242A] dark:text-[#F7F3EF]'
                                : 'text-[#29242A]/70 dark:text-[#F7F3EF]/72 hover:bg-[#783B4B]/8 dark:hover:bg-[#783B4B]/28 hover:text-[#783B4B] dark:hover:text-[#F7F3EF]',
                            ].join(' ')}
                          >
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            <span className="hidden sm:inline">
                              {isCompleted ? 'Selesai' : 'Selesaikan'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditModal(goal)}
                            aria-label={`Edit ${goal.title}`}
                            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#29242A]/65 dark:text-[#F7F3EF]/65 hover:bg-[#29242A]/6 dark:hover:bg-[#F7F3EF]/10 hover:text-[#29242A] dark:hover:text-[#F7F3EF] transition-colors"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setGoalToDelete(goal)}
                            aria-label={`Hapus ${goal.title}`}
                            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#29242A]/65 dark:text-[#F7F3EF]/65 hover:bg-[#783B4B]/10 dark:hover:bg-[#783B4B]/30 hover:text-[#783B4B] dark:hover:text-[#F7F3EF] transition-colors"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      <GoalFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmitForm}
        initialGoal={editingGoal}
      />

      <Modal
        open={Boolean(goalToDelete)}
        onClose={() => !deleting && setGoalToDelete(null)}
        title="Hapus Tujuan?"
        description={
          goalToDelete
            ? `Tujuan "${goalToDelete.title}" beserta seluruh milestonenya akan dihapus permanen.`
            : undefined
        }
      >
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <Button
            variant="outline"
            onClick={() => setGoalToDelete(null)}
            disabled={deleting}
          >
            Batal
          </Button>
          <Button variant="primary" loading={deleting} onClick={handleConfirmDelete}>
            Hapus Tujuan
          </Button>
        </div>
      </Modal>
    </GrowthLayout>
  );
}
