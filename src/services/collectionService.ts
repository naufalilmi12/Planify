import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '@/src/config/firebase';
import type { CollectionFormValues, Note, PersonalCollection } from '@/src/types/organization';
import { handleFirestoreError, OperationType } from '@/src/utils/firestoreError';
import { VALIDATION_LIMITS } from '@/src/utils/validation';

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firestore belum terkonfigurasi.');
  }
  return db;
}

export function subscribeCollections(
  userId: string,
  onData: (collections: PersonalCollection[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const path = `users/${userId}/collections`;
  const q = query(
    collection(firestore, 'users', userId, 'collections'),
    where('userId', '==', userId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<PersonalCollection, 'id'>) }))
        .filter((c) => c.status !== 'archived')
        .sort((a, b) => {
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

function sanitizeCollectionPayload(values: CollectionFormValues) {
  return {
    name: values.name.trim().slice(0, VALIDATION_LIMITS.COLLECTION_NAME_MAX),
    description: values.description.trim().slice(0, VALIDATION_LIMITS.COLLECTION_DESC_MAX),
  };
}

export async function createCollection(
  userId: string,
  values: CollectionFormValues
): Promise<string> {
  const firestore = requireDb();
  const path = `users/${userId}/collections`;
  const clean = sanitizeCollectionPayload(values);

  try {
    const ref = await addDoc(collection(firestore, 'users', userId, 'collections'), {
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

export async function updateCollection(
  userId: string,
  collectionId: string,
  values: CollectionFormValues
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/collections/${collectionId}`;
  const clean = sanitizeCollectionPayload(values);

  try {
    await updateDoc(doc(firestore, 'users', userId, 'collections', collectionId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCollection(
  userId: string,
  collectionId: string,
  linkedNotes: Note[]
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/collections/${collectionId}`;

  try {
    const notesToUnlink = linkedNotes.filter((n) => n.collectionId === collectionId);
    const chunkSize = 400;

    for (let i = 0; i < notesToUnlink.length; i += chunkSize) {
      const batch = writeBatch(firestore);
      const chunk = notesToUnlink.slice(i, i + chunkSize);
      for (const note of chunk) {
        batch.update(doc(firestore, 'users', userId, 'notes', note.id), {
          collectionId: '',
          updatedAt: serverTimestamp(),
        });
      }
      if (i + chunkSize >= notesToUnlink.length) {
        batch.delete(doc(firestore, 'users', userId, 'collections', collectionId));
      }
      await batch.commit();
    }

    if (notesToUnlink.length === 0) {
      const batch = writeBatch(firestore);
      batch.delete(doc(firestore, 'users', userId, 'collections', collectionId));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
