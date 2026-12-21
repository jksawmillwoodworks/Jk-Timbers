import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  GoogleAuthProvider,
  deleteUser,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../firebase';
import { apiRequest } from '../utils/api';

const AuthContext = createContext(null);
const STORAGE_KEY = 'jktraderswoodworks-profile';

// Communication preferences shown on the Notifications page. Order-related
// alerts default on; marketing defaults off.
export const DEFAULT_NOTIFICATIONS = {
  orderUpdates: true,
  deliveryAlerts: true,
  backInStock: false,
  promotions: false,
  newsletter: false,
};

function loadProfile(uid) {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}:${uid}`);
    if (raw) return JSON.parse(raw);
  } catch {
    return {};
  }
  return {};
}

function normalise(details = {}) {
  return {
    firstName: (details.firstName || '').trim(),
    lastName: (details.lastName || '').trim(),
    email: (details.email || '').trim(),
    phone: (details.phone || '').trim(),
    address: (details.address || '').trim(),
    memberSince: details.memberSince || new Date().toISOString(),
    notifications: { ...DEFAULT_NOTIFICATIONS, ...(details.notifications || {}) },
    paymentMethods: Array.isArray(details.paymentMethods) ? details.paymentMethods : [],
  };
}

function saveProfile(uid, profile) {
  try {
    localStorage.setItem(`${STORAGE_KEY}:${uid}`, JSON.stringify(profile));
  } catch {
    // Firebase remains the source of truth for authentication.
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return undefined;
    }

    return onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      try {
        const [token, profile] = await Promise.all([
          firebaseUser.getIdTokenResult(),
          Promise.resolve(loadProfile(firebaseUser.uid)),
        ]);
        const [firstName = '', ...lastNames] = (firebaseUser.displayName || '').split(' ');
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          firstName: profile.firstName || firstName,
          lastName: profile.lastName || lastNames.join(' '),
          phone: profile.phone || '',
          address: profile.address || '',
          memberSince: profile.memberSince || firebaseUser.metadata.creationTime,
          notifications: { ...DEFAULT_NOTIFICATIONS, ...(profile.notifications || {}) },
          paymentMethods: Array.isArray(profile.paymentMethods) ? profile.paymentMethods : [],
        });
        setIsAdmin(token.claims.admin === true);
      } catch {
        setUser(null);
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });
  }, []);

  const loginWithGoogle = useCallback(async () => {
    if (!auth) throw new Error('Firebase is not configured. See the setup instructions.');
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(auth, provider);
  }, []);

  const updateUser = useCallback(
    (patch) =>
      setUser((prev) => {
        if (!prev) return prev;
        const next = normalise({ ...prev, ...patch });
        saveProfile(prev.uid, next);
        return { ...prev, ...next };
      }),
    []
  );

  const setNotifications = useCallback(
    (patch) => setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, notifications: { ...prev.notifications, ...patch } };
      saveProfile(prev.uid, next);
      return next;
    }),
    []
  );

  const addPaymentMethod = useCallback((method) => {
    setUser((prev) => {
      if (!prev) return prev;
      const existing = prev?.paymentMethods || [];
      const card = {
        id: `pm-${Date.now()}`,
        addedAt: new Date().toISOString(),
        ...method,
      };
      // First card added becomes the default automatically.
      const isDefault = existing.length === 0 || method.default;
      const next = isDefault
        ? [{ ...card, default: true }, ...existing.map((m) => ({ ...m, default: false }))]
        : [...existing, card];
      const updated = { ...prev, paymentMethods: next };
      saveProfile(prev.uid, updated);
      return updated;
    });
  }, []);

  const removePaymentMethod = useCallback((id) => {
    setUser((prev) => {
      if (!prev) return prev;
      const remaining = (prev?.paymentMethods || []).filter((m) => m.id !== id);
      // Keep a default around if any cards remain.
      if (remaining.length && !remaining.some((m) => m.default)) {
        remaining[0] = { ...remaining[0], default: true };
      }
      const updated = { ...prev, paymentMethods: remaining };
      saveProfile(prev.uid, updated);
      return updated;
    });
  }, []);

  const setDefaultPaymentMethod = useCallback((id) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        paymentMethods: (prev.paymentMethods || []).map((m) => ({
          ...m,
          default: m.id === id,
        })),
      };
      saveProfile(prev.uid, updated);
      return updated;
    });
  }, []);

  const logout = useCallback(async () => {
    if (auth) await signOut(auth);
  }, []);

  const logoutEverywhere = useCallback(async () => {
    if (!auth?.currentUser) return;
    await apiRequest('/api/account/sessions', { method: 'POST' });
    await signOut(auth);
  }, []);

  const deleteAccount = useCallback(async () => {
    if (!auth?.currentUser) return;
    const uid = auth.currentUser.uid;
    await deleteUser(auth.currentUser);
    try {
      localStorage.removeItem(`${STORAGE_KEY}:${uid}`);
      localStorage.removeItem('jktraderswoodworks-wishlist');
      localStorage.removeItem('jktraderswoodworks-cart');
    } catch {
      // The Firebase account is already deleted.
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin,
      authReady,
      isFirebaseConfigured,
      loginWithGoogle,
      logout,
      logoutEverywhere,
      updateUser,
      setNotifications,
      addPaymentMethod,
      removePaymentMethod,
      setDefaultPaymentMethod,
      deleteAccount,
    }),
    [
      user,
      isAdmin,
      authReady,
      loginWithGoogle,
      logout,
      logoutEverywhere,
      updateUser,
      setNotifications,
      addPaymentMethod,
      removePaymentMethod,
      setDefaultPaymentMethod,
      deleteAccount,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
