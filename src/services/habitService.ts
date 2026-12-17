import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '@/src/config/firebase';
import type { Habit, HabitFormValues, HabitLog } from '@/src/types/growth';
import { handleFirestoreError, OperationType } from '@/src/utils/firestoreError';
import { isValidHHMM, VALIDATION_LIMITS } from '@/src/utils/validation';

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firestore belum terkonfigurasi.');
  }
  return db;
}

export function subscribeHabits(
  userId: string,
  onData: (habits: Habit[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const path = `users/${userId}/habits`;
  const q = query(collection(firestore, 'users', userId, 'habits'), where('userId', '==', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Habit, 'id'>) }))
        .filter((h) => h.status !== 'archived')
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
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

export function subscribeHabitLogs(
  userId: string,
  onData: (logs: HabitLog[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const path = `users/${userId}/habit_logs`;
  const q = query(
    collection(firestore, 'users', userId, 'habit_logs'),
    where('userId', '==', userId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<HabitLog, 'id'>) }))
        .filter((l) => l.status === 'completed');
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

function sanitizeHabitPayload(values: HabitFormValues) {
  const days =
    values.scheduleType === 'daily'
      ? [0, 1, 2, 3, 4, 5, 6]
      : Array.from(new Set(values.scheduledDays.filter((d) => d >= 0 && d <= 6)));
  const reminderEnabled = Boolean(values.reminderEnabled);
  const reminderTime =
    reminderEnabled && isValidHHMM(values.reminderTime) ? values.reminderTime : '';

  const payload: {
    title: string;
    description: string;
    category: string;
    scheduleType: HabitFormValues['scheduleType'];
    scheduledDays: number[];
    reminderEnabled?: boolean;
    reminderTime?: string;
  } = {
    title: values.title.trim().slice(0, VALIDATION_LIMITS.HABIT_TITLE_MAX),
    description: values.description.trim().slice(0, VALIDATION_LIMITS.HABIT_DESC_MAX),
    category: values.category.trim().slice(0, 50) || 'Pribadi',
    scheduleType: values.scheduleType,
    scheduledDays: days.length > 0 ? days : [0, 1, 2, 3, 4, 5, 6],
  };

  if (reminderEnabled) {
    payload.reminderEnabled = true;
    payload.reminderTime = reminderTime;
  }

  return payload;
}

export async function createHabit(userId: string, values: HabitFormValues): Promise<string> {
  const firestore = requireDb();
  const path = `users/${userId}/habits`;
  const clean = sanitizeHabitPayload(values);

  try {
    const ref = await addDoc(collection(firestore, 'users', userId, 'habits'), {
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

export async function updateHabit(
  userId: string,
  habitId: string,
  values: HabitFormValues
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/habits/${habitId}`;
  const clean = sanitizeHabitPayload(values);

  try {
    await updateDoc(doc(firestore, 'users', userId, 'habits', habitId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteHabit(
  userId: string,
  habitId: string,
  relatedLogs: HabitLog[]
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/habits/${habitId}`;

  try {
    const matchingLogs = relatedLogs.filter((log) => log.habitId === habitId);
    const CHUNK_SIZE = 400;

    if (matchingLogs.length === 0) {
      await deleteDoc(doc(firestore, 'users', userId, 'habits', habitId));
      return;
    }

    for (let i = 0; i < matchingLogs.length; i += CHUNK_SIZE) {
      const batch = writeBatch(firestore);
      const chunk = matchingLogs.slice(i, i + CHUNK_SIZE);
      for (const log of chunk) {
        batch.delete(doc(firestore, 'users', userId, 'habit_logs', log.id));
      }
      if (i + CHUNK_SIZE >= matchingLogs.length) {
        batch.delete(doc(firestore, 'users', userId, 'habits', habitId));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleHabitCompletion(
  userId: string,
  habit: Habit,
  dateStr: string,
  currentlyCompleted: boolean
): Promise<void> {
  const firestore = requireDb();
  const logId = `${habit.id}_${dateStr}`;
  const path = `users/${userId}/habit_logs/${logId}`;

  try {
    if (currentlyCompleted) {
      await deleteDoc(doc(firestore, 'users', userId, 'habit_logs', logId));
    } else {
      await setDoc(doc(firestore, 'users', userId, 'habit_logs', logId), {
        userId,
        habitId: habit.id,
        title: habit.title.slice(0, VALIDATION_LIMITS.HABIT_TITLE_MAX),
        date: dateStr,
        status: 'completed',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      currentlyCompleted ? OperationType.DELETE : OperationType.CREATE,
      path
    );
  }
}
