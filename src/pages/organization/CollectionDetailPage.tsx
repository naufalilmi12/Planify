import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ChevronRight,
  FolderInput,
  FolderOpen,
  Pencil,
  Pin,
  Plus,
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
import { deleteCollection, updateCollection } from '@/src/services/collectionService';
import { assignNoteToCollection } from '@/src/services/noteService';
import type { CollectionFormValues, Note } from '@/src/types/organization';
import { formatRelativeOrShortTimestamp, getNoteSnippet } from '@/src/utils/organization';

export function CollectionDetailPage() {
  const { collectionId } = useParams<{ collectionId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { collections, notes, organizationLoading } = useWorkspaceData();
  const { showToast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [addExistingOpen, setAddExistingOpen] = useState(false);
  const [assigningNoteId, setAssigningNoteId] = useState<string | null>(null);
  const [movingNoteId, setMovingNoteId] = useState<string | null>(null);

  const collection = useMemo(
    () => collections.find((c) => c.id === collectionId) ?? null,
    [collections, collectionId]
  );

  const collectionNotes = useMemo(
    () => notes.filter((n) => n.collectionId === collectionId),
    [notes, collectionId]
  );

  const otherNotes = useMemo(
    () => notes.filter((n) => n.collectionId !== collectionId),
    [notes, collectionId]
  );

  const collectionMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of collections) {
      map.set(c.id, c.name);
    }
    return map;
  }, [collections]);

  const handleUpdateCollection = async (values: CollectionFormValues) => {
    if (!user || !collection) return;
    try {
      await updateCollection(user.uid, collection.id, values);
      showToast({
        type: 'success',
        title: 'Collection diperbarui',
        description: values.name.trim(),
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menyimpan collection',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
      throw error;
    }
  };

  const handleDeleteCollection = async () => {
    if (!user || !collection) return;
    setDeleting(true);
    try {
      await deleteCollection(user.uid, collection.id, notes);
      showToast({
        type: 'info',
        title: 'Collection dihapus',
        description: `"${collection.name}" dihapus.`,
      });
      navigate('/organization/collections', { replace: true });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menghapus collection',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
      setDeleting(false);
    }
  };

  const handleMoveNote = async (note: Note, targetCollectionId: string) => {
    if (!user || movingNoteId === note.id) return;
    setMovingNoteId(note.id);
    try {
      await assignNoteToCollection(user.uid, note.id, targetCollectionId);
      const targetName = targetCollectionId
        ? collectionMap.get(targetCollectionId) || 'Collection lain'
        : 'Tanpa Collection';
      showToast({
        type: 'success',
        title: 'Catatan dipindahkan',
        description: `"${note.title}" dipindahkan ke ${targetName}.`,
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal memindahkan catatan',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setMovingNoteId(null);
    }
  };

  const handleAddExistingNote = async (note: Note) => {
    if (!user || !collection || assigningNoteId === note.id) return;
    setAssigningNoteId(note.id);
    try {
      await assignNoteToCollection(user.uid, note.id, collection.id);
      showToast({
        type: 'success',
        title: 'Catatan ditambahkan ke collection',
        description: `"${note.title}" sekarang ada di ${collection.name}.`,
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menambahkan catatan',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setAssigningNoteId(null);
    }
  };

  if (organizationLoading) {
    return (
      <OrganizationLayout>
        <div className="space-y-4">
          <SkeletonBlock className="h-28 w-full" />
          <SkeletonBlock className="h-48 w-full" />
        </div>
      </OrganizationLayout>
    );
  }

  if (!collection) {
    return (
      <OrganizationLayout>
        <div className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-8 text-center space-y-4">
          <p className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">Collection tidak ditemukan</p>
          <p className="text-sm text-[#29242A]/65 dark:text-[#F7F3EF]/70">
            Collection mungkin sudah dihapus atau tautan tidak valid.
          </p>
          <Link to="/organization/collections">
            <Button variant="primary">Kembali ke Collections</Button>
          </Link>
        </div>
      </OrganizationLayout>
    );
  }

  return (
    <OrganizationLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/organization/collections"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#29242A]/75 dark:text-[#F7F3EF]/75 hover:text-[#783B4B] dark:hover:text-[#F7F3EF] transition-colors min-h-[40px]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali ke Collections</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
              Edit Collection
            </Button>
            <Button variant="ghost" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="h-4 w-4 inline mr-1.5 text-[#783B4B] dark:text-[#F7F3EF]" aria-hidden="true" />
              <span className="text-[#783B4B] dark:text-[#F7F3EF]">Hapus</span>
            </Button>
          </div>
        </div>

        {/* Unboxed Collection Header + Actions */}
        <div className="border-b border-[#29242A]/12 dark:border-[#F7F3EF]/14 pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs text-[#783B4B] dark:text-[#F7F3EF]/85 font-semibold tabular-nums">
              <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{collectionNotes.length} catatan di dalam collection ini</span>
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF]">
              {collection.name}
            </h2>
            {collection.description && (
              <p className="text-sm text-[#29242A]/70 dark:text-[#F7F3EF]/70 leading-relaxed">
                {collection.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              variant="outline"
              onClick={() => setAddExistingOpen(true)}
              disabled={otherNotes.length === 0}
            >
              <FolderInput className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
              Pilih Catatan yang Ada
            </Button>
            <Button
              variant="primary"
              onClick={() => navigate(`/organization/notes/new?collectionId=${collection.id}`)}
            >
              <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
              Catatan Baru di Sini
            </Button>
          </div>
        </div>

        {/* Collection Notes List */}
        {collectionNotes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#29242A]/20 dark:border-[#F7F3EF]/20 bg-white dark:bg-[#322C33] p-10 text-center space-y-4">
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                Collection ini belum berisi catatan
              </h3>
              <p className="text-sm text-[#29242A]/65 dark:text-[#F7F3EF]/70 leading-relaxed">
                Tambahkan catatan baru langsung ke collection ini atau pindahkan catatan yang sudah
                ada dari menu Notes.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2.5">
              {otherNotes.length > 0 && (
                <Button variant="outline" onClick={() => setAddExistingOpen(true)}>
                  Tambahkan Catatan yang Ada
                </Button>
              )}
              <Button
                variant="primary"
                onClick={() => navigate(`/organization/notes/new?collectionId=${collection.id}`)}
              >
                <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
                Buat Catatan di Collection Ini
              </Button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12 overflow-hidden">
            <AnimatePresence initial={false}>
              {collectionNotes.map((note) => (
                <motion.div
                  key={note.id}
                  layout={!prefersReducedMotion}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-4 sm:px-6 py-4 hover:bg-[#F7F3EF]/60 dark:hover:bg-[#231E24] transition-colors"
                >
                  <Link
                    to={`/organization/notes/${note.id}`}
                    className="min-w-0 flex-1 space-y-1 focus-visible:outline-none"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/62">
                      {note.pinned && (
                        <>
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#783B4B]/10 dark:bg-[#783B4B]/40 px-1.5 py-0.5 font-semibold text-[#783B4B] dark:text-[#F7F3EF]">
                            <Pin className="h-3 w-3" aria-hidden="true" />
                            Disematkan
                          </span>
                          <span aria-hidden="true" className="text-[#29242A]/30 dark:text-[#F7F3EF]/30">
                            ·
                          </span>
                        </>
                      )}
                      <span className="font-medium text-[#783B4B] dark:text-[#F7F3EF]">{note.category}</span>
                      <span aria-hidden="true" className="text-[#29242A]/30 dark:text-[#F7F3EF]/30">
                        ·
                      </span>
                      <span className="tabular-nums">
                        {formatRelativeOrShortTimestamp(note.updatedAt ?? note.createdAt)}
                      </span>
                    </div>

                    <h3 className="text-base font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF] hover:text-[#783B4B] dark:hover:text-[#F7F3EF]/85 transition-colors truncate">
                      {note.title}
                    </h3>

                    <p className="text-sm text-[#29242A]/68 dark:text-[#F7F3EF]/68 line-clamp-2 leading-relaxed">
                      {getNoteSnippet(note.content)}
                    </p>
                  </Link>

                  <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                    <select
                      value={note.collectionId}
                      disabled={movingNoteId === note.id}
                      onChange={(e) => handleMoveNote(note, e.target.value)}
                      aria-label={`Pindahkan catatan ${note.title} ke collection lain`}
                      className="min-h-[40px] rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3 py-1.5 text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none"
                    >
                      <option value="">Keluarkan dari Collection</option>
                      {collections.map((col) => (
                        <option key={col.id} value={col.id}>
                          {col.name}
                        </option>
                      ))}
                    </select>

                    <Link
                      to={`/organization/notes/${note.id}`}
                      aria-label={`Buka catatan ${note.title}`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-[#29242A]/50 dark:text-[#F7F3EF]/55 hover:bg-[#29242A]/6 dark:hover:bg-[#F7F3EF]/10 hover:text-[#29242A] dark:hover:text-[#F7F3EF] transition-colors"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Add Existing Notes to Collection Modal */}
      <Modal
        open={addExistingOpen}
        onClose={() => setAddExistingOpen(false)}
        size="lg"
        title={`Tambahkan Catatan ke "${collection.name}"`}
        description="Pilih catatan yang belum memiliki collection atau pindahkan dari collection lain."
      >
        <div className="space-y-3">
          {otherNotes.length === 0 ? (
            <p className="text-sm text-[#29242A]/65 dark:text-[#F7F3EF]/65 py-4 text-center">
              Seluruh catatan Anda sudah berada di dalam collection ini.
            </p>
          ) : (
            <div className="max-h-80 overflow-y-auto divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12 border border-[#29242A]/12 dark:border-[#F7F3EF]/14 rounded-xl">
              {otherNotes.map((note) => {
                const currentColName = note.collectionId
                  ? collectionMap.get(note.collectionId)
                  : undefined;

                return (
                  <div
                    key={note.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 bg-white dark:bg-[#221D23]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#29242A] dark:text-[#F7F3EF] truncate">{note.title}</p>
                      <p className="text-xs text-[#29242A]/60 dark:text-[#F7F3EF]/60 truncate">
                        {note.category}
                        {currentColName ? ` · Saat ini di ${currentColName}` : ' · Tanpa Collection'}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      loading={assigningNoteId === note.id}
                      onClick={() => handleAddExistingNote(note)}
                    >
                      Masukkan
                    </Button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button variant="primary" onClick={() => setAddExistingOpen(false)}>
              Selesai
            </Button>
          </div>
        </div>
      </Modal>

      <CollectionFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdateCollection}
        initialCollection={collection}
      />

      <Modal
        open={deleteOpen}
        onClose={() => !deleting && setDeleteOpen(false)}
        title="Hapus Collection?"
        description={`Collection "${collection.name}" akan dihapus. Catatan di dalamnya tetap tersimpan di menu Notes.`}
      >
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <Button
            variant="outline"
            onClick={() => setDeleteOpen(false)}
            disabled={deleting}
          >
            Batal
          </Button>
          <Button variant="primary" loading={deleting} onClick={handleDeleteCollection}>
            Hapus Collection
          </Button>
        </div>
      </Modal>
    </OrganizationLayout>
  );
}
