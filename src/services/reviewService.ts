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
import type {
  MonthlyReview,
  MonthlyReviewFormValues,
  WeeklyReview,
  WeeklyReviewFormValues,
} from '@/src/types/insights';
import { handleFirestoreError, OperationType } from '@/src/utils/firestoreError';
import { VALIDATION_LIMITS } from '@/src/utils/validation';

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firestore belum terkonfigurasi.');
  }
  return db;
}

export function subscribeWeeklyReviews(
  userId: string,
  onData: (items: WeeklyReview[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const path = `users/${userId}/weekly_reviews`;
  const q = query(collection(firestore, 'users', userId, 'weekly_reviews'), where('userId', '==', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<WeeklyReview, 'id'>) }))
        .filter((item) => item.status !== 'archived')
        .sort((a, b) => b.weekStart.localeCompare(a.weekStart));
      onData(items);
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

export async function createWeeklyReview(
  userId: string,
  values: WeeklyReviewFormValues
): Promise<string> {
  const firestore = requireDb();
  const path = `users/${userId}/weekly_reviews`;

  try {
    const docRef = await addDoc(collection(firestore, 'users', userId, 'weekly_reviews'), {
      userId,
      weekStart: values.weekStart,
      weekEnd: values.weekEnd,
      title: values.title.trim().slice(0, VALIDATION_LIMITS.REVIEW_TITLE_MAX),
      reflection: values.reflection.trim().slice(0, VALIDATION_LIMITS.REVIEW_REFLECTION_MAX),
      highlights: values.highlights.trim().slice(0, 3000),
      nextWeekFocus: values.nextWeekFocus.trim().slice(0, VALIDATION_LIMITS.REVIEW_FOCUS_MAX),
      tasksCompletedCount: Math.max(0, Math.min(10000, Math.round(values.tasksCompletedCount))),
      habitCompletionRate: Math.max(0, Math.min(100, Math.round(values.habitCompletionRate))),
      topHabitTitle: values.topHabitTitle.trim().slice(0, 120),
      goalsProgressedCount: Math.max(0, Math.min(1000, Math.round(values.goalsProgressedCount))),
      activityMinutes: Math.max(0, Math.min(50000, Math.round(values.activityMinutes))),
      avgSleepMinutes: Math.max(0, Math.min(1440, Math.round(values.avgSleepMinutes))),
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWeeklyReview(
  userId: string,
  reviewId: string,
  values: Omit<WeeklyReviewFormValues, 'weekStart' | 'weekEnd'>
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/weekly_reviews/${reviewId}`;

  try {
    await updateDoc(doc(firestore, 'users', userId, 'weekly_reviews', reviewId), {
      title: values.title.trim().slice(0, VALIDATION_LIMITS.REVIEW_TITLE_MAX),
      reflection: values.reflection.trim().slice(0, VALIDATION_LIMITS.REVIEW_REFLECTION_MAX),
      highlights: values.highlights.trim().slice(0, 3000),
      nextWeekFocus: values.nextWeekFocus.trim().slice(0, VALIDATION_LIMITS.REVIEW_FOCUS_MAX),
      tasksCompletedCount: Math.max(0, Math.min(10000, Math.round(values.tasksCompletedCount))),
      habitCompletionRate: Math.max(0, Math.min(100, Math.round(values.habitCompletionRate))),
      topHabitTitle: values.topHabitTitle.trim().slice(0, 120),
      goalsProgressedCount: Math.max(0, Math.min(1000, Math.round(values.goalsProgressedCount))),
      activityMinutes: Math.max(0, Math.min(50000, Math.round(values.activityMinutes))),
      avgSleepMinutes: Math.max(0, Math.min(1440, Math.round(values.avgSleepMinutes))),
      status: 'active',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWeeklyReview(userId: string, reviewId: string): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/weekly_reviews/${reviewId}`;
  try {
    await deleteDoc(doc(firestore, 'users', userId, 'weekly_reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeMonthlyReviews(
  userId: string,
  onData: (items: MonthlyReview[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const path = `users/${userId}/monthly_reviews`;
  const q = query(
    collection(firestore, 'users', userId, 'monthly_reviews'),
    where('userId', '==', userId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<MonthlyReview, 'id'>) }))
        .filter((item) => item.status !== 'archived')
        .sort((a, b) => b.monthKey.localeCompare(a.monthKey));
      onData(items);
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

export async function createMonthlyReview(
  userId: string,
  values: MonthlyReviewFormValues
): Promise<string> {
  const firestore = requireDb();
  const path = `users/${userId}/monthly_reviews`;

  try {
    const docRef = await addDoc(collection(firestore, 'users', userId, 'monthly_reviews'), {
      userId,
      monthKey: values.monthKey,
      title: values.title.trim().slice(0, VALIDATION_LIMITS.REVIEW_TITLE_MAX),
      highlights: values.highlights.trim().slice(0, VALIDATION_LIMITS.REVIEW_HIGHLIGHTS_MAX),
      improvements: values.improvements.trim().slice(0, VALIDATION_LIMITS.REVIEW_IMPROVEMENTS_MAX),
      nextMonthTargets: values.nextMonthTargets
        .trim()
        .slice(0, VALIDATION_LIMITS.REVIEW_TARGETS_MAX),
      summaryNotes: values.summaryNotes.trim().slice(0, VALIDATION_LIMITS.REVIEW_REFLECTION_MAX),
      tasksCompletedCount: Math.max(0, Math.min(50000, Math.round(values.tasksCompletedCount))),
      taskCompletionRate: Math.max(0, Math.min(100, Math.round(values.taskCompletionRate))),
      habitCompletionsCount: Math.max(0, Math.min(50000, Math.round(values.habitCompletionsCount))),
      activityMinutes: Math.max(0, Math.min(200000, Math.round(values.activityMinutes))),
      avgSleepMinutes: Math.max(0, Math.min(1440, Math.round(values.avgSleepMinutes))),
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMonthlyReview(
  userId: string,
  reviewId: string,
  values: Omit<MonthlyReviewFormValues, 'monthKey'>
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/monthly_reviews/${reviewId}`;

  try {
    await updateDoc(doc(firestore, 'users', userId, 'monthly_reviews', reviewId), {
      title: values.title.trim().slice(0, VALIDATION_LIMITS.REVIEW_TITLE_MAX),
      highlights: values.highlights.trim().slice(0, VALIDATION_LIMITS.REVIEW_HIGHLIGHTS_MAX),
      improvements: values.improvements.trim().slice(0, VALIDATION_LIMITS.REVIEW_IMPROVEMENTS_MAX),
      nextMonthTargets: values.nextMonthTargets
        .trim()
        .slice(0, VALIDATION_LIMITS.REVIEW_TARGETS_MAX),
      summaryNotes: values.summaryNotes.trim().slice(0, VALIDATION_LIMITS.REVIEW_REFLECTION_MAX),
      tasksCompletedCount: Math.max(0, Math.min(50000, Math.round(values.tasksCompletedCount))),
      taskCompletionRate: Math.max(0, Math.min(100, Math.round(values.taskCompletionRate))),
      habitCompletionsCount: Math.max(0, Math.min(50000, Math.round(values.habitCompletionsCount))),
      activityMinutes: Math.max(0, Math.min(200000, Math.round(values.activityMinutes))),
      avgSleepMinutes: Math.max(0, Math.min(1440, Math.round(values.avgSleepMinutes))),
      status: 'active',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMonthlyReview(userId: string, reviewId: string): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}/monthly_reviews/${reviewId}`;
  try {
    await deleteDoc(doc(firestore, 'users', userId, 'monthly_reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
