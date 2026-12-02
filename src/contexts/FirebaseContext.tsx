import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';

const OWNER_ADMIN_EMAIL = 'autoclipping1@gmail.com';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isAdminEmail: boolean;
  authError: string;
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue>({
  user: null,
  authReady: false,
  isAdminEmail: false,
  authError: '',
  signInWithGoogle: async () => null,
  signOutUser: async () => {},
});

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async (): Promise<User | null> => {
    setAuthError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/unauthorized-domain' && typeof window !== 'undefined') {
        setAuthError(
          `Domain "${window.location.hostname}" is not authorized in Firebase Auth. Add "${window.location.hostname}" under Firebase Console → Authentication → Settings → Authorized domains, then try again.`
        );
        return null;
      }
      if (code === 'auth/popup-blocked') {
        setAuthError('Sign-in popup was blocked by your browser. Please allow popups and try again.');
        return null;
      }
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in was cancelled before completing verification.');
        return null;
      }
      const message =
        error instanceof Error ? error.message : 'Unable to complete Google sign-in.';
      setAuthError(message);
      return null;
    }
  };

  const signOutUser = async (): Promise<void> => {
    setAuthError('');
    await signOut(auth);
  };

  const isAdminEmail = Boolean(
    user?.emailVerified && user.email?.toLowerCase() === OWNER_ADMIN_EMAIL
  );

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        isAdminEmail,
        authError,
        signInWithGoogle,
        signOutUser,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  return useContext(FirebaseContext);
}
