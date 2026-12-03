import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  setPersistence,
  type Auth,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, type Firestore } from 'firebase/firestore';
import rawConfig from '@/firebase-applet-config.json';
import type { FirebaseConnectionStatus } from '@/src/types/auth';

export interface PlanifyFirebaseConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId: string;
  storageBucket?: string;
  messagingSenderId?: string;
}

const envConfig: Partial<PlanifyFirebaseConfig> = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || undefined,
  firestoreDatabaseId: import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || undefined,
};

export const firebaseConfig: PlanifyFirebaseConfig = {
  projectId: envConfig.projectId ?? rawConfig.projectId ?? '',
  appId: envConfig.appId ?? rawConfig.appId ?? '',
  apiKey: envConfig.apiKey ?? rawConfig.apiKey ?? '',
  authDomain: envConfig.authDomain ?? rawConfig.authDomain ?? '',
  firestoreDatabaseId: envConfig.firestoreDatabaseId ?? rawConfig.firestoreDatabaseId ?? '(default)',
  storageBucket: envConfig.storageBucket ?? rawConfig.storageBucket ?? '',
  messagingSenderId: envConfig.messagingSenderId ?? rawConfig.messagingSenderId ?? '',
};

const isPlaceholder = (val: string) =>
  !val ||
  val.trim() === '' ||
  val.includes('remixed-project-id') ||
  val.includes('MY_');

export const isFirebaseConfigured = Boolean(
  !isPlaceholder(firebaseConfig.apiKey) &&
    !isPlaceholder(firebaseConfig.authDomain) &&
    !isPlaceholder(firebaseConfig.projectId) &&
    !isPlaceholder(firebaseConfig.appId)
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let initError: string | null = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
      ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
      : getFirestore(app);

    setPersistence(auth, browserLocalPersistence).catch((err) => {
      console.warn('Unable to enforce browserLocalPersistence:', err);
    });
  } catch (err) {
    initError = err instanceof Error ? err.message : 'Gagal menginisialisasi Firebase SDK.';
    console.error('Firebase initialization error:', err);
  }
} else {
  initError = 'Konfigurasi Firebase belum tersedia atau masih menggunakan placeholder.';
}

export { app, auth, db, initError };

export async function testFirestoreConnection(): Promise<FirebaseConnectionStatus> {
  if (!isFirebaseConfigured || !db) {
    return 'unconfigured';
  }

  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return 'connected';
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('the client is offline')) {
      console.error('Firebase configuration or network check failed: client is offline.');
      return 'offline';
    }
    // Permission-denied or not-found still proves the Firestore server responded cleanly
    return 'connected';
  }
}
