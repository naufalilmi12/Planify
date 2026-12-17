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
import type { Workout, WorkoutFormValues } from '@/src/types/health';
import { handleFirestoreError, OperationType } from '@/src/utils/firestoreError';
import { isValidHHMM, VALIDATION_LIMITS } from '@/src/utils/validation';

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firestore belum terkonfigurasi.');
  }
  return db;
}

export function subscribeWorkouts(
  userId: string,
  onData: (workouts: Workout[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const path = `users/${userId}/workouts`;
  const q = query(
    collection(firestore, 'users', userId, 'workouts'),
    where('userId', '==', userId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Workout, 'id'>) }))
        .filter((w) => w.status !== 'archived')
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

function sanitizeWorkoutPayload(values: WorkoutFormValues) {
  const scheduledTime = isValidHHMM(values.scheduledTime) ? values.scheduledTime : '';
  const reminderEnabled = Boolean(values.reminderEnabled);
  const reminderTime =
    reminderEnabled && isValidHHMM(values.reminderTime)
      ? values.reminderTime
      : reminderEnabled && scheduledTime
        ? scheduledTime
        : '';

  const payload: {
    title: string;
    category: WorkoutFormValues['category'];
    date: string;
    durationMinutes: number;
    notes: string;
    scheduledTime?: string;
    reminderEnabled?: boolean;
    reminderTime?: string;
  } = {
    title: values.title.trim().slice(0, VALIDATION_LIMITS.WORKOUT_TITLE_MAX),
    category: values.category,
    date: values.date.trim(),
    durationMinutes: Math.max(
      1,
      Math.min(VALIDATION_LIMITS.HEALTH_DURATION_MAX, Math.round(values.durationMinutes))
    ),
    notes: values.notes.trim().slice(0, VALIDATION_LIMITS.HEALTH_NOTES_MAX),
  };

  if (scheduledTime) {
    payload.scheduledTime = scheduledTime;
  }
  if (reminderEnabled) {
    payload.reminderEnabled = true;
    payload.reminderTime = reminderTime;
  }

  return payload;
}

export async function createWorkout(userId: string, values: WorkoutFormValues): Promise<string> {
  const firestore = requireDb();
  const path = `users/${userId}/workouts`;
  const clean = sanitizeWorkoutPayload(values);

  try {
    const ref = await addDoc(collection(firestore, 'users', userId, 'workouts'), {
      userId,
      ...clean,
      status: 'active',
      completedAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWorkout(
  userId: string,
  workoutId: string,
  values: WorkoutFormValues
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/workouts/${workoutId}`;
  const clean = sanitizeWorkoutPayload(values);

  try {
    await updateDoc(doc(firestore, 'users', userId, 'workouts', workoutId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleWorkoutCompletion(userId: string, workout: Workout): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/workouts/${workout.id}`;
  const nextStatus = workout.status === 'completed' ? 'active' : 'completed';

  try {
    await updateDoc(doc(firestore, 'users', userId, 'workouts', workout.id), {
      status: nextStatus,
      completedAt: nextStatus === 'completed' ? serverTimestamp() : null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWorkout(userId: string, workoutId: string): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/workouts/${workoutId}`;

  try {
    await deleteDoc(doc(firestore, 'users', userId, 'workouts', workoutId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
