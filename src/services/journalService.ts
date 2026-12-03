import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '@/src/config/firebase';
import type { JournalEntry, JournalFormValues } from '@/src/types/growth';
import { handleFirestoreError, OperationType } from '@/src/utils/firestoreError';
import { VALIDATION_LIMITS } from '@/src/utils/validation';

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firestore belum terkonfigurasi.');
  }
  return db;
}

export function subscribeJournals(
  userId: string,
  onData: (entries: JournalEntry[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const path = `users/${userId}/journals`;
  const q = query(
    collection(firestore, 'users', userId, 'journals'),
    where('userId', '==', userId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<JournalEntry, 'id'>) }))
        .filter((j) => j.status !== 'archived')
        .sort((a, b) => {
          if (a.entryDate !== b.entryDate) {
            return b.entryDate.localeCompare(a.entryDate);
          }
          return (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0);
        });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

function sanitizeJournalPayload(values: JournalFormValues) {
  return {
    title: values.title.trim().slice(0, VALIDATION_LIMITS.JOURNAL_TITLE_MAX),
    content: values.content.trim().slice(0, VALIDATION_LIMITS.JOURNAL_CONTENT_MAX),
    entryDate: values.entryDate.trim(),
    mood: values.mood,
  };
}

export async function createJournalEntry(
  userId: string,
  values: JournalFormValues
): Promise<string> {
  const firestore = requireDb();
  const path = `users/${userId}/journals`;
  const clean = sanitizeJournalPayload(values);

  try {
    const ref = await addDoc(collection(firestore, 'users', userId, 'journals'), {
      userId,
      ...clean,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateJournalEntry(
  userId: string,
  journalId: string,
  values: JournalFormValues
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/journals/${journalId}`;
  const clean = sanitizeJournalPayload(values);

  try {
    await updateDoc(doc(firestore, 'users', userId, 'journals', journalId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteJournalEntry(userId: string, journalId: string): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/journals/${journalId}`;

  try {
    await deleteDoc(doc(firestore, 'users', userId, 'journals', journalId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
