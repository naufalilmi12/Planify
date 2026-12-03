import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { updateProfile, type User } from 'firebase/auth';
import { db, isFirebaseConfigured } from '@/src/config/firebase';
import type {
  ProfileSetupPayload,
  UserAccountDocument,
  UserPreferencesData,
} from '@/src/types/user';
import { handleFirestoreError, OperationType } from '@/src/utils/firestoreError';
import { sanitizeFocusAreas, VALIDATION_LIMITS } from '@/src/utils/validation';

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firestore belum terkonfigurasi.');
  }
  return db;
}

export async function getUserAccount(userId: string): Promise<UserAccountDocument | null> {
  const firestore = requireDb();
  const path = `users/${userId}`;
  try {
    const snap = await getDoc(doc(firestore, 'users', userId));
    if (!snap.exists()) return null;
    return snap.data() as UserAccountDocument;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeUserAccount(
  userId: string,
  onData: (data: UserAccountDocument | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const path = `users/${userId}`;
  return onSnapshot(
    doc(firestore, 'users', userId),
    (snapshot) => {
      onData(snapshot.exists() ? (snapshot.data() as UserAccountDocument) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

function buildSanitizedPreferences(preferences: UserPreferencesData): UserPreferencesData {
  return {
    weekStartsOn: preferences.weekStartsOn === 'sunday' ? 'sunday' : 'monday',
    timeFormat: preferences.timeFormat === '12h' ? '12h' : '24h',
    emailReminders: Boolean(preferences.emailReminders),
    compactDensity: Boolean(preferences.compactDensity),
    theme: preferences.theme === 'dark' ? 'dark' : 'light',
    dateFormat:
      preferences.dateFormat === 'dd-mm-yyyy' || preferences.dateFormat === 'yyyy-mm-dd'
        ? preferences.dateFormat
        : 'id-long',
    browserNotifications: Boolean(preferences.browserNotifications),
  };
}

export async function saveUserProfileSetup(
  authUser: User,
  payload: ProfileSetupPayload,
  existingDoc: UserAccountDocument | null
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${authUser.uid}`;

  const rawPhotoUrl = (payload.photoUrl ?? existingDoc?.profile?.photoUrl ?? '').trim();
  const sanitizedPhotoUrl = /^https:\/\/.+/.test(rawPhotoUrl)
    ? rawPhotoUrl.slice(0, VALIDATION_LIMITS.PHOTO_URL_MAX)
    : '';

  const sanitizedProfile = {
    fullName: payload.fullName.trim().slice(0, VALIDATION_LIMITS.FULL_NAME_MAX),
    displayName: payload.displayName.trim().slice(0, VALIDATION_LIMITS.DISPLAY_NAME_MAX),
    bio: payload.bio.trim().slice(0, VALIDATION_LIMITS.BIO_MAX),
    focusAreas: sanitizeFocusAreas(payload.focusAreas),
    dailyRoutineGoal: payload.dailyRoutineGoal.trim().slice(0, VALIDATION_LIMITS.DAILY_GOAL_MAX),
    timezone: payload.timezone.trim().slice(0, VALIDATION_LIMITS.TIMEZONE_MAX) || 'Asia/Jakarta',
    photoUrl: sanitizedPhotoUrl,
    onboardingCompleted: true,
    profileCompleted: true,
  };

  const sanitizedPreferences = buildSanitizedPreferences(payload.preferences);

  try {
    await updateProfile(authUser, {
      displayName: sanitizedProfile.displayName,
      photoURL: sanitizedPhotoUrl || '',
    });

    if (!existingDoc) {
      await setDoc(doc(firestore, 'users', authUser.uid), {
        uid: authUser.uid,
        email: authUser.email ?? '',
        profile: sanitizedProfile,
        preferences: sanitizedPreferences,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(firestore, 'users', authUser.uid), {
        profile: sanitizedProfile,
        preferences: sanitizedPreferences,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingDoc ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function updateUserPreferences(
  userId: string,
  preferences: UserPreferencesData
): Promise<void> {
  const firestore = requireDb();
  const path = `users/${userId}`;
  const sanitizedPreferences = buildSanitizedPreferences(preferences);

  try {
    await updateDoc(doc(firestore, 'users', userId), {
      preferences: sanitizedPreferences,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
