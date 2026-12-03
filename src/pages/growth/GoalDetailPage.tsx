import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatedProgressRing } from '@/src/components/growth/AnimatedProgressRing';
import { GoalFormModal } from '@/src/components/growth/GoalFormModal';
import { GrowthLayout } from '@/src/components/growth/GrowthLayout';
import { AnimatedCheckbox } from '@/src/components/planner/AnimatedCheckbox';
import { AnimatedProgressBar } from '@/src/components/planner/AnimatedProgressBar';
import { SkeletonBlock } from '@/src/components/feedback/Skeleton';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Modal } from '@/src/components/ui/Modal';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import {
  createMilestone,
  deleteGoal,
  deleteMilestone,
  toggleGoalCompletion,
  toggleMilestoneCompletion,
  updateGoal,
  updateMilestone,
} from '@/src/services/goalService';
import type { GoalFormValues, Milestone } from '@/src/types/growth';
import { formatShortIndonesianDate, getTodayDateString } from '@/src/utils/date';
import { VALIDATION_LIMITS, validateMilestoneTitle } from '@/src/utils/validation';

export function GoalDetailPage() {
  const { goalId } = useParams<{ goalId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { goals, milestones, growthLoading } = useWorkspaceData();
  const { showToast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const todayStr = getTodayDateString();

  const [editGoalOpen, setEditGoalOpen] = useState(false);
  const [deleteGoalOpen, setDeleteGoalOpen] = useState(false);
  const [deletingGoal, setDeletingGoal] = useState(false);
  const [togglingGoal, setTogglingGoal] = useState(false);

  // Add Milestone form
  const [msTitle, setMsTitle] = useState('');
  const [msDueDate, setMsDueDate] = useState('');
  const [msError, setMsError] = useState<string | null>(null);
  const [creatingMs, setCreatingMs] = useState(false);

  // Inline Edit Milestone state
  const [editingMsId, setEditingMsId] = useState<string | null>(null);
  const [editMsTitle, setEditMsTitle] = useState('');
  const [editMsDueDate, setEditMsDueDate] = useState('');
  const [editMsError, setEditMsError] = useState<string | null>(null);
  const [savingMs, setSavingMs] = useState(false);

  const [togglingMsId, setTogglingMsId] = useState<string | null>(null);
  const [deletingMsId, setDeletingMsId] = useState<string | null>(null);

  const goal = useMemo(
    () => goals.find((g) => g.id === goalId) ?? null,
    [goals, goalId]
  );

  const goalMilestones = useMemo(
    () => milestones.filter((m) => m.goalId === goalId),
    [milestones, goalId]
  );

  const completedCount = useMemo(
    () => goalMilestones.filter((m) => m.status === 'completed').length,
    [goalMilestones]
  );

  const progressPercent = useMemo(() => {
    if (!goal) return 0;
    if (goal.status === 'completed') return 100;
    if (goalMilestones.length === 0) return 0;
    return Math.round((completedCount / goalMilestones.length) * 100);
  }, [goal, goalMilestones.length, completedCount]);

  const handleUpdateGoal = async (values: GoalFormValues) => {
    if (!user || !goal) return;
    try {
      await updateGoal(user.uid, goal.id, values);
      showToast({
        type: 'success',
        title: 'Tujuan diperbarui',
        description: `"${values.title.trim()}" berhasil disimpan.`,
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menyimpan tujuan',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
      throw error;
    }
  };

  const handleToggleGoal = async () => {
    if (!user || !goal || togglingGoal) return;
    setTogglingGoal(true);
    try {
      await toggleGoalCompletion(user.uid, goal);
      showToast({
        type: goal.status === 'completed' ? 'info' : 'success',
        title: goal.status === 'completed' ? 'Tujuan dibuka kembali' : 'Tujuan tercapai',
        description: goal.title,
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal memperbarui status tujuan',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setTogglingGoal(false);
    }
  };

  const handleDeleteGoal = async () => {
    if (!user || !goal) return;
    setDeletingGoal(true);
    try {
      await deleteGoal(user.uid, goal.id, goalMilestones);
      showToast({
        type: 'info',
        title: 'Tujuan dihapus',
        description: `"${goal.title}" telah dihapus.`,
      });
      navigate('/growth/goals', { replace: true });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menghapus tujuan',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
      setDeletingGoal(false);
    }
  };

  const handleCreateMilestone = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !goal) return;
    const err = validateMilestoneTitle(msTitle);
    setMsError(err);
    if (err) return;

    setCreatingMs(true);
    try {
      const nextOrder =
        goalMilestones.length > 0
          ? Math.max(...goalMilestones.map((m) => m.order)) + 1
          : 0;
      await createMilestone(
        user.uid,
        goal.id,
        { title: msTitle, dueDate: msDueDate },
        nextOrder
      );
      setMsTitle('');
      setMsDueDate('');
      setMsError(null);
      showToast({
        type: 'success',
        title: 'Milestone ditambahkan',
        description: msTitle.trim(),
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menambah milestone',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setCreatingMs(false);
    }
  };

  const handleToggleMilestone = async (ms: Milestone) => {
    if (!user || togglingMsId === ms.id) return;
    setTogglingMsId(ms.id);
    try {
      await toggleMilestoneCompletion(user.uid, ms);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal memperbarui milestone',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setTogglingMsId(null);
    }
  };

  const startEditingMilestone = (ms: Milestone) => {
    setEditingMsId(ms.id);
    setEditMsTitle(ms.title);
    setEditMsDueDate(ms.dueDate || '');
    setEditMsError(null);
  };

  const handleSaveMilestone = async (msId: string) => {
    if (!user) return;
    const err = validateMilestoneTitle(editMsTitle);
    setEditMsError(err);
    if (err) return;

    setSavingMs(true);
    try {
      await updateMilestone(user.uid, msId, {
        title: editMsTitle,
        dueDate: editMsDueDate,
      });
      setEditingMsId(null);
      showToast({
        type: 'success',
        title: 'Milestone diperbarui',
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal memperbarui milestone',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setSavingMs(false);
    }
  };

  const handleDeleteMilestone = async (ms: Milestone) => {
    if (!user || deletingMsId === ms.id) return;
    setDeletingMsId(ms.id);
    try {
      await deleteMilestone(user.uid, ms.id);
      showToast({
        type: 'info',
        title: 'Milestone dihapus',
        description: ms.title,
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menghapus milestone',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setDeletingMsId(null);
    }
  };

  if (growthLoading) {
    return (
      <GrowthLayout>
        <div className="space-y-4">
          <SkeletonBlock className="h-32 w-full" />
          <SkeletonBlock className="h-56 w-full" />
        </div>
      </GrowthLayout>
    );
  }

  if (!goal) {
    return (
      <GrowthLayout>
        <Card className="p-8 text-center space-y-4">
          <p className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
            Tujuan tidak ditemukan
          </p>
          <p className="text-sm text-[#29242A]/65 dark:text-[#F7F3EF]/65">
            Tujuan mungkin sudah dihapus atau tautan tidak valid.
          </p>
          <Link to="/growth/goals">
            <Button variant="primary">Kembali ke Daftar Tujuan</Button>
          </Link>
        </Card>
      </GrowthLayout>
    );
  }

  const isCompleted = goal.status === 'completed';
  const isOverdue = !isCompleted && Boolean(goal.targetDate) && goal.targetDate < todayStr;
  const allMilestonesCompleted =
    goalMilestones.length > 0 && completedCount === goalMilestones.length && !isCompleted;

  return (
    <GrowthLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/growth/goals"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#29242A]/75 dark:text-[#F7F3EF]/75 hover:text-[#783B4B] dark:hover:text-[#F7F3EF] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali ke Goals</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={isCompleted ? 'outline' : 'primary'}
              onClick={handleToggleGoal}
              loading={togglingGoal}
            >
              <CheckCircle2 className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
              {isCompleted ? 'Aktifkan Kembali' : 'Tandai Tujuan Selesai'}
            </Button>
            <Button variant="outline" onClick={() => setEditGoalOpen(true)}>
              <Pencil className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
              Edit
            </Button>
            <Button variant="ghost" onClick={() => setDeleteGoalOpen(true)}>
              <Trash2
                className="h-4 w-4 inline mr-1.5 text-[#783B4B] dark:text-[#F7F3EF]"
                aria-hidden="true"
              />
              <span className="text-[#783B4B] dark:text-[#F7F3EF]">Hapus</span>
            </Button>
          </div>
        </div>

        {/* Goal Overview Header */}
        <Card className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <AnimatedProgressRing
              value={progressPercent}
              size={88}
              strokeWidth={6}
              label={`Progres ${goal.title}`}
            />

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                  {goal.category}
                </span>
                <span aria-hidden="true" className="text-[#29242A]/30 dark:text-[#F7F3EF]/30">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 text-[#29242A]/68 dark:text-[#F7F3EF]/70 tabular-nums">
                  <Calendar
                    className="h-3.5 w-3.5 text-[#783B4B] dark:text-[#F7F3EF]"
                    aria-hidden="true"
                  />
                  {goal.targetDate
                    ? `Target ${formatShortIndonesianDate(goal.targetDate)}`
                    : 'Tanpa tenggat'}
                </span>
                {isCompleted && (
                  <>
                    <span aria-hidden="true" className="text-[#29242A]/30 dark:text-[#F7F3EF]/30">
                      ·
                    </span>
                    <span className="font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                      Selesai
                    </span>
                  </>
                )}
                {isOverdue && (
                  <>
                    <span aria-hidden="true" className="text-[#29242A]/30 dark:text-[#F7F3EF]/30">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#783B4B] dark:text-[#F7F3EF]">
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Melewati target waktu
                    </span>
                  </>
                )}
              </div>

              <h2 className="text-2xl font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF]">
                {goal.title}
              </h2>

              {goal.description && (
                <p className="text-sm text-[#29242A]/72 dark:text-[#F7F3EF]/72 leading-relaxed">
                  {goal.description}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2 border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12 pt-4">
            <div className="flex items-center justify-between text-xs text-[#29242A]/68 dark:text-[#F7F3EF]/68 tabular-nums">
              <span>Progres Milestone</span>
              <span>
                {completedCount} dari {goalMilestones.length} milestone selesai ({progressPercent}%)
              </span>
            </div>
            <AnimatedProgressBar value={progressPercent} label="Progres milestone tujuan" />
          </div>

          {allMilestonesCompleted && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#783B4B]/25 dark:border-[#F7F3EF]/20 bg-[#783B4B]/8 dark:bg-[#783B4B]/28 p-4">
              <p className="text-xs font-medium text-[#29242A] dark:text-[#F7F3EF]">
                Seluruh milestone telah selesai. Apakah Anda ingin menandai tujuan ini selesai?
              </p>
              <Button variant="primary" onClick={handleToggleGoal} loading={togglingGoal}>
                Tandai Tujuan Selesai
              </Button>
            </div>
          )}
        </Card>

        {/* Milestones Section */}
        <Card className="p-6 space-y-5">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
              Daftar Milestone
            </h3>
            <p className="text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/62">
              Tambahkan tahapan konkret untuk mengukur kemajuan tujuan secara otomatis.
            </p>
          </div>

          {/* Add Milestone Form */}
          <form
            onSubmit={handleCreateMilestone}
            className="flex flex-col sm:flex-row items-stretch sm:items-start gap-2.5"
          >
            <div className="flex-1 space-y-1">
              <input
                type="text"
                value={msTitle}
                onChange={(e) => {
                  setMsTitle(e.target.value);
                  if (msError) setMsError(null);
                }}
                placeholder="Tambah milestone baru..."
                aria-label="Judul milestone baru"
                maxLength={VALIDATION_LIMITS.MILESTONE_TITLE_MAX}
                className="w-full min-h-[44px] rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-4 py-2.5 text-sm text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/40 dark:placeholder:text-[#F7F3EF]/40 focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/50 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/20"
              />
              {msError && (
                <p role="alert" className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                  {msError}
                </p>
              )}
            </div>

            <input
              type="date"
              value={msDueDate}
              onChange={(e) => setMsDueDate(e.target.value)}
              aria-label="Tanggal target milestone (opsional)"
              className="min-h-[44px] rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3 py-2 text-xs text-[#29242A] dark:text-[#F7F3EF] focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/50 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/20"
            />

            <Button type="submit" variant="primary" loading={creatingMs}>
              <Plus className="h-4 w-4 inline mr-1" aria-hidden="true" />
              Tambah
            </Button>
          </form>

          {/* Milestones List */}
          {goalMilestones.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#29242A]/18 dark:border-[#F7F3EF]/18 bg-[#F7F3EF]/60 dark:bg-[#231E24] p-6 text-center text-xs text-[#29242A]/65 dark:text-[#F7F3EF]/65">
              Belum ada milestone pada tujuan ini. Gunakan formulir di atas untuk menambahkan
              langkah pertama Anda.
            </div>
          ) : (
            <div className="divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12 border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12">
              <AnimatePresence initial={false}>
                {goalMilestones.map((ms) => {
                  const done = ms.status === 'completed';
                  const isEditing = editingMsId === ms.id;

                  return (
                    <motion.div
                      key={ms.id}
                      layout={!prefersReducedMotion}
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="py-3 first:pt-3 last:pb-0"
                    >
                      {isEditing ? (
                        <div className="flex flex-col sm:flex-row sm:items-start gap-2">
                          <div className="flex-1 space-y-1">
                            <input
                              type="text"
                              value={editMsTitle}
                              onChange={(e) => {
                                setEditMsTitle(e.target.value);
                                if (editMsError) setEditMsError(null);
                              }}
                              aria-label="Edit judul milestone"
                              maxLength={VALIDATION_LIMITS.MILESTONE_TITLE_MAX}
                              className="w-full min-h-[40px] rounded-xl border border-[#783B4B] dark:border-[#F7F3EF]/50 bg-white dark:bg-[#221D23] px-3 py-1.5 text-sm text-[#29242A] dark:text-[#F7F3EF] focus:outline-none"
                            />
                            {editMsError && (
                              <p
                                role="alert"
                                className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]"
                              >
                                {editMsError}
                              </p>
                            )}
                          </div>
                          <input
                            type="date"
                            value={editMsDueDate}
                            onChange={(e) => setEditMsDueDate(e.target.value)}
                            aria-label="Edit tanggal target milestone"
                            className="min-h-[40px] rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3 py-1.5 text-xs text-[#29242A] dark:text-[#F7F3EF]"
                          />
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={savingMs}
                              onClick={() => handleSaveMilestone(ms.id)}
                              aria-label="Simpan milestone"
                              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#783B4B] text-[#F7F3EF]"
                            >
                              <Check className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={savingMs}
                              onClick={() => setEditingMsId(null)}
                              aria-label="Batal edit milestone"
                              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] text-[#29242A] dark:text-[#F7F3EF]"
                            >
                              <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <AnimatedCheckbox
                              checked={done}
                              disabled={togglingMsId === ms.id}
                              onChange={() => handleToggleMilestone(ms)}
                              label={`Tandai milestone ${ms.title}`}
                            />
                            <div className="min-w-0">
                              <p
                                className={[
                                  'text-sm font-medium transition-colors',
                                  done
                                    ? 'line-through text-[#29242A]/45 dark:text-[#F7F3EF]/45'
                                    : 'text-[#29242A] dark:text-[#F7F3EF]',
                                ].join(' ')}
                              >
                                {ms.title}
                              </p>
                              {ms.dueDate && (
                                <p className="text-xs text-[#29242A]/55 dark:text-[#F7F3EF]/55 tabular-nums">
                                  Target {formatShortIndonesianDate(ms.dueDate)}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditingMilestone(ms)}
                              aria-label={`Edit milestone ${ms.title}`}
                              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#29242A]/60 dark:text-[#F7F3EF]/65 hover:bg-[#29242A]/6 dark:hover:bg-[#F7F3EF]/10 hover:text-[#29242A] dark:hover:text-[#F7F3EF] transition-colors"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={deletingMsId === ms.id}
                              onClick={() => handleDeleteMilestone(ms)}
                              aria-label={`Hapus milestone ${ms.title}`}
                              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#29242A]/60 dark:text-[#F7F3EF]/65 hover:bg-[#783B4B]/10 dark:hover:bg-[#783B4B]/30 hover:text-[#783B4B] dark:hover:text-[#F7F3EF] transition-colors"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </Card>
      </div>

      <GoalFormModal
        open={editGoalOpen}
        onClose={() => setEditGoalOpen(false)}
        onSubmit={handleUpdateGoal}
        initialGoal={goal}
      />

      <Modal
        open={deleteGoalOpen}
        onClose={() => !deletingGoal && setDeleteGoalOpen(false)}
        title="Hapus Tujuan?"
        description={`Tujuan "${goal.title}" beserta seluruh milestonenya akan dihapus permanen.`}
      >
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <Button
            variant="outline"
            onClick={() => setDeleteGoalOpen(false)}
            disabled={deletingGoal}
          >
            Batal
          </Button>
          <Button variant="primary" loading={deletingGoal} onClick={handleDeleteGoal}>
            Hapus Tujuan
          </Button>
        </div>
      </Modal>
    </GrowthLayout>
  );
}
