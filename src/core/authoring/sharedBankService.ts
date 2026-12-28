import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { getUnifiedFirestore } from '@core/firebase/firebaseConfig';
import type { DepartmentWorkspace, UnifiedQuestion } from '@core/schemas';
import { recordQuotaEvent } from '@core/storage/quotaTelemetry';

/**
 * TBS Math Universe — Hardened Shared Department Bank Service (`/shared_banks/{teamId}`)
 *
 * Uses the security-hardened private `/shared_banks/{teamId}/invites/{inviteCode}`
 * subcollection so invite codes are NEVER stored on the readable team document.
 */

export function generateRandomInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'TBS-';
  for (let i = 0; i < 10; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export async function createSharedDepartmentBank(params: {
  teamId: string;
  name: string;
  school: string;
  ownerUid: string;
  ownerName: string;
}): Promise<{ workspace: DepartmentWorkspace; secretInviteCode: string }> {
  const db = getUnifiedFirestore();
  const now = Date.now();
  const cleanTeamId = params.teamId.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
  const secretInviteCode = generateRandomInviteCode();

  const batch = writeBatch(db);
  const bankRef = doc(db, 'shared_banks', cleanTeamId);
  const memberRef = doc(db, 'shared_banks', cleanTeamId, 'members', params.ownerUid);
  const inviteRef = doc(db, 'shared_banks', cleanTeamId, 'invites', secretInviteCode);

  const workspace: DepartmentWorkspace = {
    id: cleanTeamId,
    name: params.name.trim(),
    school: params.school.trim(),
    ownerUid: params.ownerUid,
    ownerName: params.ownerName.trim(),
    createdAt: now,
  };

  batch.set(bankRef, workspace);
  batch.set(memberRef, {
    uid: params.ownerUid,
    displayName: params.ownerName.trim(),
    role: 'owner',
    joinedAt: now,
  });
  batch.set(inviteRef, {
    active: true,
    defaultRole: 'editor',
    createdAt: now,
    expiresAt: now + 30 * 24 * 60 * 60 * 1000, // 30 days
  });

  await batch.commit();
  recordQuotaEvent('firestoreWrites', 3);

  return { workspace, secretInviteCode };
}

export async function joinSharedDepartmentBank(params: {
  teamId: string;
  inviteCode: string;
  uid: string;
  displayName: string;
}): Promise<DepartmentWorkspace> {
  const db = getUnifiedFirestore();
  const cleanTeamId = params.teamId.trim().toLowerCase();
  const bankSnap = await getDoc(doc(db, 'shared_banks', cleanTeamId));
  recordQuotaEvent('firestoreReads', 1);
  if (!bankSnap.exists()) {
    throw new Error(`Không tìm thấy Tổ chuyên môn "${cleanTeamId}".`);
  }

  // Verified server-side by firestore.rules checking exists(.../invites/{inviteCode})
  await setDoc(doc(db, 'shared_banks', cleanTeamId, 'members', params.uid), {
    uid: params.uid,
    displayName: params.displayName.trim(),
    role: 'editor',
    inviteCodeUsed: params.inviteCode.trim(),
    joinedAt: Date.now(),
  });
  recordQuotaEvent('firestoreWrites', 1);

  return bankSnap.data() as DepartmentWorkspace;
}

export async function listSharedBankQuestions(teamId: string): Promise<UnifiedQuestion[]> {
  const db = getUnifiedFirestore();
  const snap = await getDocs(
    query(collection(db, 'shared_banks', teamId, 'questions'), orderBy('updatedAt', 'desc'), limit(200))
  );
  recordQuotaEvent('firestoreReads', Math.max(1, snap.size));
  const out: UnifiedQuestion[] = [];
  snap.forEach((d) => {
    out.push(d.data() as UnifiedQuestion);
  });
  return out;
}
