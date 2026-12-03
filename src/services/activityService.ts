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
import type { ActivityFormValues, ActivityLog } from '@/src/types/health';
import { handleFirestoreError, OperationType } from '@/src/utils/firestoreError';
import { VALIDATION_LIMITS } from '@/src/utils/validation';

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firestore belum terkonfigurasi.');
  }
  return db;
}

export function subscribeActivities(
  userId: string,
  onData: (activities: ActivityLog[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const path = `users/${userId}/activities`;
  const q = query(
    collection(firestore, 'users', userId, 'activities'),
    where('userId', '==', userId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<ActivityLog, 'id'>) }))
        .filter((a) => a.status !== 'archived')
        .sort((a, b) => {
          if (a.date !== b.date) return b.date.localeCompare(a.date);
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

function sanitizeActivityPayload(values: ActivityFormValues) {
  return {
    activityType: values.activityType.trim().slice(0, VALIDATION_LIMITS.ACTIVITY_TYPE_MAX),
    durationMinutes: Math.max(
      1,
      Math.min(VALIDATION_LIMITS.HEALTH_DURATION_MAX, Math.round(values.durationMinutes))
    ),
    date: values.date.trim(),
    notes: values.notes.trim().slice(0, VALIDATION_LIMITS.HEALTH_NOTES_MAX),
  };
}

export async function createActivity(
  userId: string,
  values: ActivityFormValues
): Promise<string> {
  const firestore = requireDb();
  const path = `users/${userId}/activities`;
  const clean = sanitizeActivityPayload(values);

  try {
    const ref = await addDoc(collection(firestore, 'users', userId, 'activities'), {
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

export async function updateActivity(
  userId: string,
  activityId: string,
  values: ActivityFormValues
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/activities/${activityId}`;
  const clean = sanitizeActivityPayload(values);

  try {
    await updateDoc(doc(firestore, 'users', userId, 'activities', activityId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteActivity(userId: string, activityId: string): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/activities/${activityId}`;

  try {
    await deleteDoc(doc(firestore, 'users', userId, 'activities', activityId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
