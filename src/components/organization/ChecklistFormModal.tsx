import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { Modal } from '@/src/components/ui/Modal';
import type { Checklist, ChecklistFormValues } from '@/src/types/organization';
import { getUserFriendlyErrorMessage } from '@/src/utils/firestoreError';
import {
  VALIDATION_LIMITS,
  validateChecklistDescription,
  validateChecklistTitle,
} from '@/src/utils/validation';

interface ChecklistFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: ChecklistFormValues) => Promise<void>;
  initialChecklist?: Checklist | null;
}

export function ChecklistFormModal({
  open,
  onClose,
  onSubmit,
  initialChecklist,
}: ChecklistFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [titleError, setTitleError] = useState<string | null>(null);
  const [descError, setDescError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialChecklist) {
      setTitle(initialChecklist.title);
      setDescription(initialChecklist.description);
    } else {
      setTitle('');
      setDescription('');
    }
    setTitleError(null);
    setDescError(null);
    setSubmitError(null);
  }, [open, initialChecklist]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const tErr = validateChecklistTitle(title);
    const dErr = validateChecklistDescription(description);
    setTitleError(tErr);
    setDescError(dErr);
    if (tErr || dErr) return;

    setSaving(true);
    setSubmitError(null);
    try {
      await onSubmit({ title, description });
      onClose();
    } catch (err) {
      setSubmitError(getUserFriendlyErrorMessage(err, 'Gagal menyimpan checklist.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      title={initialChecklist ? 'Edit Checklist' : 'Checklist Baru'}
      description="Buat daftar periksa untuk perjalanan, proyek kerja, belanja, atau rutinitas."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Judul Checklist"
          placeholder="Contoh: Persiapan Perjalanan, Rilis Proyek, Kebutuhan Mingguan"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (titleError) setTitleError(null);
          }}
          error={titleError}
          maxLength={VALIDATION_LIMITS.CHECKLIST_TITLE_MAX}
          autoFocus
        />

        <div className="space-y-1.5">
          <label
            htmlFor="checklist-desc-input"
            className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]"
          >
            Deskripsi (Opsional)
          </label>
          <textarea
            id="checklist-desc-input"
            rows={3}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (descError) setDescError(null);
            }}
            placeholder="Keterangan singkat tujuan checklist ini..."
            maxLength={VALIDATION_LIMITS.CHECKLIST_DESC_MAX}
            className="w-full rounded-xl border border-[#29242A]/16 dark:border-[#F7F3EF]/18 bg-white dark:bg-[#221D23] px-4 py-3 text-sm text-[#29242A] dark:text-[#F7F3EF] placeholder:text-[#29242A]/40 dark:placeholder:text-[#F7F3EF]/40 focus:border-[#783B4B] dark:focus:border-[#F7F3EF]/45 focus:outline-none focus:ring-2 focus:ring-[#783B4B]/20 dark:focus:ring-[#F7F3EF]/15 resize-y"
          />
          {descError && (
            <p role="alert" className="text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF]">
              {descError}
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

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" variant="primary" loading={saving}>
            {initialChecklist ? 'Simpan Perubahan' : 'Buat Checklist'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
