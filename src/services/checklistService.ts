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
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '@/src/config/firebase';
import type {
  Checklist,
  ChecklistFormValues,
  ChecklistItem,
  ChecklistItemFormValues,
} from '@/src/types/organization';
import { handleFirestoreError, OperationType } from '@/src/utils/firestoreError';
import { VALIDATION_LIMITS } from '@/src/utils/validation';

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firestore belum terkonfigurasi.');
  }
  return db;
}

export function subscribeChecklists(
  userId: string,
  onData: (checklists: Checklist[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const path = `users/${userId}/checklists`;
  const q = query(
    collection(firestore, 'users', userId, 'checklists'),
    where('userId', '==', userId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Checklist, 'id'>) }))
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

export function subscribeChecklistItems(
  userId: string,
  checklistId: string,
  onData: (items: ChecklistItem[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const path = `users/${userId}/checklists/${checklistId}/items`;
  const q = query(
    collection(firestore, 'users', userId, 'checklists', checklistId, 'items'),
    where('userId', '==', userId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<ChecklistItem, 'id'>) }))
        .sort((a, b) => {
          if (a.order !== b.order) return a.order - b.order;
          return (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0);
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

function sanitizeChecklistPayload(values: ChecklistFormValues) {
  return {
    title: values.title.trim().slice(0, VALIDATION_LIMITS.CHECKLIST_TITLE_MAX),
    description: values.description.trim().slice(0, VALIDATION_LIMITS.CHECKLIST_DESC_MAX),
  };
}

export async function createChecklist(
  userId: string,
  values: ChecklistFormValues
): Promise<string> {
  const firestore = requireDb();
  const path = `users/${userId}/checklists`;
  const clean = sanitizeChecklistPayload(values);

  try {
    const ref = await addDoc(collection(firestore, 'users', userId, 'checklists'), {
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

export async function updateChecklist(
  userId: string,
  checklistId: string,
  values: ChecklistFormValues
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/checklists/${checklistId}`;
  const clean = sanitizeChecklistPayload(values);

  try {
    await updateDoc(doc(firestore, 'users', userId, 'checklists', checklistId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteChecklist(
  userId: string,
  checklistId: string,
  childItems: ChecklistItem[]
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/checklists/${checklistId}`;

  try {
    const chunkSize = 400;
    if (childItems.length === 0) {
      const batch = writeBatch(firestore);
      batch.delete(doc(firestore, 'users', userId, 'checklists', checklistId));
      await batch.commit();
      return;
    }

    for (let i = 0; i < childItems.length; i += chunkSize) {
      const batch = writeBatch(firestore);
      const chunk = childItems.slice(i, i + chunkSize);
      for (const item of chunk) {
        batch.delete(
          doc(firestore, 'users', userId, 'checklists', checklistId, 'items', item.id)
        );
      }
      if (i + chunkSize >= childItems.length) {
        batch.delete(doc(firestore, 'users', userId, 'checklists', checklistId));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createChecklistItem(
  userId: string,
  checklistId: string,
  values: ChecklistItemFormValues,
  order: number
): Promise<string> {
  const firestore = requireDb();
  const path = `users/${userId}/checklists/${checklistId}/items`;

  try {
    const ref = await addDoc(
      collection(firestore, 'users', userId, 'checklists', checklistId, 'items'),
      {
        userId,
        checklistId,
        title: values.title.trim().slice(0, VALIDATION_LIMITS.CHECKLIST_ITEM_TITLE_MAX),
        completed: false,
        order: Math.max(0, Math.min(1000, Math.round(order))),
        completedAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }
    );
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateChecklistItem(
  userId: string,
  checklistId: string,
  itemId: string,
  values: ChecklistItemFormValues
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/checklists/${checklistId}/items/${itemId}`;

  try {
    await updateDoc(
      doc(firestore, 'users', userId, 'checklists', checklistId, 'items', itemId),
      {
        title: values.title.trim().slice(0, VALIDATION_LIMITS.CHECKLIST_ITEM_TITLE_MAX),
        updatedAt: serverTimestamp(),
      }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleChecklistItemCompletion(
  userId: string,
  checklistId: string,
  item: ChecklistItem
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/checklists/${checklistId}/items/${item.id}`;
  const nextCompleted = !item.completed;

  try {
    await updateDoc(
      doc(firestore, 'users', userId, 'checklists', checklistId, 'items', item.id),
      {
        completed: nextCompleted,
        completedAt: nextCompleted ? serverTimestamp() : null,
        updatedAt: serverTimestamp(),
      }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteChecklistItem(
  userId: string,
  checklistId: string,
  itemId: string
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/checklists/${checklistId}/items/${itemId}`;

  try {
    await deleteDoc(
      doc(firestore, 'users', userId, 'checklists', checklistId, 'items', itemId)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
