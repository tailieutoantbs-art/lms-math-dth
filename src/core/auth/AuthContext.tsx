import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { User } from 'firebase/auth';
import type { UnifiedUser, UserRole } from '@core/schemas';
import {
  fetchUserRoleProfile,
  formatFirebaseAuthError,
  registerSelfAccount,
  sendResetPasswordEmail,
  signInWithEmailSSO,
  signInWithGoogleSSO,
  signOutSSO,
  subscribeAuthState,
  type RegisterInput,
} from './authService';
import { getPermissionsForRole, isStaffRole, type RolePermissions } from './rbac';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UnifiedUser | null;
  isAuthenticated: boolean;
  isAccountActive: boolean;
  isFreeCandidate: boolean;
  isStaff: boolean;
  isSuperAdmin: boolean;
  effectiveRole: UserRole;
  permissions: RolePermissions;
  previewRole: UserRole | null;
  loading: boolean;
  authError: string | null;
  clearError: () => void;
  setPreviewRole: (role: UserRole | null) => void;
  loginGoogle: () => Promise<boolean>;
  loginEmail: (email: string, password: string) => Promise<boolean>;
  register: (input: RegisterInput) => Promise<boolean>;
  requestPasswordReset: (email: string) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UnifiedUser | null>(null);
  const [previewRole, setPreviewRoleState] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const refreshProfile = useCallback(async () => {
    if (!firebaseUser) {
      setProfile(null);
      return;
    }
    try {
      const p = await fetchUserRoleProfile(firebaseUser.uid);
      setProfile(p);
    } catch {
      // Keep existing profile when offline
    }
  }, [firebaseUser]);

  useEffect(() => {
    const unsub = subscribeAuthState(async (user) => {
      setFirebaseUser(user);
      if (user) {
        setPreviewRoleState(null);
        try {
          const p = await fetchUserRoleProfile(user.uid);
          setProfile(p);
        } catch {
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const isAuthenticated = Boolean(firebaseUser);
  const isOwnerEmail =
    isAuthenticated &&
    (firebaseUser?.email ?? '').trim().toLowerCase() === 'tailieutoantbs@gmail.com' &&
    profile?.active !== false;

  // STRICT SECURITY: Only an authenticated super_admin (or verified system owner)
  // may preview other UI roles. Unauthenticated visitors ALWAYS stay in guest/free-candidate mode.
  const canUsePreview = isAuthenticated && (profile?.role === 'super_admin' || isOwnerEmail);
  const effectiveRole: UserRole = !isAuthenticated
    ? 'community'
    : canUsePreview && previewRole
      ? previewRole
      : isOwnerEmail
        ? 'super_admin'
        : profile?.role ?? 'community';

  const isAccountActive = isAuthenticated ? profile?.active !== false : true;
  const isFreeCandidate = !isAuthenticated;
  const isStaff = isAuthenticated && isAccountActive && isStaffRole(effectiveRole);
  const isSuperAdmin = isAuthenticated && isAccountActive && effectiveRole === 'super_admin';

  const permissions = useMemo(
    () => getPermissionsForRole(effectiveRole, isAuthenticated && isAccountActive),
    [effectiveRole, isAuthenticated, isAccountActive]
  );

  const setPreviewRole = useCallback(
    (role: UserRole | null) => {
      if (!canUsePreview) return;
      setPreviewRoleState(role);
    },
    [canUsePreview]
  );

  const loginGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const { user, profile: loaded } = await signInWithGoogleSSO();
      setFirebaseUser(user);
      setProfile(loaded);
      setPreviewRoleState(null);
      return true;
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
      return false;
    }
  }, []);

  const loginEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    try {
      const { user, profile: loaded } = await signInWithEmailSSO(email, password);
      setFirebaseUser(user);
      setProfile(loaded);
      setPreviewRoleState(null);
      return true;
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
      return false;
    }
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    setAuthError(null);
    try {
      const { user, profile: loaded } = await registerSelfAccount(input);
      setFirebaseUser(user);
      setProfile(loaded);
      setPreviewRoleState(null);
      return true;
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
      return false;
    }
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    setAuthError(null);
    try {
      await sendResetPasswordEmail(email);
      return true;
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
      return false;
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOutSSO(firebaseUser?.uid, firebaseUser?.email ?? undefined);
    setFirebaseUser(null);
    setProfile(null);
    setPreviewRoleState(null);
  }, [firebaseUser]);

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseUser,
      profile,
      isAuthenticated,
      isAccountActive,
      isFreeCandidate,
      isStaff,
      isSuperAdmin,
      effectiveRole,
      permissions,
      previewRole: canUsePreview ? previewRole : null,
      loading,
      authError,
      clearError: () => setAuthError(null),
      setPreviewRole,
      loginGoogle,
      loginEmail,
      register,
      requestPasswordReset,
      logout,
      refreshProfile,
    }),
    [
      firebaseUser,
      profile,
      isAuthenticated,
      isAccountActive,
      isFreeCandidate,
      isStaff,
      isSuperAdmin,
      effectiveRole,
      permissions,
      canUsePreview,
      previewRole,
      loading,
      authError,
      setPreviewRole,
      loginGoogle,
      loginEmail,
      register,
      requestPasswordReset,
      logout,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
