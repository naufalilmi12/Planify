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
import type { Goal, GoalFormValues, Milestone, MilestoneFormValues } from '@/src/types/growth';
import { handleFirestoreError, OperationType } from '@/src/utils/firestoreError';
import { isValidHHMM, VALIDATION_LIMITS } from '@/src/utils/validation';

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firestore belum terkonfigurasi.');
  }
  return db;
}

export function subscribeGoals(
  userId: string,
  onData: (goals: Goal[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const path = `users/${userId}/goals`;
  const q = query(collection(firestore, 'users', userId, 'goals'), where('userId', '==', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Goal, 'id'>) }))
        .filter((g) => g.status !== 'archived')
        .sort((a, b) => {
          if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
          if (a.targetDate !== b.targetDate) {
            if (!a.targetDate) return 1;
            if (!b.targetDate) return -1;
            return a.targetDate.localeCompare(b.targetDate);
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

export function subscribeMilestones(
  userId: string,
  onData: (milestones: Milestone[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const path = `users/${userId}/milestones`;
  const q = query(
    collection(firestore, 'users', userId, 'milestones'),
    where('userId', '==', userId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Milestone, 'id'>) }))
        .filter((m) => m.status !== 'archived')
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

function sanitizeGoalPayload(values: GoalFormValues) {
  const reminderEnabled = Boolean(values.reminderEnabled);
  const reminderTime =
    reminderEnabled && isValidHHMM(values.reminderTime) ? values.reminderTime : '';

  const payload: {
    title: string;
    description: string;
    category: string;
    targetDate: string;
    reminderEnabled?: boolean;
    reminderTime?: string;
  } = {
    title: values.title.trim().slice(0, VALIDATION_LIMITS.GOAL_TITLE_MAX),
    description: values.description.trim().slice(0, VALIDATION_LIMITS.GOAL_DESC_MAX),
    category: values.category.trim().slice(0, 50) || 'Pribadi',
    targetDate: values.targetDate.trim(),
  };

  if (reminderEnabled) {
    payload.reminderEnabled = true;
    payload.reminderTime = reminderTime;
  }

  return payload;
}

export async function createGoal(userId: string, values: GoalFormValues): Promise<string> {
  const firestore = requireDb();
  const path = `users/${userId}/goals`;
  const clean = sanitizeGoalPayload(values);

  try {
    const ref = await addDoc(collection(firestore, 'users', userId, 'goals'), {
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

export async function updateGoal(
  userId: string,
  goalId: string,
  values: GoalFormValues
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/goals/${goalId}`;
  const clean = sanitizeGoalPayload(values);

  try {
    await updateDoc(doc(firestore, 'users', userId, 'goals', goalId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleGoalCompletion(userId: string, goal: Goal): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/goals/${goal.id}`;
  const nextStatus = goal.status === 'completed' ? 'active' : 'completed';

  try {
    await updateDoc(doc(firestore, 'users', userId, 'goals', goal.id), {
      status: nextStatus,
      completedAt: nextStatus === 'completed' ? serverTimestamp() : null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteGoal(
  userId: string,
  goalId: string,
  childMilestones: Milestone[]
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/goals/${goalId}`;

  try {
    const matchingMilestones = childMilestones.filter((ms) => ms.goalId === goalId);
    const CHUNK_SIZE = 400;

    if (matchingMilestones.length === 0) {
      await deleteDoc(doc(firestore, 'users', userId, 'goals', goalId));
      return;
    }

    for (let i = 0; i < matchingMilestones.length; i += CHUNK_SIZE) {
      const batch = writeBatch(firestore);
      const chunk = matchingMilestones.slice(i, i + CHUNK_SIZE);
      for (const ms of chunk) {
        batch.delete(doc(firestore, 'users', userId, 'milestones', ms.id));
      }
      if (i + CHUNK_SIZE >= matchingMilestones.length) {
        batch.delete(doc(firestore, 'users', userId, 'goals', goalId));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createMilestone(
  userId: string,
  goalId: string,
  values: MilestoneFormValues,
  order: number
): Promise<string> {
  const firestore = requireDb();
  const path = `users/${userId}/milestones`;

  try {
    const ref = await addDoc(collection(firestore, 'users', userId, 'milestones'), {
      userId,
      goalId,
      title: values.title.trim().slice(0, VALIDATION_LIMITS.MILESTONE_TITLE_MAX),
      dueDate: values.dueDate.trim(),
      order: Math.max(0, Math.min(500, Math.round(order))),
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

export async function updateMilestone(
  userId: string,
  milestoneId: string,
  values: MilestoneFormValues
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/milestones/${milestoneId}`;

  try {
    await updateDoc(doc(firestore, 'users', userId, 'milestones', milestoneId), {
      title: values.title.trim().slice(0, VALIDATION_LIMITS.MILESTONE_TITLE_MAX),
      dueDate: values.dueDate.trim(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleMilestoneCompletion(
  userId: string,
  milestone: Milestone
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/milestones/${milestone.id}`;
  const nextStatus = milestone.status === 'completed' ? 'active' : 'completed';

  try {
    await updateDoc(doc(firestore, 'users', userId, 'milestones', milestone.id), {
      status: nextStatus,
      completedAt: nextStatus === 'completed' ? serverTimestamp() : null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMilestone(userId: string, milestoneId: string): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/milestones/${milestoneId}`;

  try {
    await deleteDoc(doc(firestore, 'users', userId, 'milestones', milestoneId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
