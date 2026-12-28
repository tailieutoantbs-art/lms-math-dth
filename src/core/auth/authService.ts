import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { getUnifiedAuth, getUnifiedFirestore } from '@core/firebase/firebaseConfig';
import { UnifiedUserSchema, type UnifiedUser, type UserRole } from '@core/schemas';
import { isSelfRegisterRoleAllowed } from './rbac';
import { recordQuotaEvent } from '@core/storage/quotaTelemetry';
import { appendLocalAuditLog, type AuditLogEntry } from '@core/storage/unifiedIdb';

export interface RegisterInput {
  email: string;
  password: string;
  displayName: string;
  role: UserRole;
}

export function subscribeAuthState(cb: (user: User | null) => void): () => void {
  const auth = getUnifiedAuth();
  return onAuthStateChanged(auth, cb);
}

/**
 * Fetches server-authoritative role document from `/user_roles/{uid}`.
 * If missing for a freshly signed-in Google user, returns `null` so UI can
 * auto-provision a non-privileged role (`student` / `community`) or display
 * super_admin setup instructions.
 */
export async function fetchUserRoleProfile(uid: string): Promise<UnifiedUser | null> {
  const db = getUnifiedFirestore();
  const snap = await getDoc(doc(db, 'user_roles', uid));
  recordQuotaEvent('firestoreReads', 1);
  if (!snap.exists()) return null;
  const parsed = UnifiedUserSchema.safeParse({
    school: 'Trường TH–THCS–THPT Thanh Bình (TBS)',
    ...snap.data(),
  });
  return parsed.success ? parsed.data : null;
}

/**
 * Self-provisions a safe non-privileged role doc (`student`, `parent`, or `community`)
 * strictly complying with firestore.rules anti-escalation constraints.
 */
export async function ensureSelfRoleProfile(
  user: User,
  requestedRole: UserRole = 'student'
): Promise<UnifiedUser> {
  const existing = await fetchUserRoleProfile(user.uid);
  if (existing) return existing;

  const safeRole: UserRole = isSelfRegisterRoleAllowed(requestedRole) ? requestedRole : 'student';
  const now = Date.now();
  const email = (user.email || '').trim().toLowerCase();
  const displayName = (user.displayName || email.split('@')[0] || 'Thành viên TBS').slice(0, 120);

  const docPayload = {
    uid: user.uid,
    email,
    displayName,
    role: safeRole,
    active: true,
    assignedClasses: [] as string[],
    createdAt: now,
    updatedAt: now,
  };

  const db = getUnifiedFirestore();
  await setDoc(doc(db, 'user_roles', user.uid), docPayload);
  recordQuotaEvent('firestoreWrites', 1);

  return UnifiedUserSchema.parse({
    ...docPayload,
    school: 'Trường TH–THCS–THPT Thanh Bình (TBS)',
  });
}

export async function signInWithGoogleSSO(): Promise<{ user: User; profile: UnifiedUser | null }> {
  const auth = getUnifiedAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  let profile = await fetchUserRoleProfile(cred.user.uid);
  if (!profile) {
    profile = await ensureSelfRoleProfile(cred.user, 'community');
  }
  await logSecurityAudit({
    actorUid: cred.user.uid,
    actorEmail: cred.user.email || '',
    action: 'AUTH_LOGIN_GOOGLE',
    detail: `Đăng nhập Google SSO (${profile.role})`,
  });
  return { user: cred.user, profile };
}

export async function signInWithEmailSSO(
  email: string,
  password: string
): Promise<{ user: User; profile: UnifiedUser | null }> {
  const auth = getUnifiedAuth();
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  const profile = await fetchUserRoleProfile(cred.user.uid);
  await logSecurityAudit({
    actorUid: cred.user.uid,
    actorEmail: cred.user.email || email.trim(),
    action: 'AUTH_LOGIN_EMAIL',
    detail: `Đăng nhập Email/Password (${profile?.role ?? 'chưa gán /user_roles'})`,
  });
  return { user: cred.user, profile };
}

export async function registerSelfAccount(input: RegisterInput): Promise<{ user: User; profile: UnifiedUser }> {
  if (!isSelfRegisterRoleAllowed(input.role)) {
    throw new Error('Vai trò quản trị/giáo viên chỉ được cấp bởi Super Admin qua /user_roles.');
  }
  if (input.password.length < 8) {
    throw new Error('Mật khẩu phải có ít nhất 8 ký tự.');
  }
  const auth = getUnifiedAuth();
  const cred = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
  const cleanName = input.displayName.trim().slice(0, 120);
  if (cleanName) {
    await updateProfile(cred.user, { displayName: cleanName });
  }
  const profile = await ensureSelfRoleProfile(cred.user, input.role);
  await logSecurityAudit({
    actorUid: cred.user.uid,
    actorEmail: input.email.trim(),
    action: 'AUTH_REGISTER',
    detail: `Đăng ký mới vai trò ${profile.role}`,
  });
  return { user: cred.user, profile };
}

export async function sendResetPasswordEmail(email: string): Promise<void> {
  const auth = getUnifiedAuth();
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutSSO(actorUid?: string, actorEmail?: string): Promise<void> {
  const auth = getUnifiedAuth();
  await signOut(auth);
  if (actorUid) {
    await logSecurityAudit({
      actorUid,
      actorEmail: actorEmail || '',
      action: 'AUTH_LOGOUT',
      detail: 'Đăng xuất khỏi phiên làm việc',
    });
  }
}

/**
 * Admin-only: lists all role records from `/user_roles`.
 */
export async function listAllUserRoles(): Promise<UnifiedUser[]> {
  const db = getUnifiedFirestore();
  const snap = await getDocs(query(collection(db, 'user_roles'), orderBy('updatedAt', 'desc'), limit(200)));
  recordQuotaEvent('firestoreReads', Math.max(1, snap.size));
  const out: UnifiedUser[] = [];
  snap.forEach((d) => {
    const parsed = UnifiedUserSchema.safeParse({
      school: 'Trường TH–THCS–THPT Thanh Bình (TBS)',
      ...d.data(),
    });
    if (parsed.success) out.push(parsed.data);
  });
  return out;
}

/**
 * Super-Admin-only: creates or updates a user role assignment in `/user_roles/{uid}`.
 */
export async function upsertUserRoleAdmin(
  actor: { uid: string; email: string },
  target: {
    uid: string;
    email: string;
    displayName: string;
    role: UserRole;
    active: boolean;
    assignedClasses: string[];
    createdAt?: number;
  }
): Promise<void> {
  const db = getUnifiedFirestore();
  const now = Date.now();
  const ref = doc(db, 'user_roles', target.uid.trim());
  const existing = await getDoc(ref);
  recordQuotaEvent('firestoreReads', 1);

  if (existing.exists()) {
    await updateDoc(ref, {
      displayName: target.displayName.trim().slice(0, 120),
      role: target.role,
      active: target.active,
      assignedClasses: target.assignedClasses.slice(0, 50),
      updatedAt: now,
    });
  } else {
    await setDoc(ref, {
      uid: target.uid.trim(),
      email: target.email.trim().toLowerCase(),
      displayName: target.displayName.trim().slice(0, 120),
      role: target.role,
      active: target.active,
      assignedClasses: target.assignedClasses.slice(0, 50),
      createdAt: target.createdAt ?? now,
      updatedAt: now,
    });
  }
  recordQuotaEvent('firestoreWrites', 1);

  await logSecurityAudit({
    actorUid: actor.uid,
    actorEmail: actor.email,
    action: 'RBAC_UPSERT_USER',
    detail: `Cập nhật ${target.email} -> ${target.role} (active=${target.active}, lớp=${target.assignedClasses.join(',') || 'trống'})`,
  });
}

export async function logSecurityAudit(entry: {
  actorUid: string;
  actorEmail: string;
  action: string;
  detail: string;
}): Promise<AuditLogEntry> {
  const record: AuditLogEntry = {
    id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    actorUid: entry.actorUid,
    actorEmail: entry.actorEmail,
    action: entry.action,
    detail: entry.detail.slice(0, 400),
    timestamp: Date.now(),
  };

  await appendLocalAuditLog(record);

  // Best-effort cloud append to immutable /audit_logs/{logId} when signed in
  try {
    const auth = getUnifiedAuth();
    if (auth.currentUser && auth.currentUser.uid === entry.actorUid) {
      const db = getUnifiedFirestore();
      await setDoc(doc(db, 'audit_logs', record.id), {
        id: record.id,
        actorUid: record.actorUid,
        action: record.action,
        detail: record.detail,
        createdAt: record.timestamp,
      });
      recordQuotaEvent('firestoreWrites', 1);
    }
  } catch {
    // Offline or rules not deployed yet — safely retained in local IndexedDB audit log
  }

  return record;
}

export function formatFirebaseAuthError(err: unknown): string {
  const code = typeof err === 'object' && err && 'code' in err ? String((err as { code: string }).code) : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email hoặc mật khẩu không chính xác.';
    case 'auth/email-already-in-use':
      return 'Email này đã được đăng ký tài khoản.';
    case 'auth/weak-password':
      return 'Mật khẩu quá yếu (cần tối thiểu 8 ký tự).';
    case 'auth/popup-closed-by-user':
      return 'Cửa sổ đăng nhập Google đã đóng trước khi hoàn tất.';
    case 'auth/too-many-requests':
      return 'Quá nhiều lần thử thất bại. Vui lòng chờ vài phút rồi thử lại.';
    case 'auth/network-request-failed':
      return 'Lỗi kết nối mạng. Kiểm tra Internet và thử lại.';
    case 'permission-denied':
      return 'Không có quyền thực hiện thao tác này theo Firestore Security Rules.';
    default:
      return err instanceof Error ? err.message : 'Đã xảy ra lỗi xác thực không xác định.';
  }
}
