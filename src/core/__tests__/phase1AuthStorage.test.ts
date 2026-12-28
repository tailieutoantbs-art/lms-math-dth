import { beforeEach, describe, expect, it } from 'vitest';
import { getPermissionsForRole, isSelfRegisterRoleAllowed } from '@core/auth/rbac';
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
