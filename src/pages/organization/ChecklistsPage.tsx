import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  CheckSquare,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { ChecklistFormModal } from '@/src/components/organization/ChecklistFormModal';
import { OrganizationLayout } from '@/src/components/organization/OrganizationLayout';
import { AnimatedCheckbox } from '@/src/components/planner/AnimatedCheckbox';
import { AnimatedProgressBar } from '@/src/components/planner/AnimatedProgressBar';
import { SkeletonBlock } from '@/src/components/feedback/Skeleton';
import { Button } from '@/src/components/ui/Button';
import { Modal } from '@/src/components/ui/Modal';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import {
  createChecklist,
  createChecklistItem,
  deleteChecklist,
  deleteChecklistItem,
  toggleChecklistItemCompletion,
  updateChecklist,
  updateChecklistItem,
} from '@/src/services/checklistService';
import type { Checklist, ChecklistFormValues, ChecklistItem } from '@/src/types/organization';
import { getChecklistProgress } from '@/src/utils/organization';
import { VALIDATION_LIMITS, validateChecklistItemTitle } from '@/src/utils/validation';

export function ChecklistsPage() {
  const { checklistId: routeChecklistId } = useParams<{ checklistId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { checklists, checklistItemsMap, organizationLoading, dataError } = useWorkspaceData();
  const { showToast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const [selectedId, setSelectedId] = useState<string>(routeChecklistId ?? '');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingChecklist, setEditingChecklist] = useState<Checklist | null>(null);
  const [checklistToDelete, setChecklistToDelete] = useState<Checklist | null>(null);
  const [deletingChecklist, setDeletingChecklist] = useState(false);

  // Add item form
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemError, setNewItemError] = useState<string | null>(null);
  const [creatingItem, setCreatingItem] = useState(false);

  // Edit item inline
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItemTitle, setEditItemTitle] = useState('');
  const [editItemError, setEditItemError] = useState<string | null>(null);
  const [savingItem, setSavingItem] = useState(false);

  const [togglingItemId, setTogglingItemId] = useState<string | null>(null);
  const [deletingItemId, setDeletingItemId] = useState<string | null>(null);

  useEffect(() => {
    if (routeChecklistId) {
      setSelectedId(routeChecklistId);
    } else if (!selectedId && checklists.length > 0) {
      setSelectedId(checklists[0].id);
    } else if (selectedId && checklists.length > 0 && !checklists.some((c) => c.id === selectedId)) {
      setSelectedId(checklists[0].id);
    } else if (checklists.length === 0) {
      setSelectedId('');
    }
  }, [routeChecklistId, checklists, selectedId]);

  const activeChecklist = useMemo(
    () => checklists.find((c) => c.id === selectedId) ?? checklists[0] ?? null,
    [checklists, selectedId]
  );

  const activeItems = useMemo(
    () => (activeChecklist ? checklistItemsMap[activeChecklist.id] ?? [] : []),
    [activeChecklist, checklistItemsMap]
  );

  const activeProgress = useMemo(() => getChecklistProgress(activeItems), [activeItems]);

  const overallStats = useMemo(() => {
    let totalItems = 0;
    let completedItems = 0;
    for (const cl of checklists) {
      const items = checklistItemsMap[cl.id] ?? [];
      totalItems += items.length;
      completedItems += items.filter((i) => i.completed).length;
    }
    const percent = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
    return { totalItems, completedItems, percent };
  }, [checklists, checklistItemsMap]);

  const handleSelectChecklist = (clId: string) => {
    setSelectedId(clId);
    setEditingItemId(null);
    setNewItemTitle('');
    setNewItemError(null);
    navigate(`/organization/checklists/${clId}`);
  };

  const openCreateModal = () => {
    setEditingChecklist(null);
    setModalOpen(true);
  };

  const openEditModal = (cl: Checklist) => {
    setEditingChecklist(cl);
    setModalOpen(true);
  };

  const handleSubmitChecklist = async (values: ChecklistFormValues) => {
    if (!user) return;
    try {
      if (editingChecklist) {
        await updateChecklist(user.uid, editingChecklist.id, values);
        showToast({
          type: 'success',
          title: 'Checklist diperbarui',
          description: values.title.trim(),
        });
      } else {
        const newId = await createChecklist(user.uid, values);
        showToast({
          type: 'success',
          title: 'Checklist dibuat',
          description: `"${values.title.trim()}" siap diisi item.`,
        });
        setSelectedId(newId);
        navigate(`/organization/checklists/${newId}`);
      }
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menyimpan checklist',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
      throw error;
    }
  };

  const handleConfirmDeleteChecklist = async () => {
    if (!user || !checklistToDelete) return;
    setDeletingChecklist(true);
    try {
      const items = checklistItemsMap[checklistToDelete.id] ?? [];
      const deletedId = checklistToDelete.id;
      await deleteChecklist(user.uid, deletedId, items);
      showToast({
        type: 'info',
        title: 'Checklist dihapus',
        description: `"${checklistToDelete.title}" beserta seluruh itemnya telah dihapus.`,
      });
      setChecklistToDelete(null);
      if (routeChecklistId === deletedId) {
        navigate('/organization/checklists', { replace: true });
      }
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menghapus checklist',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setDeletingChecklist(false);
    }
  };

  const handleCreateItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !activeChecklist) return;
    const err = validateChecklistItemTitle(newItemTitle);
    setNewItemError(err);
    if (err) return;

    setCreatingItem(true);
    try {
      const nextOrder =
        activeItems.length > 0 ? Math.max(...activeItems.map((i) => i.order)) + 1 : 0;
      await createChecklistItem(
        user.uid,
        activeChecklist.id,
        { title: newItemTitle },
        nextOrder
      );
      setNewItemTitle('');
      setNewItemError(null);
      showToast({
        type: 'success',
        title: 'Item ditambahkan',
        description: newItemTitle.trim(),
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menambah item',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setCreatingItem(false);
    }
  };

  const handleToggleItem = async (item: ChecklistItem) => {
    if (!user || !activeChecklist || togglingItemId === item.id) return;
    setTogglingItemId(item.id);
    try {
      await toggleChecklistItemCompletion(user.uid, activeChecklist.id, item);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal memperbarui status item',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setTogglingItemId(null);
    }
  };

  const startEditingItem = (item: ChecklistItem) => {
    setEditingItemId(item.id);
    setEditItemTitle(item.title);
    setEditItemError(null);
  };

  const handleSaveItem = async (itemId: string) => {
    if (!user || !activeChecklist) return;
    const err = validateChecklistItemTitle(editItemTitle);
    setEditItemError(err);
    if (err) return;

    setSavingItem(true);
    try {
      await updateChecklistItem(user.uid, activeChecklist.id, itemId, {
        title: editItemTitle,
      });
      setEditingItemId(null);
      showToast({
        type: 'success',
        title: 'Item diperbarui',
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal memperbarui item',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setSavingItem(false);
    }
  };

  const handleDeleteItem = async (item: ChecklistItem) => {
    if (!user || !activeChecklist || deletingItemId === item.id) return;
    setDeletingItemId(item.id);
    try {
      await deleteChecklistItem(user.uid, activeChecklist.id, item.id);
      showToast({
        type: 'info',
        title: 'Item dihapus',
        description: item.title,
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menghapus item',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setDeletingItemId(null);
    }
  };

  const mobileViewingDetail = Boolean(routeChecklistId && activeChecklist);

  return (
    <OrganizationLayout actionLabel="Checklist Baru" onAction={openCreateModal}>
      <div className="space-y-6">
        {dataError && (
          <div
            role="alert"
            className="rounded-xl border border-[#783B4B]/30 dark:border-[#F7F3EF]/20 bg-[#783B4B]/8 dark:bg-[#783B4B]/28 p-4 text-xs text-[#29242A] dark:text-[#F7F3EF]"
          >
            <p className="font-semibold text-[#783B4B] dark:text-[#F7F3EF]">Kendala memuat data Firestore</p>
            <p className="mt-1 text-[#29242A]/75 dark:text-[#F7F3EF]/85">{dataError}</p>
          </div>
        )}

        {/* Unboxed overall summary strip */}
        {!organizationLoading && checklists.length > 0 && (
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-3 text-sm tabular-nums">
            <div className="flex flex-wrap items-center gap-4">
              <span>
                <strong className="font-semibold text-[#29242A] dark:text-[#F7F3EF]">{checklists.length}</strong>{' '}
                <span className="text-[#29242A]/65 dark:text-[#F7F3EF]/65">daftar checklist</span>
              </span>
              <span aria-hidden="true" className="text-[#29242A]/25 dark:text-[#F7F3EF]/25">
                ·
              </span>
              <span>
                <strong className="font-semibold text-[#783B4B] dark:text-[#F7F3EF]">
                  {overallStats.completedItems}/{overallStats.totalItems}
                </strong>{' '}
                <span className="text-[#29242A]/65 dark:text-[#F7F3EF]/65">item selesai</span>
              </span>
            </div>
            <span className="text-xs font-semibold text-[#783B4B] dark:text-[#F7F3EF]">
              Total Penyelesaian {overallStats.percent}%
            </span>
          </div>
        )}

        {organizationLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <SkeletonBlock className="lg:col-span-4 h-64" />
            <SkeletonBlock className="lg:col-span-8 h-80" />
          </div>
        ) : checklists.length === 0 ? (
          <div className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-10 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#783B4B]/10 dark:bg-[#783B4B]/35 text-[#783B4B] dark:text-[#F7F3EF]">
              <CheckSquare className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                Belum ada Checklist tersimpan
              </h2>
              <p className="text-sm text-[#29242A]/65 dark:text-[#F7F3EF]/70 leading-relaxed">
                Buat beberapa checklist sekaligus untuk persiapan perjalanan, daftar periksa proyek,
                atau rutinitas berkala dengan penghitungan progres otomatis.
              </p>
            </div>
            <Button variant="primary" onClick={openCreateModal}>
              <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
              Buat Checklist Pertama
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Rail: Multiple Checklists Switcher */}
            <aside
              aria-label="Daftar semua checklist"
              className={[
                'lg:col-span-4 rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12 overflow-hidden',
                mobileViewingDetail ? 'hidden lg:block' : 'block',
              ].join(' ')}
            >
              <div className="px-4 py-3.5 bg-[#F7F3EF]/60 dark:bg-[#231E24] flex items-center justify-between">
                <span className="text-xs font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                  Semua Checklist ({checklists.length})
                </span>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="text-xs font-semibold text-[#783B4B] dark:text-[#F7F3EF] hover:underline"
                >
                  + Tambah
                </button>
              </div>

              {checklists.map((cl) => {
                const items = checklistItemsMap[cl.id] ?? [];
                const prog = getChecklistProgress(items);
                const isSelected = activeChecklist?.id === cl.id;

                return (
                  <div
                    key={cl.id}
                    className={[
                      'px-4 py-3.5 transition-colors',
                      isSelected
                        ? 'bg-[#783B4B]/8 dark:bg-[#783B4B]/28'
                        : 'hover:bg-[#F7F3EF]/60 dark:hover:bg-[#231E24]',
                    ].join(' ')}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectChecklist(cl.id)}
                        className="min-w-0 flex-1 text-left space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={[
                              'text-sm font-semibold truncate',
                              isSelected
                                ? 'text-[#783B4B] dark:text-[#F7F3EF]'
                                : 'text-[#29242A] dark:text-[#F7F3EF]',
                            ].join(' ')}
                          >
                            {cl.title}
                          </span>
                          <span className="text-xs font-semibold text-[#783B4B] dark:text-[#F7F3EF] tabular-nums shrink-0">
                            {prog.percent}%
                          </span>
                        </div>

                        <AnimatedProgressBar
                          value={prog.percent}
                          label={`Progres ${cl.title}`}
                        />

                        <p className="text-xs text-[#29242A]/60 dark:text-[#F7F3EF]/60 tabular-nums">
                          {prog.completed} dari {prog.total} item selesai
                        </p>
                      </button>

                      <div className="flex items-center shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(cl)}
                          aria-label={`Edit checklist ${cl.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#29242A]/50 dark:text-[#F7F3EF]/55 hover:bg-[#29242A]/8 dark:hover:bg-[#F7F3EF]/10 hover:text-[#29242A] dark:hover:text-[#F7F3EF]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setChecklistToDelete(cl)}
                          aria-label={`Hapus checklist ${cl.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#29242A]/50 dark:text-[#F7F3EF]/55 hover:bg-[#783B4B]/12 dark:hover:bg-[#783B4B]/35 hover:text-[#783B4B] dark:hover:text-[#F7F3EF]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </aside>

            {/* Right Workspace: Selected Checklist Detail & Items */}
            {activeChecklist && (
              <section
                aria-label={`Detail checklist ${activeChecklist.title}`}
                className={[
                  'lg:col-span-8 rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-5 sm:p-6 space-y-5',
                  !mobileViewingDetail ? 'hidden lg:block' : 'block',
                ].join(' ')}
              >
                {mobileViewingDetail && (
                  <button
                    type="button"
                    onClick={() => navigate('/organization/checklists')}
                    className="lg:hidden inline-flex items-center gap-1.5 text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF] hover:underline"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Semua Checklist</span>
                  </button>
                )}

                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-5">
                  <div className="space-y-1.5 min-w-0">
                    <h2 className="text-xl font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF]">
                      {activeChecklist.title}
                    </h2>
                    {activeChecklist.description && (
                      <p className="text-sm text-[#29242A]/68 dark:text-[#F7F3EF]/70 leading-relaxed">
                        {activeChecklist.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant="outline"
                      onClick={() => openEditModal(activeChecklist)}
                    >
                      <Pencil className="h-3.5 w-3.5 inline mr-1.5" aria-hidden="true" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => setChecklistToDelete(activeChecklist)}
                    >
                      <Trash2
                        className="h-3.5 w-3.5 inline mr-1 text-[#783B4B] dark:text-[#F7F3EF]"
                        aria-hidden="true"
                      />
                      <span className="text-[#783B4B] dark:text-[#F7F3EF]">Hapus</span>
                    </Button>
                  </div>
                </div>

                {/* Live Completion Progress */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="font-medium text-[#29242A]/72 dark:text-[#F7F3EF]/72">
                      {activeProgress.completed} dari {activeProgress.total} item selesai
                    </span>
                    <span className="font-semibold text-[#783B4B] dark:text-[#F7F3EF] text-sm">
                      {activeProgress.percent}%
                    </span>
                  </div>
                  <AnimatedProgressBar
                    value={activeProgress.percent}
                    label={`Persentase penyelesaian ${activeChecklist.title}`}
                  />
                </div>

                {/* Add Checklist Item Form */}
                <form
                  onSubmit={handleCreateItem}
                  className="flex flex-col sm:flex-row items-stretch sm:items-start gap-2.5 pt-1"
                >
                  <div className="flex-1 space-y-1">
                    <input
                      type="text"
                      value={newItemTitle}
                      onChange={(e) => {
                        setNewItemTitle(e.target.value);
                        if (newItemError) setNewItemError(null);
                      }}
                      placeholder="Tambah item baru ke checklist ini..."
                      aria-label="Judul item checklist baru"
                      maxLength={VALIDATION_LIMITS.CHECKLIST_ITEM_TITLE_MAX}
                      className="w-full min-h-[44px] rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-[#F7F3EF]/35 dark:bg-[#221D23] px-4 py-2.5 text-sm text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/40 dark:placeholder:text-[#F7F3EF]/40 focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:bg-white dark:focus:bg-[#221D23] focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/15"
                    />
                    {newItemError && (
                      <p role="alert" className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                        {newItemError}
                      </p>
                    )}
                  </div>
                  <Button type="submit" variant="primary" loading={creatingItem}>
                    <Plus className="h-4 w-4 inline mr-1" aria-hidden="true" />
                    Tambah Item
                  </Button>
                </form>

                {/* Checklist Items List */}
                {activeItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#29242A]/18 dark:border-[#F7F3EF]/20 bg-[#F7F3EF]/55 dark:bg-[#231E24] p-6 text-center text-xs text-[#29242A]/65 dark:text-[#F7F3EF]/65">
                    Checklist ini masih kosong. Tambahkan item pertama di atas dan tandai saat
                    selesai untuk melihat progres otomatis.
                  </div>
                ) : (
                  <div className="divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12 border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12">
                    <AnimatePresence initial={false}>
                      {activeItems.map((item) => {
                        const isEditing = editingItemId === item.id;

                        return (
                          <motion.div
                            key={item.id}
                            layout={!prefersReducedMotion}
                            initial={prefersReducedMotion ? false : { opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -5 }}
                            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                            className="py-2.5 first:pt-3 last:pb-0"
                          >
                            {isEditing ? (
                              <div className="flex items-start gap-2">
                                <div className="flex-1 space-y-1">
                                  <input
                                    type="text"
                                    value={editItemTitle}
                                    onChange={(e) => {
                                      setEditItemTitle(e.target.value);
                                      if (editItemError) setEditItemError(null);
                                    }}
                                    aria-label="Edit judul item"
                                    maxLength={VALIDATION_LIMITS.CHECKLIST_ITEM_TITLE_MAX}
                                    className="w-full min-h-[40px] rounded-xl border border-[#783B4B] dark:border-[#F7F3EF]/45 bg-white dark:bg-[#221D23] px-3 py-1.5 text-sm text-[#29242A] dark:text-[#F7F3EF] focus:outline-none"
                                  />
                                  {editItemError && (
                                    <p role="alert" className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                                      {editItemError}
                                    </p>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  disabled={savingItem}
                                  onClick={() => handleSaveItem(item.id)}
                                  aria-label="Simpan item"
                                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#783B4B] text-[#F7F3EF]"
                                >
                                  <Check className="h-4 w-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled={savingItem}
                                  onClick={() => setEditingItemId(null)}
                                  aria-label="Batal edit item"
                                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] text-[#29242A] dark:text-[#F7F3EF]"
                                >
                                  <X className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                  <AnimatedCheckbox
                                    checked={item.completed}
                                    disabled={togglingItemId === item.id}
                                    onChange={() => handleToggleItem(item)}
                                    label={`Tandai item ${item.title}`}
                                  />
                                  <span
                                    className={[
                                      'text-sm font-medium transition-colors truncate',
                                      item.completed
                                        ? 'line-through text-[#29242A]/45 dark:text-[#F7F3EF]/45'
                                        : 'text-[#29242A] dark:text-[#F7F3EF]',
                                    ].join(' ')}
                                  >
                                    {item.title}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => startEditingItem(item)}
                                    aria-label={`Edit item ${item.title}`}
                                    className="flex h-10 w-10 items-center justify-center rounded-xl text-[#29242A]/55 dark:text-[#F7F3EF]/60 hover:bg-[#29242A]/6 dark:hover:bg-[#F7F3EF]/10 hover:text-[#29242A] dark:hover:text-[#F7F3EF] transition-colors"
                                  >
                                    <Pencil className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={deletingItemId === item.id}
                                    onClick={() => handleDeleteItem(item)}
                                    aria-label={`Hapus item ${item.title}`}
                                    className="flex h-10 w-10 items-center justify-center rounded-xl text-[#29242A]/55 dark:text-[#F7F3EF]/60 hover:bg-[#783B4B]/10 dark:hover:bg-[#783B4B]/35 hover:text-[#783B4B] dark:hover:text-[#F7F3EF] transition-colors"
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
              </section>
            )}
          </div>
        )}
      </div>

      <ChecklistFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitChecklist}
        initialChecklist={editingChecklist}
      />

      <Modal
        open={Boolean(checklistToDelete)}
        onClose={() => !deletingChecklist && setChecklistToDelete(null)}
        title="Hapus Checklist?"
        description={
          checklistToDelete
            ? `Checklist "${checklistToDelete.title}" beserta seluruh item di dalamnya akan dihapus permanen.`
            : undefined
        }
      >
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <Button
            variant="outline"
            onClick={() => setChecklistToDelete(null)}
            disabled={deletingChecklist}
          >
            Batal
          </Button>
          <Button
            variant="primary"
            loading={deletingChecklist}
            onClick={handleConfirmDeleteChecklist}
          >
            Hapus Checklist
          </Button>
        </div>
      </Modal>
    </OrganizationLayout>
  );
}
