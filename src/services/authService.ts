import {
  createUserWithEmailAndPassword,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '@/src/config/firebase';
import { getFirebaseAuthErrorMessage } from '@/src/utils/validation';

function requireAuthInstance() {
  if (!isFirebaseConfigured || !auth) {
    throw {
      code: 'app/firebase-unconfigured',
      message: 'Konfigurasi Firebase belum tersedia. Periksa firebase-applet-config.json atau .env Anda.',
    };
  }
  return auth;
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  const authInstance = requireAuthInstance();
  try {
    const credential = await signInWithEmailAndPassword(authInstance, email.trim(), password);
    return credential.user;
  } catch (error) {
    throw getFirebaseAuthErrorMessage(error);
  }
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName?: string
): Promise<User> {
  const authInstance = requireAuthInstance();
  try {
    const credential = await createUserWithEmailAndPassword(authInstance, email.trim(), password);
    if (displayName && displayName.trim().length >= 2) {
      await updateProfile(credential.user, { displayName: displayName.trim() });
    }
    await sendEmailVerification(credential.user);
    return credential.user;
  } catch (error) {
    throw getFirebaseAuthErrorMessage(error);
  }
}

export async function resendVerificationEmail(user: User): Promise<void> {
  requireAuthInstance();
  try {
    await sendEmailVerification(user);
  } catch (error) {
    throw getFirebaseAuthErrorMessage(error);
  }
}

export async function refreshAuthUser(user: User): Promise<User> {
  requireAuthInstance();
  try {
    await reload(user);
    await user.getIdToken(true);
    return user;
  } catch (error) {
    throw getFirebaseAuthErrorMessage(error);
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  const authInstance = requireAuthInstance();
  try {
    await sendPasswordResetEmail(authInstance, email.trim());
  } catch (error) {
    throw getFirebaseAuthErrorMessage(error);
  }
}

export async function logoutUser(): Promise<void> {
  const authInstance = requireAuthInstance();
  try {
    await signOut(authInstance);
  } catch (error) {
    throw getFirebaseAuthErrorMessage(error);
  }
}
