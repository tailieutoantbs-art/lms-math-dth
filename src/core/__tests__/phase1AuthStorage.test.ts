import { beforeEach, describe, expect, it } from 'vitest';
import {
  canAccessZone,
  canModifyOrDeleteResource,
  getPermissionsForRole,
  isSelfRegisterRoleAllowed,
} from '@core/auth/rbac';
import {
  getSparkUsagePercentages,
  loadDailyQuotaTelemetry,
  recordQuotaEvent,
} from '@core/storage/quotaTelemetry';
import {
  buildGasRequestBody,
  DEFAULT_SHEETS_SYNC_CONFIG,
  UNIFIED_GAS_TEMPLATE,
} from '@core/storage/sheetsSync';
import {
  appendLocalAuditLog,
  exportWorkspaceBackup,
  kvGet,
  kvSet,
  listLocalAuditLogs,
  listLocalQuestions,
  putQuestionIncremental,
  resetMemoryStoreForTests,
  restoreWorkspaceBackup,
} from '@core/storage/unifiedIdb';
import { legacyBankQToUnifiedV4 } from '@core/adapters/legacyMigration';
import { tokenizeMathText } from '@ui/MathText';

describe('Phase 1 — SSO RBAC, 4-Layer Storage, GAS Bridge & Rich Media Math', () => {
  beforeEach(() => {
    localStorage.clear();
    resetMemoryStoreForTests();
  });

  it('enforces strict 7-role RBAC matrix and strips all permissions when account is locked', () => {
    const admin = getPermissionsForRole('super_admin', true);
    expect(admin.canManageRoles).toBe(true);
    expect(admin.canAccessAdmin).toBe(true);
    expect(admin.canApproveBankReview).toBe(true);

    const deptHead = getPermissionsForRole('dept_head', true);
    expect(deptHead.canAccessAdmin).toBe(true);
    expect(deptHead.canManageRoles).toBe(false);
    expect(deptHead.canApproveBankReview).toBe(true);

    const teacher = getPermissionsForRole('teacher', true);
    expect(teacher.canManageBank).toBe(true);
    expect(teacher.canAccessAdmin).toBe(false);
    expect(teacher.canManageClasses).toBe(true);

    const student = getPermissionsForRole('student', true);
    expect(student.canManageBank).toBe(false);
    expect(student.canManageExams).toBe(false);
    expect(student.canAccessAdmin).toBe(false);

    // Locked super_admin loses ALL permissions immediately
    const lockedAdmin = getPermissionsForRole('super_admin', false);
    expect(lockedAdmin.canManageRoles).toBe(false);
    expect(lockedAdmin.canManageBank).toBe(false);
  });

  it('blocks self-registration for privileged roles', () => {
    expect(isSelfRegisterRoleAllowed('student')).toBe(true);
    expect(isSelfRegisterRoleAllowed('parent')).toBe(true);
    expect(isSelfRegisterRoleAllowed('community')).toBe(true);
    expect(isSelfRegisterRoleAllowed('teacher')).toBe(false);
    expect(isSelfRegisterRoleAllowed('dept_head')).toBe(false);
    expect(isSelfRegisterRoleAllowed('super_admin')).toBe(false);
  });

  it('enforces login-required zones for guests and teacher ownership vs shared assets', () => {
    // Guests (unauthenticated / thí sinh tự do) can ONLY access overview, exam-grading, gamification-3d, community
    expect(canAccessZone('overview', ['student', 'community'], false, 'community')).toBe(true);
    expect(canAccessZone('exam-grading', ['teacher', 'student', 'community'], false, 'community')).toBe(true);
    expect(canAccessZone('gamification-3d', ['teacher', 'student', 'community'], false, 'community')).toBe(true);
    expect(canAccessZone('community', ['teacher', 'student', 'community'], false, 'community')).toBe(true);
    expect(canAccessZone('authoring', ['super_admin', 'dept_head', 'teacher', 'assistant'], false, 'community')).toBe(false);
    expect(canAccessZone('student-lms', ['super_admin', 'dept_head', 'teacher', 'student', 'parent'], false, 'community')).toBe(false);
    expect(canAccessZone('video-stem', ['super_admin', 'dept_head', 'teacher'], false, 'community')).toBe(false);
    expect(canAccessZone('system', ['super_admin', 'dept_head', 'teacher'], false, 'community')).toBe(false);

    // Authorized teacher can access system/authoring/video-stem ONLY when authenticated
    expect(canAccessZone('system', ['super_admin', 'dept_head', 'teacher'], true, 'teacher', true)).toBe(true);
    expect(canAccessZone('system', ['super_admin', 'dept_head', 'teacher'], true, 'student', true)).toBe(false);
    expect(canAccessZone('system', ['super_admin', 'dept_head', 'teacher'], true, 'teacher', false)).toBe(false);

    // Ownership vs Shared Assets:
    // 1. Super Admin can modify/delete shared & other teachers' assets
    expect(
      canModifyOrDeleteResource({
        isAuthenticated: true,
        role: 'super_admin',
        currentUid: 'admin_1',
        ownerUid: 'system',
        isShared: true,
      })
    ).toBe(true);

    // 2. Authorized teacher CANNOT modify/delete shared/system assets or another teacher's assets
    expect(
      canModifyOrDeleteResource({
        isAuthenticated: true,
        role: 'teacher',
        currentUid: 'gv_A',
        ownerUid: 'system',
        isShared: true,
      })
    ).toBe(false);
    expect(
      canModifyOrDeleteResource({
        isAuthenticated: true,
        role: 'teacher',
        currentUid: 'gv_A',
        ownerUid: 'gv_B',
        isShared: false,
      })
    ).toBe(false);

    // 3. Authorized teacher CAN modify/delete assets they created themselves
    expect(
      canModifyOrDeleteResource({
        isAuthenticated: true,
        role: 'teacher',
        currentUid: 'gv_A',
        ownerUid: 'gv_A',
        isShared: false,
      })
    ).toBe(true);

    // 4. Unauthenticated guest or student can NEVER modify/delete persisted assets
    expect(
      canModifyOrDeleteResource({
        isAuthenticated: false,
        role: 'teacher',
        currentUid: 'gv_A',
        ownerUid: 'gv_A',
        isShared: false,
      })
    ).toBe(false);
    expect(
      canModifyOrDeleteResource({
        isAuthenticated: true,
        role: 'student',
        currentUid: 'hs_1',
        ownerUid: 'hs_1',
        isShared: false,
      })
    ).toBe(false);
  });

  it('performs incremental IndexedDB storage, strips secrets on backup export, and restores cleanly', async () => {
    await kvSet('theme', 'studio-dark');
    await kvSet('gemini_api_key', 'SECRET_KEY_MUST_NOT_EXPORT');

    const q1 = legacyBankQToUnifiedV4({
      id: 'T12C01B01-NB-MC-999',
      grade: 12,
      question: 'Tìm đạo hàm $y=x^3$.',
      options: ['$3x^2$', '$x^2$', '$3x$', '$x^3$'],
      answer: 'A',
    });
    await putQuestionIncremental(q1);
    await appendLocalAuditLog({
      id: 'aud_test_1',
      actorUid: 'u1',
      actorEmail: 'gv@tbs.edu.vn',
      action: 'TEST_EVENT',
      detail: 'Ghi thử nhật ký',
      timestamp: Date.now(),
    });

    const backup = await exportWorkspaceBackup({ stripSecrets: true });
    expect(backup.schema).toBe('tbs-universe-backup/v4');
    expect(backup.kv['theme']).toBe('studio-dark');
    expect(backup.kv['gemini_api_key']).toBeUndefined();
    expect(backup.questions).toHaveLength(1);
    expect((await listLocalAuditLogs(10)).length).toBe(1);

    resetMemoryStoreForTests();
    const res = await restoreWorkspaceBackup(backup, 'replace');
    expect(res.questionsRestored).toBe(1);
    expect(await kvGet<string>('theme')).toBe('studio-dark');
    expect((await listLocalQuestions())[0]?.id).toBe('T12C01B01-NB-MC-999');
  });

  it('tracks Spark daily quota telemetry and computes static CDN cache savings', () => {
    recordQuotaEvent('firestoreReads', 10);
    recordQuotaEvent('staticCdnHits', 90);
    const snap = loadDailyQuotaTelemetry();
    const pct = getSparkUsagePercentages(snap);
    expect(snap.firestoreReads).toBe(10);
    expect(snap.staticCdnHits).toBe(90);
    expect(pct.cacheSavingsPct).toBe(90);
    expect(pct.readPct).toBeLessThan(1);
  });

  it('builds valid Unified GAS v4 payloads and tokenizes rich MathText media tags', () => {
    const body = JSON.parse(
      buildGasRequestBody('ping', { ...DEFAULT_SHEETS_SYNC_CONFIG, gasSecret: 'sec123' })
    );
    expect(body.schema).toBe('tbs-gas-bridge/v4');
    expect(body.action).toBe('ping');
    expect(body.secret).toBe('sec123');
    expect(UNIFIED_GAS_TEMPLATE).toContain('API_SECRET');

    const tokens = tokenizeMathText(
      'Đồ thị $y=f(x)$ như hình [Hình: https://drive.google.com/file/d/1SF1FZAyt_QvRbIgljgNKOV6dckjHzEzm/view] và [Video: https://youtu.be/dQw4w9WgXcQ]'
    );
    expect(tokens.some((t) => t.kind === 'inline' && t.value === 'y=f(x)')).toBe(true);
    expect(tokens.some((t) => t.kind === 'image')).toBe(true);
    expect(tokens.some((t) => t.kind === 'video')).toBe(true);
  });
});
