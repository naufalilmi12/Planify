import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ChevronRight,
  FolderOpen,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { CollectionFormModal } from '@/src/components/organization/CollectionFormModal';
import { OrganizationLayout } from '@/src/components/organization/OrganizationLayout';
import { SkeletonBlock } from '@/src/components/feedback/Skeleton';
import { Button } from '@/src/components/ui/Button';
import { Modal } from '@/src/components/ui/Modal';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import {
  createCollection,
  deleteCollection,
  updateCollection,
} from '@/src/services/collectionService';
import type { CollectionFormValues, PersonalCollection } from '@/src/types/organization';
import { formatRelativeOrShortTimestamp } from '@/src/utils/organization';

export function CollectionsPage() {
  const { user } = useAuth();
  const { collections, notes, organizationLoading, dataError } = useWorkspaceData();
  const { showToast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState<PersonalCollection | null>(null);
  const [collectionToDelete, setCollectionToDelete] = useState<PersonalCollection | null>(null);
  const [deleting, setDeleting] = useState(false);

  const noteCountsByCollection = useMemo(() => {
    const map = new Map<string, number>();
    for (const note of notes) {
      if (note.collectionId) {
        map.set(note.collectionId, (map.get(note.collectionId) ?? 0) + 1);
      }
    }
    return map;
  }, [notes]);

  const unassignedCount = useMemo(
    () => notes.filter((n) => !n.collectionId).length,
    [notes]
  );

  const filteredCollections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return collections;
    return collections.filter(
      (col) =>
        col.name.toLowerCase().includes(q) || col.description.toLowerCase().includes(q)
    );
  }, [collections, searchQuery]);

  const openCreateModal = () => {
    setEditingCollection(null);
    setModalOpen(true);
  };

  const openEditModal = (col: PersonalCollection) => {
    setEditingCollection(col);
    setModalOpen(true);
  };

  const handleSubmitModal = async (values: CollectionFormValues) => {
    if (!user) return;
    try {
      if (editingCollection) {
        await updateCollection(user.uid, editingCollection.id, values);
        showToast({
          type: 'success',
          title: 'Collection diperbarui',
          description: values.name.trim(),
        });
      } else {
        await createCollection(user.uid, values);
        showToast({
          type: 'success',
          title: 'Collection dibuat',
          description: `"${values.name.trim()}" siap diisi catatan.`,
        });
      }
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menyimpan collection',
        description: error instanceof Error ? error.message : 'Periksa koneksi Anda.',
      });
      throw error;
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !collectionToDelete) return;
    setDeleting(true);
    try {
      await deleteCollection(user.uid, collectionToDelete.id, notes);
      showToast({
        type: 'info',
        title: 'Collection dihapus',
        description: `"${collectionToDelete.name}" dihapus. Catatan di dalamnya tetap tersimpan di Notes.`,
      });
      setCollectionToDelete(null);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menghapus collection',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <OrganizationLayout actionLabel="Collection Baru" onAction={openCreateModal}>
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

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-4">
          <div className="flex flex-wrap items-baseline gap-4 text-sm tabular-nums">
            <span>
              <strong className="font-semibold text-[#29242A] dark:text-[#F7F3EF]">{collections.length}</strong>{' '}
              <span className="text-[#29242A]/65 dark:text-[#F7F3EF]/65">collection</span>
            </span>
            <span aria-hidden="true" className="text-[#29242A]/25 dark:text-[#F7F3EF]/25">
              ·
            </span>
            <span>
              <strong className="font-semibold text-[#783B4B] dark:text-[#F7F3EF]">{unassignedCount}</strong>{' '}
              <span className="text-[#29242A]/65 dark:text-[#F7F3EF]/65">catatan belum masuk collection</span>
            </span>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="h-4 w-4 text-[#29242A]/45 dark:text-[#F7F3EF]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari collection..."
              aria-label="Cari collection"
              className="w-full min-h-[42px] rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] pl-10 pr-4 py-2 text-sm text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/42 dark:placeholder:text-[#F7F3EF]/42 focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/15"
            />
          </div>
        </div>

        {organizationLoading ? (
          <div className="space-y-3">
            <SkeletonBlock className="h-24 w-full" />
            <SkeletonBlock className="h-24 w-full" />
          </div>
        ) : collections.length === 0 ? (
          <div className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-10 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#783B4B]/10 dark:bg-[#783B4B]/35 text-[#783B4B] dark:text-[#F7F3EF]">
              <FolderOpen className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                Belum ada Personal Collection
              </h2>
              <p className="text-sm text-[#29242A]/65 dark:text-[#F7F3EF]/70 leading-relaxed">
                Buat collection untuk mengelompokkan catatan berdasarkan proyek, bacaan, atau topik
                khusus. Collection kosong tetap tampil dan siap diisi kapan saja.
              </p>
            </div>
            <Button variant="primary" onClick={openCreateModal}>
              <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
              Buat Collection Pertama
            </Button>
          </div>
        ) : filteredCollections.length === 0 ? (
          <div className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-8 text-center space-y-3">
            <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
              Tidak ada collection yang sesuai dengan pencarian Anda
            </p>
            <Button variant="outline" onClick={() => setSearchQuery('')}>
              Tampilkan Semua Collection
            </Button>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12 overflow-hidden">
            <AnimatePresence initial={false}>
              {filteredCollections.map((col) => {
                const count = noteCountsByCollection.get(col.id) ?? 0;

                return (
                  <motion.div
                    key={col.id}
                    layout={!prefersReducedMotion}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 py-4 hover:bg-[#F7F3EF]/60 dark:hover:bg-[#231E24] transition-colors"
                  >
                    <Link
                      to={`/organization/collections/${col.id}`}
                      className="min-w-0 flex-1 space-y-1 focus-visible:outline-none"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/62 tabular-nums">
                        <span className="font-semibold text-[#783B4B] dark:text-[#F7F3EF]">
                          {count === 0 ? 'Kosong · 0 catatan' : `${count} catatan`}
                        </span>
                        <span aria-hidden="true" className="text-[#29242A]/30 dark:text-[#F7F3EF]/30">
                          ·
                        </span>
                        <span>
                          Diperbarui {formatRelativeOrShortTimestamp(col.updatedAt ?? col.createdAt)}
                        </span>
                      </div>

                      <h3 className="text-base font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF] group-hover:text-[#783B4B] dark:group-hover:text-[#F7F3EF]/85 transition-colors truncate">
                        {col.name}
                      </h3>

                      {col.description && (
                        <p className="text-sm text-[#29242A]/68 dark:text-[#F7F3EF]/68 line-clamp-2 leading-relaxed">
                          {col.description}
                        </p>
                      )}
                    </Link>

                    <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => openEditModal(col)}
                        aria-label={`Edit collection ${col.name}`}
                        title="Edit collection"
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-[#29242A]/60 dark:text-[#F7F3EF]/60 hover:bg-[#29242A]/6 dark:hover:bg-[#F7F3EF]/10 hover:text-[#29242A] dark:hover:text-[#F7F3EF] transition-colors"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setCollectionToDelete(col)}
                        aria-label={`Hapus collection ${col.name}`}
                        title="Hapus collection"
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-[#29242A]/60 dark:text-[#F7F3EF]/60 hover:bg-[#783B4B]/10 dark:hover:bg-[#783B4B]/35 hover:text-[#783B4B] dark:hover:text-[#F7F3EF] transition-colors"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>

                      <Link
                        to={`/organization/collections/${col.id}`}
                        aria-label={`Buka isi collection ${col.name}`}
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-[#29242A]/45 dark:text-[#F7F3EF]/50 hover:bg-[#29242A]/6 dark:hover:bg-[#F7F3EF]/10 hover:text-[#29242A] dark:hover:text-[#F7F3EF] transition-colors"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      <CollectionFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitModal}
        initialCollection={editingCollection}
      />

      <Modal
        open={Boolean(collectionToDelete)}
        onClose={() => !deleting && setCollectionToDelete(null)}
        title="Hapus Collection?"
        description={
          collectionToDelete
            ? `Collection "${collectionToDelete.name}" akan dihapus. Seluruh catatan di dalamnya tetap tersimpan aman di menu Notes tanpa terhapus.`
            : undefined
        }
      >
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <Button
            variant="outline"
            onClick={() => setCollectionToDelete(null)}
            disabled={deleting}
          >
            Batal
          </Button>
          <Button variant="primary" loading={deleting} onClick={handleConfirmDelete}>
            Hapus Collection
          </Button>
        </div>
      </Modal>
    </OrganizationLayout>
  );
}
