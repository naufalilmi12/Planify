import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { Modal } from '@/src/components/ui/Modal';
import type { CollectionFormValues, PersonalCollection } from '@/src/types/organization';
import { getUserFriendlyErrorMessage } from '@/src/utils/firestoreError';
import {
  VALIDATION_LIMITS,
  validateCollectionDescription,
  validateCollectionName,
} from '@/src/utils/validation';

interface CollectionFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: CollectionFormValues) => Promise<void>;
  initialCollection?: PersonalCollection | null;
}

export function CollectionFormModal({
  open,
  onClose,
  onSubmit,
  initialCollection,
}: CollectionFormModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [descError, setDescError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialCollection) {
      setName(initialCollection.name);
      setDescription(initialCollection.description);
    } else {
      setName('');
      setDescription('');
    }
    setNameError(null);
    setDescError(null);
    setSubmitError(null);
  }, [open, initialCollection]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nErr = validateCollectionName(name);
    const dErr = validateCollectionDescription(description);
    setNameError(nErr);
    setDescError(dErr);
    if (nErr || dErr) return;

    setSaving(true);
    setSubmitError(null);
    try {
      await onSubmit({ name, description });
      onClose();
    } catch (err) {
      setSubmitError(getUserFriendlyErrorMessage(err, 'Gagal menyimpan collection.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      title={initialCollection ? 'Edit Collection' : 'Collection Baru'}
      description="Kelompokkan catatan pribadi berdasarkan topik, proyek, atau referensi."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nama Collection"
          placeholder="Contoh: Referensi Desain, Riset Karier, Bacaan 2026"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (nameError) setNameError(null);
          }}
          error={nameError}
          maxLength={VALIDATION_LIMITS.COLLECTION_NAME_MAX}
          autoFocus
        />

        <div className="space-y-1.5">
          <label
            htmlFor="collection-desc-input"
            className="block text-sm font-medium text-[#29242A] dark:text-[#F7F3EF]"
          >
            Deskripsi (Opsional)
          </label>
          <textarea
            id="collection-desc-input"
            rows={3}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (descError) setDescError(null);
            }}
            placeholder="Jelaskan isi atau tujuan collection ini..."
            maxLength={VALIDATION_LIMITS.COLLECTION_DESC_MAX}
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
            {initialCollection ? 'Simpan Perubahan' : 'Buat Collection'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
