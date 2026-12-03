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
import type { SleepFormValues, SleepLog } from '@/src/types/health';
import { handleFirestoreError, OperationType } from '@/src/utils/firestoreError';
import { calculateSleepDurationMinutes } from '@/src/utils/health';
import { VALIDATION_LIMITS } from '@/src/utils/validation';

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firestore belum terkonfigurasi.');
  }
  return db;
}

export function subscribeSleepLogs(
  userId: string,
  onData: (logs: SleepLog[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const path = `users/${userId}/sleep_logs`;
  const q = query(
    collection(firestore, 'users', userId, 'sleep_logs'),
    where('userId', '==', userId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<SleepLog, 'id'>) }))
        .filter((s) => s.status !== 'archived')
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

function sanitizeSleepPayload(values: SleepFormValues) {
  const bedTime = values.bedTime.trim();
  const wakeTime = values.wakeTime.trim();
  const durationMinutes = calculateSleepDurationMinutes(bedTime, wakeTime);

  return {
    date: values.date.trim(),
    bedTime,
    wakeTime,
    durationMinutes,
    quality: values.quality,
    notes: values.notes.trim().slice(0, VALIDATION_LIMITS.HEALTH_NOTES_MAX),
  };
}

export async function createSleepLog(userId: string, values: SleepFormValues): Promise<string> {
  const firestore = requireDb();
  const path = `users/${userId}/sleep_logs`;
  const clean = sanitizeSleepPayload(values);

  try {
    const ref = await addDoc(collection(firestore, 'users', userId, 'sleep_logs'), {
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

export async function updateSleepLog(
  userId: string,
  sleepLogId: string,
  values: SleepFormValues
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/sleep_logs/${sleepLogId}`;
  const clean = sanitizeSleepPayload(values);

  try {
    await updateDoc(doc(firestore, 'users', userId, 'sleep_logs', sleepLogId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSleepLog(userId: string, sleepLogId: string): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/sleep_logs/${sleepLogId}`;

  try {
    await deleteDoc(doc(firestore, 'users', userId, 'sleep_logs', sleepLogId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
