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
import type { PlannerTask, TaskFormValues } from '@/src/types/planner';
import { handleFirestoreError, OperationType } from '@/src/utils/firestoreError';
import { VALIDATION_LIMITS } from '@/src/utils/validation';

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firestore belum terkonfigurasi.');
  }
  return db;
}

function sortTasks(tasks: PlannerTask[]): PlannerTask[] {
  return [...tasks].sort((a, b) => {
    // Active tasks before completed
    if (a.status !== b.status) {
      if (a.status === 'active') return -1;
      if (b.status === 'active') return 1;
    }

    // Earlier due dates first (empty due dates at bottom)
    if (a.dueDate !== b.dueDate) {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    }

    // Earlier scheduled times first
    if (a.scheduledTime !== b.scheduledTime) {
      if (!a.scheduledTime) return 1;
      if (!b.scheduledTime) return -1;
      return a.scheduledTime.localeCompare(b.scheduledTime);
    }

    const aMs = a.createdAt?.toMillis?.() ?? 0;
    const bMs = b.createdAt?.toMillis?.() ?? 0;
    return bMs - aMs;
  });
}

export function subscribeUserTasks(
  userId: string,
  onData: (tasks: PlannerTask[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const path = `users/${userId}/tasks`;
  const q = query(collection(firestore, 'users', userId, 'tasks'), where('userId', '==', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: PlannerTask[] = snapshot.docs
        .map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<PlannerTask, 'id'>),
        }))
        .filter((item) => item.status !== 'archived');

      onData(sortTasks(items));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

function sanitizeTaskPayload(values: TaskFormValues) {
  const duration = Math.max(
    0,
    Math.min(VALIDATION_LIMITS.TASK_DURATION_MAX, Math.round(Number(values.durationMinutes) || 0))
  );

  return {
    title: values.title.trim().slice(0, VALIDATION_LIMITS.TASK_TITLE_MAX),
    notes: values.notes.trim().slice(0, VALIDATION_LIMITS.TASK_NOTES_MAX),
    priority: values.priority,
    dueDate: values.dueDate.trim(),
    scheduledTime: values.scheduledTime.trim(),
    durationMinutes: duration,
    reminderEnabled: Boolean(values.reminderEnabled),
    reminderTime: values.reminderEnabled ? values.reminderTime.trim() : '',
  };
}

export async function createTask(userId: string, values: TaskFormValues): Promise<string> {
  const firestore = requireDb();
  const path = `users/${userId}/tasks`;
  const clean = sanitizeTaskPayload(values);

  try {
    const docRef = await addDoc(collection(firestore, 'users', userId, 'tasks'), {
      userId,
      ...clean,
      status: 'active',
      completedAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTask(
  userId: string,
  taskId: string,
  values: TaskFormValues
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/tasks/${taskId}`;
  const clean = sanitizeTaskPayload(values);

  try {
    await updateDoc(doc(firestore, 'users', userId, 'tasks', taskId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleTaskCompletion(userId: string, task: PlannerTask): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/tasks/${task.id}`;
  const nextStatus = task.status === 'completed' ? 'active' : 'completed';

  try {
    await updateDoc(doc(firestore, 'users', userId, 'tasks', task.id), {
      status: nextStatus,
      completedAt: nextStatus === 'completed' ? serverTimestamp() : null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleTaskReminder(
  userId: string,
  task: PlannerTask,
  enabled: boolean,
  reminderTime?: string
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/tasks/${task.id}`;
  const cleanTime = enabled ? (reminderTime ?? task.reminderTime ?? task.scheduledTime ?? '09:00') : '';

  try {
    await updateDoc(doc(firestore, 'users', userId, 'tasks', task.id), {
      reminderEnabled: enabled,
      reminderTime: cleanTime,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTask(userId: string, taskId: string): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/tasks/${taskId}`;

  try {
    await deleteDoc(doc(firestore, 'users', userId, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
