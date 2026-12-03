import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ChevronRight,
  FolderInput,
  Pin,
  Plus,
  Search,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { OrganizationLayout } from '@/src/components/organization/OrganizationLayout';
import { SkeletonBlock } from '@/src/components/feedback/Skeleton';
import { Button } from '@/src/components/ui/Button';
import { Modal } from '@/src/components/ui/Modal';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import {
  assignNoteToCollection,
  deleteNote,
  toggleNotePin,
} from '@/src/services/noteService';
import type { Note } from '@/src/types/organization';
import {
  formatRelativeOrShortTimestamp,
  getNoteSnippet,
  NOTE_CATEGORIES,
} from '@/src/utils/organization';

export function NotesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { notes, collections, organizationLoading, dataError } = useWorkspaceData();
  const { showToast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCollectionFilter, setSelectedCollectionFilter] = useState<string>('all');
  const [pinnedOnly, setPinnedOnly] = useState(false);

  const [togglingPinId, setTogglingPinId] = useState<string | null>(null);
  const [noteToDelete, setNoteToDelete] = useState<Note | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [moveTargetNote, setMoveTargetNote] = useState<Note | null>(null);
  const [moveCollectionId, setMoveCollectionId] = useState('');
  const [moving, setMoving] = useState(false);

  const collectionMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of collections) {
      map.set(c.id, c.name);
    }
    return map;
  }, [collections]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>(NOTE_CATEGORIES);
    for (const n of notes) {
      if (n.category.trim()) set.add(n.category.trim());
    }
    return Array.from(set);
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((note) => {
      if (pinnedOnly && !note.pinned) return false;
      if (selectedCategory !== 'all' && note.category !== selectedCategory) return false;
      if (selectedCollectionFilter === 'none' && note.collectionId !== '') return false;
      if (
        selectedCollectionFilter !== 'all' &&
        selectedCollectionFilter !== 'none' &&
        note.collectionId !== selectedCollectionFilter
      ) {
        return false;
      }
      if (q) {
        const inTitle = note.title.toLowerCase().includes(q);
        const inContent = note.content.toLowerCase().includes(q);
        if (!inTitle && !inContent) return false;
      }
      return true;
    });
  }, [notes, pinnedOnly, selectedCategory, selectedCollectionFilter, searchQuery]);

  const pinnedNotes = useMemo(
    () => filteredNotes.filter((n) => n.pinned),
    [filteredNotes]
  );
  const regularNotes = useMemo(
    () => filteredNotes.filter((n) => !n.pinned),
    [filteredNotes]
  );

  const pinnedTotalCount = useMemo(() => notes.filter((n) => n.pinned).length, [notes]);

  const handleTogglePin = async (note: Note) => {
    if (!user || togglingPinId === note.id) return;
    setTogglingPinId(note.id);
    try {
      await toggleNotePin(user.uid, note);
      showToast({
        type: 'success',
        title: note.pinned ? 'Sematkan dilepas' : 'Catatan disematkan',
        description: note.title,
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal memperbarui pin catatan',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setTogglingPinId(null);
    }
  };

  const openMoveModal = (note: Note) => {
    setMoveTargetNote(note);
    setMoveCollectionId(note.collectionId || '');
  };

  const handleMoveCollection = async () => {
    if (!user || !moveTargetNote) return;
    setMoving(true);
    try {
      await assignNoteToCollection(user.uid, moveTargetNote.id, moveCollectionId);
      const targetName = moveCollectionId
        ? collectionMap.get(moveCollectionId) || 'Collection'
        : 'Tanpa Collection';
      showToast({
        type: 'success',
        title: 'Collection catatan diperbarui',
        description: `"${moveTargetNote.title}" dipindahkan ke ${targetName}.`,
      });
      setMoveTargetNote(null);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal memindahkan catatan',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setMoving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !noteToDelete) return;
    setDeleting(true);
    try {
      await deleteNote(user.uid, noteToDelete.id);
      showToast({
        type: 'info',
        title: 'Catatan dihapus',
        description: `"${noteToDelete.title}" telah dihapus.`,
      });
      setNoteToDelete(null);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menghapus catatan',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedCategory !== 'all' ||
    selectedCollectionFilter !== 'all' ||
    pinnedOnly;

  const renderNoteRow = (note: Note) => {
    const collectionName = note.collectionId ? collectionMap.get(note.collectionId) : undefined;
    const dateLabel = formatRelativeOrShortTimestamp(note.updatedAt ?? note.createdAt);

    return (
      <motion.div
        key={note.id}
        layout={!prefersReducedMotion}
        initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-5 py-4 hover:bg-[#F7F3EF]/60 dark:hover:bg-[#231E24] transition-colors"
      >
        <Link
          to={`/organization/notes/${note.id}`}
          className="min-w-0 flex-1 space-y-1.5 focus-visible:outline-none"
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
            {collectionName && (
              <>
                <span aria-hidden="true" className="text-[#29242A]/30 dark:text-[#F7F3EF]/30">
                  ·
                </span>
                <span className="text-[#29242A]/75 dark:text-[#F7F3EF]/75 truncate max-w-[180px]">{collectionName}</span>
              </>
            )}
            <span aria-hidden="true" className="text-[#29242A]/30 dark:text-[#F7F3EF]/30">
              ·
            </span>
            <span className="tabular-nums">{dateLabel}</span>
          </div>

          <h3 className="text-base font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF] group-hover:text-[#783B4B] dark:group-hover:text-[#F7F3EF]/85 transition-colors truncate">
            {note.title}
          </h3>

          <p className="text-sm text-[#29242A]/68 dark:text-[#F7F3EF]/68 line-clamp-2 leading-relaxed">
            {getNoteSnippet(note.content)}
          </p>
        </Link>

        <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
          <button
            type="button"
            disabled={togglingPinId === note.id}
            onClick={() => handleTogglePin(note)}
            aria-label={note.pinned ? `Lepas sematan ${note.title}` : `Sematkan ${note.title}`}
            title={note.pinned ? 'Lepas sematan' : 'Sematkan catatan'}
            className={[
              'flex h-10 w-10 items-center justify-center rounded-xl transition-colors',
              note.pinned
                ? 'bg-[#783B4B]/12 dark:bg-[#783B4B] text-[#783B4B] dark:text-[#F7F3EF] hover:bg-[#783B4B]/20 dark:hover:bg-[#66313F]'
                : 'text-[#29242A]/55 dark:text-[#F7F3EF]/60 hover:bg-[#29242A]/6 dark:hover:bg-[#F7F3EF]/10 hover:text-[#29242A] dark:hover:text-[#F7F3EF]',
            ].join(' ')}
          >
            <Pin className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => openMoveModal(note)}
            aria-label={`Pindahkan collection untuk ${note.title}`}
            title="Atur / Pindah Collection"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#29242A]/55 dark:text-[#F7F3EF]/60 hover:bg-[#29242A]/6 dark:hover:bg-[#F7F3EF]/10 hover:text-[#29242A] dark:hover:text-[#F7F3EF] transition-colors"
          >
            <FolderInput className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setNoteToDelete(note)}
            aria-label={`Hapus catatan ${note.title}`}
            title="Hapus catatan"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#29242A]/55 dark:text-[#F7F3EF]/60 hover:bg-[#783B4B]/10 dark:hover:bg-[#783B4B]/35 hover:text-[#783B4B] dark:hover:text-[#F7F3EF] transition-colors"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>

          <Link
            to={`/organization/notes/${note.id}`}
            aria-label={`Buka detail ${note.title}`}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#29242A]/45 dark:text-[#F7F3EF]/50 hover:bg-[#29242A]/6 dark:hover:bg-[#F7F3EF]/10 hover:text-[#29242A] dark:hover:text-[#F7F3EF] transition-colors"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </motion.div>
    );
  };

  return (
    <OrganizationLayout
      actionLabel="Catatan Baru"
      onAction={() => navigate('/organization/notes/new')}
    >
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

        {/* Unboxed editorial summary & filter controls */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-3 text-sm">
            <div className="flex flex-wrap items-center gap-4 tabular-nums">
              <span>
                <strong className="font-semibold text-[#29242A] dark:text-[#F7F3EF]">{notes.length}</strong>{' '}
                <span className="text-[#29242A]/65 dark:text-[#F7F3EF]/65">total catatan</span>
              </span>
              <span aria-hidden="true" className="text-[#29242A]/25 dark:text-[#F7F3EF]/25">
                ·
              </span>
              <span>
                <strong className="font-semibold text-[#783B4B] dark:text-[#F7F3EF]">{pinnedTotalCount}</strong>{' '}
                <span className="text-[#29242A]/65 dark:text-[#F7F3EF]/65">disematkan</span>
              </span>
              <span aria-hidden="true" className="text-[#29242A]/25 dark:text-[#F7F3EF]/25">
                ·
              </span>
              <span className="text-xs text-[#29242A]/58 dark:text-[#F7F3EF]/58">Diurutkan terbaru</span>
            </div>

            <div className="inline-flex rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/16 bg-white dark:bg-[#322C33] p-0.5">
              <button
                type="button"
                onClick={() => setPinnedOnly(false)}
                className={[
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                  !pinnedOnly
                    ? 'bg-[#29242A] dark:bg-[#783B4B] text-[#F7F3EF]'
                    : 'text-[#29242A]/70 dark:text-[#F7F3EF]/70 hover:text-[#29242A] dark:hover:text-[#F7F3EF]',
                ].join(' ')}
              >
                Semua
              </button>
              <button
                type="button"
                onClick={() => setPinnedOnly(true)}
                className={[
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                  pinnedOnly
                    ? 'bg-[#783B4B] text-[#F7F3EF]'
                    : 'text-[#29242A]/70 dark:text-[#F7F3EF]/70 hover:text-[#29242A] dark:hover:text-[#F7F3EF]',
                ].join(' ')}
              >
                Tersemat
              </button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1">
              <Search
                className="h-4 w-4 text-[#29242A]/45 dark:text-[#F7F3EF]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul atau isi catatan..."
                aria-label="Cari catatan"
                className="w-full min-h-[44px] rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] pl-10 pr-4 py-2 text-sm text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/42 dark:placeholder:text-[#F7F3EF]/42 focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/15"
              />
            </div>

            <select
              value={selectedCollectionFilter}
              onChange={(e) => setSelectedCollectionFilter(e.target.value)}
              aria-label="Filter berdasarkan collection"
              className="min-h-[44px] rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3.5 py-2 text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/15"
            >
              <option value="all">Semua Collection</option>
              <option value="none">Tanpa Collection</option>
              {collections.map((col) => (
                <option key={col.id} value={col.id}>
                  {col.name}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <Button
                variant="outline"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setSelectedCollectionFilter('all');
                  setPinnedOnly(false);
                }}
              >
                Reset Filter
              </Button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={[
                'rounded-xl px-3.5 py-2 min-h-[40px] text-xs font-medium border whitespace-nowrap shrink-0 transition-colors',
                selectedCategory === 'all'
                  ? 'bg-[#29242A] dark:bg-[#783B4B] text-[#F7F3EF] border-[#29242A] dark:border-[#783B4B]'
                  : 'bg-white dark:bg-[#322C33] text-[#29242A]/75 dark:text-[#F7F3EF]/75 border-[#29242A]/12 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/28 dark:hover:border-[#F7F3EF]/30',
              ].join(' ')}
            >
              Semua Kategori
            </button>
            {availableCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={[
                  'rounded-xl px-3.5 py-2 min-h-[40px] text-xs font-medium border whitespace-nowrap shrink-0 transition-colors',
                  selectedCategory === cat
                    ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B]'
                    : 'bg-white dark:bg-[#322C33] text-[#29242A]/75 dark:text-[#F7F3EF]/75 border-[#29242A]/12 dark:border-[#F7F3EF]/14 hover:border-[#29242A]/28 dark:hover:border-[#F7F3EF]/30',
                ].join(' ')}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Notes Content */}
        {organizationLoading ? (
          <div className="space-y-3">
            <SkeletonBlock className="h-24 w-full" />
            <SkeletonBlock className="h-24 w-full" />
            <SkeletonBlock className="h-24 w-full" />
          </div>
        ) : notes.length === 0 ? (
          <div className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-10 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#783B4B]/10 dark:bg-[#783B4B]/35 text-[#783B4B] dark:text-[#F7F3EF]">
              <StickyNote className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">
                Belum ada catatan pribadi
              </h2>
              <p className="text-sm text-[#29242A]/65 dark:text-[#F7F3EF]/70 leading-relaxed">
                Simpan ide, ringkasan bacaan, atau referensi penting Anda secara terstruktur dan
                kelompokkan ke dalam collection pribadi.
              </p>
            </div>
            <Button variant="primary" onClick={() => navigate('/organization/notes/new')}>
              <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
              Buat Catatan Pertama
            </Button>
          </div>
        ) : filteredNotes.length === 0 ? (
          <div className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-8 text-center space-y-3">
            <p className="text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]">
              Tidak ada catatan yang cocok dengan pencarian atau filter Anda
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
                setSelectedCollectionFilter('all');
                setPinnedOnly(false);
              }}
            >
              Tampilkan Semua Catatan
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {pinnedNotes.length > 0 && (
              <section aria-label="Catatan tersemat" className="space-y-2.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#783B4B] dark:text-[#F7F3EF]/85 px-1">
                  Catatan Tersemat ({pinnedNotes.length})
                </h2>
                <div className="rounded-2xl border border-[#783B4B]/25 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#322C33] divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12 overflow-hidden">
                  <AnimatePresence initial={false}>
                    {pinnedNotes.map(renderNoteRow)}
                  </AnimatePresence>
                </div>
              </section>
            )}

            {regularNotes.length > 0 && (
              <section aria-label="Daftar catatan terbaru" className="space-y-2.5">
                {pinnedNotes.length > 0 && (
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#29242A]/55 dark:text-[#F7F3EF]/60 px-1">
                    Catatan Lainnya ({regularNotes.length})
                  </h2>
                )}
                <div className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] divide-y divide-[#29242A]/10 dark:divide-[#F7F3EF]/12 overflow-hidden">
                  <AnimatePresence initial={false}>
                    {regularNotes.map(renderNoteRow)}
                  </AnimatePresence>
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      {/* Move to Collection Modal */}
      <Modal
        open={Boolean(moveTargetNote)}
        onClose={() => !moving && setMoveTargetNote(null)}
        title="Pindahkan ke Collection"
        description={
          moveTargetNote
            ? `Pilih collection tujuan untuk catatan "${moveTargetNote.title}".`
            : undefined
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="move-note-collection-select"
              className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]"
            >
              Collection Tujuan
            </label>
            <select
              id="move-note-collection-select"
              value={moveCollectionId}
              onChange={(e) => setMoveCollectionId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#29242A]/18 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3.5 py-2 text-sm text-[#29242A] dark:text-[#F7F3EF] focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/15"
            >
              <option value="">Tanpa Collection</option>
              {collections.map((col) => (
                <option key={col.id} value={col.id}>
                  {col.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
            <Button
              variant="outline"
              onClick={() => setMoveTargetNote(null)}
              disabled={moving}
            >
              Batal
            </Button>
            <Button variant="primary" loading={moving} onClick={handleMoveCollection}>
              Simpan Perubahan
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Note Confirmation Modal */}
      <Modal
        open={Boolean(noteToDelete)}
        onClose={() => !deleting && setNoteToDelete(null)}
        title="Hapus Catatan?"
        description={
          noteToDelete
            ? `Catatan "${noteToDelete.title}" akan dihapus secara permanen dari akun Anda.`
            : undefined
        }
      >
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <Button
            variant="outline"
            onClick={() => setNoteToDelete(null)}
            disabled={deleting}
          >
            Batal
          </Button>
          <Button variant="primary" loading={deleting} onClick={handleConfirmDelete}>
            Hapus Catatan
          </Button>
        </div>
      </Modal>
    </OrganizationLayout>
  );
}
