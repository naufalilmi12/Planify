import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  initError,
  isFirebaseConfigured,
  testFirestoreConnection,
} from '@/src/config/firebase';
import { logoutUser, refreshAuthUser } from '@/src/services/authService';
import { deactivateCurrentFcmToken } from '@/src/services/fcmService';
import { subscribeUserAccount } from '@/src/services/userService';
import type { FirebaseConnectionStatus } from '@/src/types/auth';
import type { ThemeMode, UserAccountDocument } from '@/src/types/user';

interface AuthContextValue {
  user: User | null;
  authRevision: number;
  userAccount: UserAccountDocument | null;
  authReady: boolean;
  profileLoading: boolean;
  connectionStatus: FirebaseConnectionStatus;
  configError: string | null;
  hasSeenOnboarding: boolean;
  completeOnboardingSession: () => void;
  applyThemeMode: (theme: ThemeMode) => void;
  refreshUser: () => Promise<User | null>;
  logout: () => Promise<void>;
  retryConnection: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authRevision, setAuthRevision] = useState(0);
  const [userAccount, setUserAccount] = useState<UserAccountDocument | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState<FirebaseConnectionStatus>(
    isFirebaseConfigured ? 'checking' : 'unconfigured'
  );
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem('planify_onboarding_seen') === '1';
    } catch {
      return false;
    }
  });

  const retryConnection = useCallback(async () => {
    if (!isFirebaseConfigured) {
      setConnectionStatus('unconfigured');
      return;
    }
    setConnectionStatus('checking');
    const status = await testFirestoreConnection();
    setConnectionStatus(status);
  }, []);

  useEffect(() => {
    retryConnection();
  }, [retryConnection]);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setUser(null);
      setUserAccount(null);
      setAuthReady(true);
      setProfileLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthRevision((rev) => rev + 1);
      setAuthReady(true);
      if (!firebaseUser) {
        setUserAccount(null);
        setProfileLoading(false);
      } else {
        setProfileLoading(true);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady || !user || !isFirebaseConfigured) {
      return;
    }

    setProfileLoading(true);
    const unsubscribe = subscribeUserAccount(
      user.uid,
      (docData) => {
        setUserAccount(docData);
        setProfileLoading(false);
      },
      () => {
        setProfileLoading(false);
      }
    );

    return () => unsubscribe();
  }, [authReady, user]);

  const applyThemeMode = useCallback((theme: ThemeMode) => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#29242A' : '#783B4B');
    }
  }, []);

  useEffect(() => {
    const activeTheme: ThemeMode =
      user && userAccount?.preferences?.theme === 'dark' ? 'dark' : 'light';
    applyThemeMode(activeTheme);
  }, [user, userAccount?.preferences?.theme, applyThemeMode]);

  const completeOnboardingSession = useCallback(() => {
    setHasSeenOnboarding(true);
    try {
      window.sessionStorage.setItem('planify_onboarding_seen', '1');
    } catch {
      // Ignore sessionStorage restrictions
    }
  }, []);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    if (!auth?.currentUser) return null;
    const updated = await refreshAuthUser(auth.currentUser);
    setUser(auth.currentUser);
    setAuthRevision((rev) => rev + 1);
    return updated;
  }, []);

  const logout = useCallback(async () => {
    if (auth?.currentUser?.uid) {
      await deactivateCurrentFcmToken(auth.currentUser.uid);
    }
    await logoutUser();
    setUser(null);
    setAuthRevision((rev) => rev + 1);
    setUserAccount(null);
    applyThemeMode('light');
  }, [applyThemeMode]);

  return (
    <AuthContext.Provider
      value={{
        user,
        authRevision,
        userAccount,
        authReady,
        profileLoading,
        connectionStatus,
        configError: initError,
        hasSeenOnboarding,
        completeOnboardingSession,
        applyThemeMode,
        refreshUser,
        logout,
        retryConnection,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
