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
import {
  isPermissionDeniedError,
  writeLocalNotificationSettingsFallback,
} from '@/src/services/fcmService';
import type {
  ProfileSetupPayload,
  UserAccountDocument,
  UserPreferencesData,
} from '@/src/types/user';
import { handleFirestoreError, OperationType } from '@/src/utils/firestoreError';
import {
  normalizeNotificationSettings,
  sanitizeFocusAreas,
  VALIDATION_LIMITS,
} from '@/src/utils/validation';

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

function buildSanitizedPreferences(
  preferences: UserPreferencesData,
  includeNotificationSettings = true
): UserPreferencesData {
  const normalizedNotifications = normalizeNotificationSettings(
    preferences.notificationSettings,
    preferences.browserNotifications
  );

  const base: UserPreferencesData = {
    weekStartsOn: preferences.weekStartsOn === 'sunday' ? 'sunday' : 'monday',
    timeFormat: preferences.timeFormat === '12h' ? '12h' : '24h',
    emailReminders: Boolean(preferences.emailReminders),
    compactDensity: Boolean(preferences.compactDensity),
    theme: preferences.theme === 'dark' ? 'dark' : 'light',
    dateFormat:
      preferences.dateFormat === 'dd-mm-yyyy' || preferences.dateFormat === 'yyyy-mm-dd'
        ? preferences.dateFormat
        : 'id-long',
    browserNotifications: normalizedNotifications.enabled,
  };

  if (includeNotificationSettings) {
    base.notificationSettings = normalizedNotifications;
  }

  return base;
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

  const sanitizedPreferences = buildSanitizedPreferences(payload.preferences, true);
  if (sanitizedPreferences.notificationSettings) {
    writeLocalNotificationSettingsFallback(authUser.uid, sanitizedPreferences.notificationSettings);
  }

  const writeAccountDoc = async (prefs: UserPreferencesData) => {
    if (!existingDoc) {
      await setDoc(doc(firestore, 'users', authUser.uid), {
        uid: authUser.uid,
        email: authUser.email ?? '',
        profile: sanitizedProfile,
        preferences: prefs,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(firestore, 'users', authUser.uid), {
        profile: sanitizedProfile,
        preferences: prefs,
        updatedAt: serverTimestamp(),
      });
    }
  };

  try {
    await updateProfile(authUser, {
      displayName: sanitizedProfile.displayName,
      photoURL: sanitizedPhotoUrl || '',
    });

    try {
      await writeAccountDoc(sanitizedPreferences);
    } catch (innerError) {
      if (isPermissionDeniedError(innerError)) {
        const legacyPrefs = buildSanitizedPreferences(payload.preferences, false);
        await writeAccountDoc(legacyPrefs);
      } else {
        throw innerError;
      }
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
  const sanitizedPreferences = buildSanitizedPreferences(preferences, true);
  if (sanitizedPreferences.notificationSettings) {
    writeLocalNotificationSettingsFallback(userId, sanitizedPreferences.notificationSettings);
  }

  try {
    try {
      await updateDoc(doc(firestore, 'users', userId), {
        preferences: sanitizedPreferences,
        updatedAt: serverTimestamp(),
      });
    } catch (innerError) {
      if (isPermissionDeniedError(innerError)) {
        const legacyPrefs = buildSanitizedPreferences(preferences, false);
        await updateDoc(doc(firestore, 'users', userId), {
          preferences: legacyPrefs,
          updatedAt: serverTimestamp(),
        });
      } else {
        throw innerError;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
