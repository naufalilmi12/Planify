import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  Bold,
  CheckCircle2,
  Eye,
  Heading2,
  Italic,
  List,
  Pencil,
  Pin,
  Quote,
  Save,
  Trash2,
} from 'lucide-react';
import { OrganizationLayout } from '@/src/components/organization/OrganizationLayout';
import { JournalContentRenderer } from '@/src/components/growth/JournalContentRenderer';
import { SkeletonBlock } from '@/src/components/feedback/Skeleton';
import { Button } from '@/src/components/ui/Button';
import { Modal } from '@/src/components/ui/Modal';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import {
  assignNoteToCollection,
  createNote,
  deleteNote,
  toggleNotePin,
  updateNote,
} from '@/src/services/noteService';
import { getUserFriendlyErrorMessage } from '@/src/utils/firestoreError';
import { formatRelativeOrShortTimestamp, NOTE_CATEGORIES } from '@/src/utils/organization';
import {
  VALIDATION_LIMITS,
  validateNoteCategory,
  validateNoteContent,
  validateNoteTitle,
} from '@/src/utils/validation';

export function NoteDetailPage() {
  const { noteId } = useParams<{ noteId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { notes, collections, organizationLoading } = useWorkspaceData();
  const { showToast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const isCreateMode = !noteId || noteId === 'new';
  const presetCollectionId = searchParams.get('collectionId') ?? '';

  const existingNote = useMemo(
    () => (isCreateMode ? null : notes.find((n) => n.id === noteId) ?? null),
    [isCreateMode, notes, noteId]
  );

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [mode, setMode] = useState<'read' | 'edit'>(isCreateMode ? 'edit' : 'read');
  const [editorTab, setEditorTab] = useState<'write' | 'preview'>('write');

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<string>('Umum');
  const [collectionId, setCollectionId] = useState('');
  const [pinned, setPinned] = useState(false);

  const [titleError, setTitleError] = useState<string | null>(null);
  const [contentError, setContentError] = useState<string | null>(null);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [togglingPin, setTogglingPin] = useState(false);

  useEffect(() => {
    if (isCreateMode) {
      setMode('edit');
      setEditorTab('write');
      setTitle('');
      setContent('');
      setCategory('Umum');
      setCollectionId(
        collections.some((c) => c.id === presetCollectionId) ? presetCollectionId : ''
      );
      setPinned(false);
      setTitleError(null);
      setContentError(null);
      setCategoryError(null);
      setSubmitError(null);
      return;
    }

    if (existingNote) {
      setTitle(existingNote.title);
      setContent(existingNote.content);
      setCategory(existingNote.category);
      setCollectionId(existingNote.collectionId);
      setPinned(existingNote.pinned);
    }
  }, [isCreateMode, existingNote, presetCollectionId, collections]);

  const applyFormat = (type: 'bold' | 'italic' | 'heading' | 'list' | 'quote') => {
    const el = textareaRef.current;
    if (!el) return;

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end);
    const before = content.slice(0, start);
    const after = content.slice(end);

    let replacement = '';
    let cursorOffset = 0;

    if (type === 'bold') {
      const inner = selected || 'teks tebal';
      replacement = `**${inner}**`;
      cursorOffset = selected ? replacement.length : 2;
    } else if (type === 'italic') {
      const inner = selected || 'teks miring';
      replacement = `*${inner}*`;
      cursorOffset = selected ? replacement.length : 1;
    } else if (type === 'heading') {
      const prefix = before.length > 0 && !before.endsWith('\n') ? '\n' : '';
      const inner = selected || 'Subjudul Catatan';
      replacement = `${prefix}## ${inner}`;
      cursorOffset = replacement.length;
    } else if (type === 'list') {
      const prefix = before.length > 0 && !before.endsWith('\n') ? '\n' : '';
      const inner = selected || 'Poin catatan';
      replacement = `${prefix}- ${inner}`;
      cursorOffset = replacement.length;
    } else {
      const prefix = before.length > 0 && !before.endsWith('\n') ? '\n' : '';
      const inner = selected || 'Kutipan penting';
      replacement = `${prefix}> ${inner}`;
      cursorOffset = replacement.length;
    }

    setContent(`${before}${replacement}${after}`);
    if (contentError) setContentError(null);

    requestAnimationFrame(() => {
      el.focus();
      const nextPos = start + cursorOffset;
      el.setSelectionRange(nextPos, nextPos);
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const tErr = validateNoteTitle(title);
    const cErr = validateNoteContent(content);
    const catErr = validateNoteCategory(category);
    setTitleError(tErr);
    setContentError(cErr);
    setCategoryError(catErr);
    if (tErr || cErr || catErr) return;

    setSaving(true);
    setSubmitError(null);

    try {
      if (isCreateMode) {
        const createdId = await createNote(user.uid, {
          title,
          content,
          category,
          collectionId,
          pinned,
        });
        showToast({
          type: 'success',
          title: 'Catatan dibuat',
          description: `"${title.trim()}" tersimpan ke akun Anda.`,
        });
        navigate(`/organization/notes/${createdId}`, { replace: true });
      } else if (existingNote) {
        await updateNote(user.uid, existingNote.id, {
          title,
          content,
          category,
          collectionId,
          pinned,
        });
        setSavedBanner('Perubahan catatan tersimpan aman.');
        setMode('read');
        showToast({
          type: 'success',
          title: 'Catatan diperbarui',
          description: title.trim(),
        });
        setTimeout(() => setSavedBanner(null), 4000);
      }
    } catch (error) {
      const msg = getUserFriendlyErrorMessage(error, 'Gagal menyimpan catatan.');
      setSubmitError(msg);
      showToast({
        type: 'error',
        title: 'Gagal menyimpan catatan',
        description: msg,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPin = async () => {
    if (isCreateMode) {
      setPinned((p) => !p);
      return;
    }
    if (!user || !existingNote || togglingPin) return;
    setTogglingPin(true);
    try {
      await toggleNotePin(user.uid, existingNote);
      showToast({
        type: 'success',
        title: existingNote.pinned ? 'Sematkan dilepas' : 'Catatan disematkan',
        description: existingNote.title,
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal mengubah status pin',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    } finally {
      setTogglingPin(false);
    }
  };

  const handleQuickMoveCollection = async (nextCollectionId: string) => {
    if (!user || !existingNote) return;
    try {
      await assignNoteToCollection(user.uid, existingNote.id, nextCollectionId);
      const colName =
        collections.find((c) => c.id === nextCollectionId)?.name ?? 'Tanpa Collection';
      showToast({
        type: 'success',
        title: 'Collection diperbarui',
        description: `Dipindahkan ke ${colName}.`,
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal memindahkan collection',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
    }
  };

  const handleDelete = async () => {
    if (!user || !existingNote) return;
    setDeleting(true);
    try {
      await deleteNote(user.uid, existingNote.id);
      showToast({
        type: 'info',
        title: 'Catatan dihapus',
        description: existingNote.title,
      });
      navigate('/organization/notes', { replace: true });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal menghapus catatan',
        description: error instanceof Error ? error.message : 'Coba lagi.',
      });
      setDeleting(false);
    }
  };

  if (!isCreateMode && organizationLoading) {
    return (
      <OrganizationLayout>
        <div className="space-y-4">
          <SkeletonBlock className="h-12 w-48" />
          <SkeletonBlock className="h-80 w-full" />
        </div>
      </OrganizationLayout>
    );
  }

  if (!isCreateMode && !existingNote) {
    return (
      <OrganizationLayout>
        <div className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-8 text-center space-y-4">
          <p className="text-base font-semibold text-[#29242A] dark:text-[#F7F3EF]">Catatan tidak ditemukan</p>
          <p className="text-sm text-[#29242A]/65 dark:text-[#F7F3EF]/70">
            Catatan mungkin sudah dihapus atau tautan tidak tersedia.
          </p>
          <Link to="/organization/notes">
            <Button variant="primary">Kembali ke Notes</Button>
          </Link>
        </div>
      </OrganizationLayout>
    );
  }

  const currentCollectionName = existingNote?.collectionId
    ? collections.find((c) => c.id === existingNote.collectionId)?.name
    : undefined;

  return (
    <OrganizationLayout>
      <div className="space-y-5 max-w-4xl">
        {/* Top Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/organization/notes"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#29242A]/75 dark:text-[#F7F3EF]/75 hover:text-[#783B4B] dark:hover:text-[#F7F3EF] transition-colors min-h-[40px]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali ke Notes</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={togglingPin}
              onClick={handleQuickPin}
              className={[
                'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 min-h-[42px] text-xs font-medium border transition-colors',
                (isCreateMode ? pinned : existingNote?.pinned)
                  ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B]'
                  : 'bg-white dark:bg-[#322C33] text-[#29242A]/78 dark:text-[#F7F3EF]/85 border-[#29242A]/14 dark:border-[#F7F3EF]/16 hover:border-[#29242A]/30 dark:hover:border-[#F7F3EF]/35',
              ].join(' ')}
            >
              <Pin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{(isCreateMode ? pinned : existingNote?.pinned) ? 'Disematkan' : 'Sematkan'}</span>
            </button>

            {!isCreateMode && existingNote && (
              <>
                <Button
                  variant={mode === 'edit' ? 'primary' : 'outline'}
                  onClick={() => {
                    if (mode === 'read') {
                      setMode('edit');
                      setEditorTab('write');
                    } else {
                      setTitle(existingNote.title);
                      setContent(existingNote.content);
                      setCategory(existingNote.category);
                      setCollectionId(existingNote.collectionId);
                      setPinned(existingNote.pinned);
                      setMode('read');
                    }
                  }}
                >
                  {mode === 'edit' ? (
                    <>
                      <Eye className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
                      Mode Baca
                    </>
                  ) : (
                    <>
                      <Pencil className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
                      Edit Catatan
                    </>
                  )}
                </Button>

                <Button variant="ghost" onClick={() => setDeleteOpen(true)}>
                  <Trash2 className="h-4 w-4 inline mr-1.5 text-[#783B4B] dark:text-[#F7F3EF]" aria-hidden="true" />
                  <span className="text-[#783B4B] dark:text-[#F7F3EF]">Hapus</span>
                </Button>
              </>
            )}
          </div>
        </div>

        <AnimatePresence>
          {savedBanner && (
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
              className="flex items-center gap-2 rounded-xl border border-[#783B4B]/25 dark:border-[#F7F3EF]/20 bg-[#783B4B]/8 dark:bg-[#783B4B]/28 px-4 py-3 text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{savedBanner}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Editorial Paper Sheet */}
        {mode === 'read' && existingNote ? (
          <article className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-6 sm:p-8 space-y-6">
            <header className="space-y-3 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 pb-5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#29242A]/62 dark:text-[#F7F3EF]/62">
                <span className="font-semibold text-[#783B4B] dark:text-[#F7F3EF]">{existingNote.category}</span>
                <span aria-hidden="true" className="text-[#29242A]/30 dark:text-[#F7F3EF]/30">
                  ·
                </span>
                {currentCollectionName && existingNote.collectionId ? (
                  <>
                    <Link
                      to={`/organization/collections/${existingNote.collectionId}`}
                      className="font-medium text-[#29242A] dark:text-[#F7F3EF] hover:text-[#783B4B] dark:hover:text-[#F7F3EF]/80 underline underline-offset-4"
                    >
                      {currentCollectionName}
                    </Link>
                    <span aria-hidden="true" className="text-[#29242A]/30 dark:text-[#F7F3EF]/30">
                      ·
                    </span>
                  </>
                ) : (
                  <>
                    <span>Tanpa Collection</span>
                    <span aria-hidden="true" className="text-[#29242A]/30 dark:text-[#F7F3EF]/30">
                      ·
                    </span>
                  </>
                )}
                <span className="tabular-nums">
                  Diperbarui {formatRelativeOrShortTimestamp(existingNote.updatedAt ?? existingNote.createdAt)}
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#29242A] dark:text-[#F7F3EF] leading-snug">
                {existingNote.title}
              </h2>
            </header>

            <div className="min-h-[180px]">
              {existingNote.content.trim() ? (
                <JournalContentRenderer content={existingNote.content} />
              ) : (
                <p className="text-sm text-[#29242A]/50 dark:text-[#F7F3EF]/50 italic">
                  Catatan ini belum memiliki isi. Klik &ldquo;Edit Catatan&rdquo; untuk mulai
                  menulis.
                </p>
              )}
            </div>

            <footer className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12 pt-5">
              <div className="flex items-center gap-2.5">
                <label
                  htmlFor="note-detail-collection-switch"
                  className="text-xs font-medium text-[#29242A]/68 dark:text-[#F7F3EF]/68 whitespace-nowrap"
                >
                  Collection:
                </label>
                <select
                  id="note-detail-collection-switch"
                  value={existingNote.collectionId}
                  onChange={(e) => handleQuickMoveCollection(e.target.value)}
                  className="min-h-[40px] rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/18 bg-[#F7F3EF]/60 dark:bg-[#221D23] px-3 py-1.5 text-xs font-medium text-[#29242A] dark:text-[#F7F3EF] focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none"
                >
                  <option value="">Tanpa Collection</option>
                  {collections.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.name}
                    </option>
                  ))}
                </select>
              </div>

              <Button
                variant="outline"
                onClick={() => {
                  setMode('edit');
                  setEditorTab('write');
                }}
              >
                <Pencil className="h-3.5 w-3.5 inline mr-1.5" aria-hidden="true" />
                Edit Isi Catatan
              </Button>
            </footer>
          </article>
        ) : (
          <form
            onSubmit={handleSave}
            className="rounded-2xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#322C33] p-6 sm:p-8 space-y-5"
          >
            <div className="space-y-1.5">
              <label htmlFor="note-title-input" className="text-xs font-medium text-[#29242A]/65 dark:text-[#F7F3EF]/70">
                Judul Catatan
              </label>
              <input
                id="note-title-input"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (titleError) setTitleError(null);
                }}
                placeholder="Judul catatan yang jelas..."
                maxLength={VALIDATION_LIMITS.NOTE_TITLE_MAX}
                autoFocus
                className="w-full min-h-[48px] rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/18 bg-[#F7F3EF]/35 dark:bg-[#221D23] px-4 py-2.5 text-lg font-semibold text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/35 dark:placeholder:text-[#F7F3EF]/40 focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:bg-white dark:focus:bg-[#221D23] focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/15"
              />
              {titleError && (
                <p role="alert" className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                  {titleError}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="note-category-input"
                  className="text-xs font-medium text-[#29242A]/65 dark:text-[#F7F3EF]/70"
                >
                  Kategori
                </label>
                <input
                  id="note-category-input"
                  list="note-category-suggestions"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    if (categoryError) setCategoryError(null);
                  }}
                  placeholder="Pilih atau ketik kategori..."
                  maxLength={VALIDATION_LIMITS.NOTE_CATEGORY_MAX}
                  className="w-full min-h-[44px] rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3.5 py-2 text-sm text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/35 dark:placeholder:text-[#F7F3EF]/40 focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/15"
                />
                <datalist id="note-category-suggestions">
                  {NOTE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
                {categoryError && (
                  <p role="alert" className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                    {categoryError}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="note-collection-select"
                  className="text-xs font-medium text-[#29242A]/65 dark:text-[#F7F3EF]/70"
                >
                  Personal Collection
                </label>
                <select
                  id="note-collection-select"
                  value={collectionId}
                  onChange={(e) => setCollectionId(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-3.5 py-2 text-sm text-[#29242A] dark:text-[#F7F3EF] focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/15"
                >
                  <option value="">Tanpa Collection</option>
                  {collections.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Formatting Toolbar + Editor */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="note-content-editor"
                  className="text-xs font-medium text-[#29242A]/65 dark:text-[#F7F3EF]/70"
                >
                  Isi Catatan
                </label>

                <div className="inline-flex rounded-xl border border-[#29242A]/14 dark:border-[#F7F3EF]/16 bg-[#F7F3EF]/60 dark:bg-[#231E24] p-0.5">
                  <button
                    type="button"
                    onClick={() => setEditorTab('write')}
                    className={[
                      'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                      editorTab === 'write'
                        ? 'bg-[#29242A] dark:bg-[#783B4B] text-[#F7F3EF]'
                        : 'text-[#29242A]/70 dark:text-[#F7F3EF]/70 hover:text-[#29242A] dark:hover:text-[#F7F3EF]',
                    ].join(' ')}
                  >
                    Tulis
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorTab('preview')}
                    className={[
                      'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                      editorTab === 'preview'
                        ? 'bg-[#29242A] dark:bg-[#783B4B] text-[#F7F3EF]'
                        : 'text-[#29242A]/70 dark:text-[#F7F3EF]/70 hover:text-[#29242A] dark:hover:text-[#F7F3EF]',
                    ].join(' ')}
                  >
                    Pratinjau
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] overflow-hidden">
                {editorTab === 'write' && (
                  <div className="flex flex-wrap items-center gap-1 border-b border-[#29242A]/10 dark:border-[#F7F3EF]/12 bg-[#F7F3EF]/60 dark:bg-[#29242A] px-3 py-1.5">
                    <button
                      type="button"
                      onClick={() => applyFormat('heading')}
                      aria-label="Sisipkan subjudul"
                      className="flex h-9 px-2.5 items-center gap-1 rounded-lg text-xs font-medium text-[#29242A]/80 dark:text-[#F7F3EF]/85 hover:bg-[#29242A]/8 dark:hover:bg-[#F7F3EF]/10"
                    >
                      <Heading2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Judul</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyFormat('bold')}
                      aria-label="Format tebal"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-[#29242A]/80 dark:text-[#F7F3EF]/85 hover:bg-[#29242A]/8 dark:hover:bg-[#F7F3EF]/10"
                    >
                      <Bold className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => applyFormat('italic')}
                      aria-label="Format miring"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-[#29242A]/80 dark:text-[#F7F3EF]/85 hover:bg-[#29242A]/8 dark:hover:bg-[#F7F3EF]/10"
                    >
                      <Italic className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => applyFormat('list')}
                      aria-label="Sisipkan daftar poin"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-[#29242A]/80 dark:text-[#F7F3EF]/85 hover:bg-[#29242A]/8 dark:hover:bg-[#F7F3EF]/10"
                    >
                      <List className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => applyFormat('quote')}
                      aria-label="Sisipkan kutipan"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-[#29242A]/80 dark:text-[#F7F3EF]/85 hover:bg-[#29242A]/8 dark:hover:bg-[#F7F3EF]/10"
                    >
                      <Quote className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {editorTab === 'write' ? (
                  <textarea
                    ref={textareaRef}
                    id="note-content-editor"
                    rows={13}
                    value={content}
                    onChange={(e) => {
                      setContent(e.target.value);
                      if (contentError) setContentError(null);
                    }}
                    placeholder="Tulis catatan, ringkasan, ide, atau referensi Anda di sini..."
                    maxLength={VALIDATION_LIMITS.NOTE_CONTENT_MAX}
                    className="w-full bg-transparent px-4 py-3.5 text-sm leading-relaxed text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/38 dark:placeholder:text-[#F7F3EF]/40 focus:outline-none resize-y"
                  />
                ) : (
                  <div className="min-h-[300px] p-5">
                    {content.trim() ? (
                      <JournalContentRenderer content={content} />
                    ) : (
                      <p className="text-sm text-[#29242A]/45 dark:text-[#F7F3EF]/50 italic">
                        Belum ada isi untuk dipratinjau.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {contentError && (
                <p role="alert" className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
                  {contentError}
                </p>
              )}
            </div>

            {submitError && (
              <div
                role="alert"
                className="rounded-xl border border-[#783B4B]/30 dark:border-[#F7F3EF]/20 bg-[#783B4B]/8 dark:bg-[#783B4B]/28 p-3 text-xs text-[#783B4B] dark:text-[#F7F3EF]"
              >
                {submitError}
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-[#29242A]/10 dark:border-[#F7F3EF]/12 pt-4">
              <p className="text-xs text-[#29242A]/55 dark:text-[#F7F3EF]/55 tabular-nums">
                {content.length.toLocaleString('id-ID')} /{' '}
                {VALIDATION_LIMITS.NOTE_CONTENT_MAX.toLocaleString('id-ID')} karakter
              </p>

              <div className="flex flex-col-reverse sm:flex-row gap-2.5">
                <Button
                  variant="outline"
                  disabled={saving}
                  onClick={() => {
                    if (isCreateMode) {
                      navigate('/organization/notes');
                    } else if (existingNote) {
                      setTitle(existingNote.title);
                      setContent(existingNote.content);
                      setCategory(existingNote.category);
                      setCollectionId(existingNote.collectionId);
                      setPinned(existingNote.pinned);
                      setMode('read');
                    }
                  }}
                >
                  Batal
                </Button>
                <Button type="submit" variant="primary" loading={saving}>
                  <Save className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
                  {isCreateMode ? 'Simpan Catatan' : 'Simpan Perubahan'}
                </Button>
              </div>
            </div>
          </form>
        )}
      </div>

      <Modal
        open={deleteOpen}
        onClose={() => !deleting && setDeleteOpen(false)}
        title="Hapus Catatan?"
        description={
          existingNote
            ? `Catatan "${existingNote.title}" akan dihapus secara permanen dari akun Anda.`
            : undefined
        }
      >
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <Button
            variant="outline"
            onClick={() => setDeleteOpen(false)}
            disabled={deleting}
          >
            Batal
          </Button>
          <Button variant="primary" loading={deleting} onClick={handleDelete}>
            Hapus Catatan
          </Button>
        </div>
      </Modal>
    </OrganizationLayout>
  );
}
