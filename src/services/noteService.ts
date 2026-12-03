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
import type { Note, NoteFormValues } from '@/src/types/organization';
import { handleFirestoreError, OperationType } from '@/src/utils/firestoreError';
import { VALIDATION_LIMITS } from '@/src/utils/validation';

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firestore belum terkonfigurasi.');
  }
  return db;
}

export function subscribeNotes(
  userId: string,
  onData: (notes: Note[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const path = `users/${userId}/notes`;
  const q = query(collection(firestore, 'users', userId, 'notes'), where('userId', '==', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Note, 'id'>) }))
        .filter((n) => n.status !== 'archived')
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          const aTime = a.updatedAt?.toMillis?.() ?? a.createdAt?.toMillis?.() ?? 0;
          const bTime = b.updatedAt?.toMillis?.() ?? b.createdAt?.toMillis?.() ?? 0;
          return bTime - aTime;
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

function sanitizeNotePayload(values: NoteFormValues) {
  return {
    title: values.title.trim().slice(0, VALIDATION_LIMITS.NOTE_TITLE_MAX),
    content: values.content.trim().slice(0, VALIDATION_LIMITS.NOTE_CONTENT_MAX),
    category: values.category.trim().slice(0, VALIDATION_LIMITS.NOTE_CATEGORY_MAX) || 'Umum',
    collectionId: values.collectionId.trim(),
    pinned: Boolean(values.pinned),
  };
}

export async function createNote(userId: string, values: NoteFormValues): Promise<string> {
  const firestore = requireDb();
  const path = `users/${userId}/notes`;
  const clean = sanitizeNotePayload(values);

  try {
    const ref = await addDoc(collection(firestore, 'users', userId, 'notes'), {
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

export async function updateNote(
  userId: string,
  noteId: string,
  values: NoteFormValues
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/notes/${noteId}`;
  const clean = sanitizeNotePayload(values);

  try {
    await updateDoc(doc(firestore, 'users', userId, 'notes', noteId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleNotePin(userId: string, note: Note): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/notes/${note.id}`;

  try {
    await updateDoc(doc(firestore, 'users', userId, 'notes', note.id), {
      pinned: !note.pinned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function assignNoteToCollection(
  userId: string,
  noteId: string,
  collectionId: string
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/notes/${noteId}`;

  try {
    await updateDoc(doc(firestore, 'users', userId, 'notes', noteId), {
      collectionId: collectionId.trim(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNote(userId: string, noteId: string): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/notes/${noteId}`;

  try {
    await deleteDoc(doc(firestore, 'users', userId, 'notes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
