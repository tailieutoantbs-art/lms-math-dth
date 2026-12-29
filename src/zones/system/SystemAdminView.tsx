import { useEffect, useState, type ChangeEvent } from 'react';
import {
  CheckCircle2,
  Cloud,
  Copy,
  Database,
  Download,
  FileCode2,
  HardDrive,
  RefreshCw,
  ShieldAlert,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AccountProvisioningPanel } from './AccountProvisioningPanel';
import { useAuth } from '@core/auth/AuthContext';
import { ZoneHeader, type ZoneTab } from '@ui/ZoneHeader';
import {
  formatFirebaseAuthError,
  listAllUserRoles,
  logSecurityAudit,
  upsertUserRoleAdmin,
} from '@core/auth/authService';
import { ROLE_META } from '@core/auth/rbac';
import type { UnifiedUser, UserRole } from '@core/schemas';
import {
  getSparkUsagePercentages,
  loadDailyQuotaTelemetry,
  SPARK_DAILY_LIMITS,
  type DailyQuotaSnapshot,
} from '@core/storage/quotaTelemetry';
import {
  callUnifiedGas,
  loadSheetsSyncConfig,
  saveSheetsSyncConfig,
  UNIFIED_GAS_TEMPLATE,
  type SheetsSyncConfig,
} from '@core/storage/sheetsSync';
import {
  loadMediaCdnSettings,
  resolveMathImageUrls,
  saveMediaCdnSettings,
  UNIFIED_STORAGE_REGISTRY,
  type MediaCdnSettings,
} from '@core/storage/storageArchitecture';
import {
  estimateStorageUsage,
  exportWorkspaceBackup,
  listLocalAuditLogs,
  restoreWorkspaceBackup,
  type AuditLogEntry,
  type WorkspaceBackupBundle,
} from '@core/storage/unifiedIdb';

type AdminTab = 'accounts' | 'rbac' | 'storage' | 'sheets' | 'backup';

export function SystemAdminView() {
  const { firebaseUser, profile, isAuthenticated, isSuperAdmin, permissions, refreshProfile } = useAuth();
  const [tab, setTab] = useState<AdminTab>('accounts');

  // RBAC state
  const [rolesList, setRolesList] = useState<UnifiedUser[]>([]);
  const [loadingRoles, setLoadingRoles] = useState(false);
  const [rbacMsg, setRbacMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [newUid, setNewUid] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('teacher');
  const [newClasses, setNewClasses] = useState('');

  // Storage & R2 state
  const [cdnCfg, setCdnCfg] = useState<MediaCdnSettings>(() => loadMediaCdnSettings());
  const [testDriveRef, setTestDriveRef] = useState(
    'https://drive.google.com/file/d/1SF1FZAyt_QvRbIgljgNKOV6dckjHzEzm/view'
  );
  const [quota, setQuota] = useState<DailyQuotaSnapshot>(() => loadDailyQuotaTelemetry());
  const [storageMsg, setStorageMsg] = useState<string | null>(null);

  // Sheets / GAS state
  const [sheetsCfg, setSheetsCfg] = useState<SheetsSyncConfig>(() => loadSheetsSyncConfig());
  const [gasStatus, setGasStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [gasBusy, setGasBusy] = useState(false);
  const [gasModalOpen, setGasModalOpen] = useState(false);
  const [copiedGas, setCopiedGas] = useState(false);

  // Backup & Audit state
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [idbStats, setIdbStats] = useState<{ usageBytes: number; quotaBytes: number }>({
    usageBytes: 0,
    quotaBytes: 0,
  });
  const [stripSecrets, setStripSecrets] = useState(true);
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [backupMsg, setBackupMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const loadRoles = async () => {
    if (!isAuthenticated) return;
    setLoadingRoles(true);
    setRbacMsg(null);
    try {
      const list = await listAllUserRoles();
      setRolesList(list);
      setQuota(loadDailyQuotaTelemetry());
    } catch (err) {
      setRbacMsg({ kind: 'err', text: formatFirebaseAuthError(err) });
    } finally {
      setLoadingRoles(false);
    }
  };

  const refreshLocalDiagnostics = async () => {
    const [logs, usage] = await Promise.all([listLocalAuditLogs(80), estimateStorageUsage()]);
    setAuditLogs(logs);
    setIdbStats(usage);
    setQuota(loadDailyQuotaTelemetry());
  };

  useEffect(() => {
    void refreshLocalDiagnostics();
  }, [tab]);

  useEffect(() => {
    if (tab === 'rbac' && isAuthenticated && permissions.canAccessAdmin) {
      void loadRoles();
    }
  }, [tab, isAuthenticated, permissions.canAccessAdmin]);

  const handleSaveRoleEntry = async () => {
    if (!firebaseUser) return;
    if (!newUid.trim() || !newEmail.trim() || !newName.trim()) {
      setRbacMsg({ kind: 'err', text: 'Vui lòng nhập đủ User UID, Email và Họ tên.' });
      return;
    }
    try {
      await upsertUserRoleAdmin(
        { uid: firebaseUser.uid, email: firebaseUser.email || '' },
        {
          uid: newUid.trim(),
          email: newEmail.trim(),
          displayName: newName.trim(),
          role: newRole,
          active: true,
          assignedClasses: newClasses
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        }
      );
      setRbacMsg({ kind: 'ok', text: `Đã cấp quyền ${ROLE_META[newRole].shortLabel} cho ${newEmail}.` });
      setNewUid('');
      setNewEmail('');
      setNewName('');
      setNewClasses('');
      await loadRoles();
      await refreshLocalDiagnostics();
    } catch (err) {
      setRbacMsg({ kind: 'err', text: formatFirebaseAuthError(err) });
    }
  };

  const handleToggleActive = async (target: UnifiedUser) => {
    if (!firebaseUser || target.uid === firebaseUser.uid) return;
    try {
      await upsertUserRoleAdmin(
        { uid: firebaseUser.uid, email: firebaseUser.email || '' },
        { ...target, active: !target.active }
      );
      setRbacMsg({
        kind: 'ok',
        text: `${target.active ? 'Đã khóa' : 'Đã mở khóa'} tài khoản ${target.email}.`,
      });
      await loadRoles();
      await refreshLocalDiagnostics();
    } catch (err) {
      setRbacMsg({ kind: 'err', text: formatFirebaseAuthError(err) });
    }
  };

  const handleSaveCdn = async () => {
    if (!isSuperAdmin) {
      setStorageMsg('🔒 Cấu hình Cloudflare R2 dùng chung toàn trường — chỉ Super Admin mới được thay đổi.');
      return;
    }
    saveMediaCdnSettings(cdnCfg);
    setStorageMsg('Đã lưu cấu hình Cloudflare R2 / Media CDN.');
    await logSecurityAudit({
      actorUid: firebaseUser?.uid || 'local',
      actorEmail: firebaseUser?.email || 'local',
      action: 'STORAGE_CDN_UPDATED',
      detail: `Cập nhật R2 CDN: ${cdnCfg.r2PublicBaseUrl || '(mặc định Drive)'}`,
    });
    await refreshLocalDiagnostics();
  };

  const handleSaveSheets = () => {
    if (!isSuperAdmin) {
      setGasStatus({ kind: 'err', text: '🔒 Cấu hình Google Sheets & API_SECRET dùng chung toàn trường — chỉ Super Admin mới được thay đổi.' });
      return;
    }
    saveSheetsSyncConfig(sheetsCfg);
    setGasStatus({ kind: 'ok', text: 'Đã lưu cấu hình Google Sheets & Apps Script.' });
  };

  const handlePingGas = async () => {
    setGasBusy(true);
    setGasStatus(null);
    saveSheetsSyncConfig(sheetsCfg);
    try {
      const res = await callUnifiedGas('ping', sheetsCfg);
      const updated = { ...sheetsCfg, lastSyncedAt: new Date().toISOString() };
      setSheetsCfg(updated);
      saveSheetsSyncConfig(updated);
      setGasStatus({ kind: 'ok', text: res.message || 'Kết nối Google Apps Script thành công!' });
      await logSecurityAudit({
        actorUid: firebaseUser?.uid || 'local',
        actorEmail: firebaseUser?.email || 'local',
        action: 'GAS_PING_OK',
        detail: 'Kiểm tra kết nối Unified GAS Bridge v4 thành công',
      });
      await refreshLocalDiagnostics();
    } catch (err) {
      setGasStatus({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Không thể kết nối Google Apps Script.',
      });
    } finally {
      setGasBusy(false);
    }
  };

  const handleExportBackup = async () => {
    try {
      const bundle = await exportWorkspaceBackup({ stripSecrets });
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tbs-math-universe-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupMsg({
        kind: 'ok',
        text: `Đã xuất bản sao lưu (${bundle.questions.length} câu hỏi cục bộ, ${bundle.classes.length} lớp, ẩn khóa bí mật=${stripSecrets ? 'Bật' : 'Tắt'}).`,
      });
    } catch (err) {
      setBackupMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Lỗi xuất sao lưu.' });
    }
  };

  const handleImportBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as WorkspaceBackupBundle;
      const effectiveMode = isSuperAdmin ? restoreMode : 'merge';
      const res = await restoreWorkspaceBackup(parsed, effectiveMode);
      setBackupMsg({
        kind: 'ok',
        text: `Đã khôi phục (${effectiveMode === 'merge' ? 'Gộp' : 'Ghi đè'}): ${res.questionsRestored} câu hỏi, ${res.classesRestored} lớp học.`,
      });
      await refreshLocalDiagnostics();
    } catch (err) {
      setBackupMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Tệp sao lưu không hợp lệ.' });
    } finally {
      e.target.value = '';
    }
  };

  const sparkPct = getSparkUsagePercentages(quota);
  const resolvedPreviewUrls = resolveMathImageUrls(testDriveRef, cdnCfg);

  const adminTabs: ReadonlyArray<ZoneTab<AdminTab>> = [
    { id: 'accounts', label: 'Cấp & Quản trị TK (HS/GV)', Icon: UserPlus },
    { id: 'rbac', label: 'Phân quyền Cloud (/user_roles)', Icon: Users },
    { id: 'storage', label: 'Lưu trữ 4 Tầng & R2', Icon: Cloud },
    { id: 'sheets', label: 'Google Sheets & GAS', Icon: FileCode2 },
    { id: 'backup', label: 'Sao lưu & Nhật ký', Icon: HardDrive },
  ];

  return (
    <div className="space-y-5">
      <ZoneHeader
        zone="system"
        eyebrow="Quản Trị Cloud · SSO, RBAC & Lưu Trữ 4 Tầng"
        title="Quản trị Hệ thống & Đồng bộ Dữ liệu"
        subtitle={
          <>
            Firebase Project:{' '}
            <code className="tbs-mono font-semibold">{UNIFIED_STORAGE_REGISTRY.layer1_firebase.projectId}</code> ·
            Trạng thái:{' '}
            {isAuthenticated ? (
              <strong className="text-emerald-600 dark:text-emerald-400">
                {firebaseUser?.email} ({profile ? ROLE_META[profile.role].shortLabel : 'Chưa gán /user_roles'})
              </strong>
            ) : (
              <span className="text-amber-600 dark:text-amber-400">Chưa đăng nhập Firebase (chế độ cục bộ)</span>
            )}
          </>
        }
        tabs={adminTabs}
        activeTab={tab}
        onTabChange={setTab}
      />

      {!isSuperAdmin && (
        <div className="tbs-card border-sky-500/40 bg-sky-500/10 px-4 py-2.5 text-xs font-semibold text-sky-800 dark:text-sky-200">
          🛡️ <strong>Quyền Giáo viên được phân quyền:</strong> Bạn có quyền quản trị trên các dữ liệu tự tạo (đề thi, danh sách tài khoản học sinh của bạn, mã PIN cá nhân, xuất &amp; gộp sao lưu). Các sản phẩm/cấu hình dùng chung toàn trường (danh sách GV, `/user_roles`, cấu hình R2/GAS chung, ghi đè toàn bộ) được bảo vệ — chỉ <strong>Super Admin</strong> mới được sửa hoặc xóa.
        </div>
      )}

      {/* TAB 0: CẤP & QUẢN TRỊ TÀI KHOẢN HS/GV (v4-unified) */}
      {tab === 'accounts' && <AccountProvisioningPanel />}

      {/* TAB 1: RBAC /user_roles */}
      {tab === 'rbac' && (
        <section className="grid gap-5 lg:grid-cols-5">
          <div className="tbs-card space-y-4 p-5 lg:col-span-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Danh sách phân quyền máy chủ (/user_roles)</h2>
              <button
                type="button"
                disabled={!isAuthenticated || loadingRoles}
                onClick={() => {
                  void refreshProfile();
                  void loadRoles();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingRoles ? 'animate-spin' : ''}`} />
                Tải lại
              </button>
            </div>

            {!isAuthenticated ? (
              <div className="rounded-xl bg-amber-500/12 p-4 text-xs leading-relaxed text-amber-700 dark:text-amber-300">
                Hãy bấm nút <strong>Đăng nhập SSO</strong> ở thanh trên cùng bằng tài khoản Google hoặc Email đã tạo trên Firebase Console (<code className="tbs-mono">tpn123-cb59c</code>) để đọc và quản trị bảng phân quyền thực từ Firestore.
              </div>
            ) : !permissions.canAccessAdmin ? (
              <div className="flex items-start gap-2.5 rounded-xl bg-rose-500/12 p-4 text-xs text-rose-600 dark:text-rose-400">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  Tài khoản hiện tại (UID: <code className="tbs-mono">{firebaseUser?.uid}</code>) chưa có vai trò{' '}
                  <strong>super_admin</strong> hoặc <strong>dept_head</strong> trong collection{' '}
                  <code className="tbs-mono">/user_roles</code>. Nếu đây là tài khoản Tổ trưởng đầu tiên, hãy tạo document trong Firebase Console theo hướng dẫn.
                </div>
              </div>
            ) : (
              <>
                {rbacMsg && (
                  <div
                    className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                      rbacMsg.kind === 'ok'
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {rbacMsg.text}
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                        <th className="py-2 pr-3">Thành viên</th>
                        <th className="py-2 pr-3">Vai trò</th>
                        <th className="py-2 pr-3">Lớp phụ trách</th>
                        <th className="py-2 text-right">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rolesList.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-6 text-center" style={{ color: 'var(--text-muted)' }}>
                            {loadingRoles ? 'Đang tải danh sách từ Firestore...' : 'Chưa có bản ghi /user_roles.'}
                          </td>
                        </tr>
                      ) : (
                        rolesList.map((u) => (
                          <tr key={u.uid} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                            <td className="py-2.5 pr-3">
                              <div className="font-semibold">{u.displayName}</div>
                              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                                {u.email} · <span className="tbs-mono">{u.uid.slice(0, 8)}…</span>
                              </div>
                            </td>
                            <td className="py-2.5 pr-3">
                              <span
                                className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                                style={{ background: `${ROLE_META[u.role].color}22`, color: ROLE_META[u.role].color }}
                              >
                                {ROLE_META[u.role].shortLabel}
                              </span>
                            </td>
                            <td className="py-2.5 pr-3" style={{ color: 'var(--text-secondary)' }}>
                              {u.assignedClasses.length > 0 ? u.assignedClasses.join(', ') : '—'}
                            </td>
                            <td className="py-2.5 text-right">
                              {permissions.canManageRoles && u.uid !== firebaseUser?.uid ? (
                                <button
                                  type="button"
                                  onClick={() => handleToggleActive(u)}
                                  className="rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                                  style={{
                                    background: u.active ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                                    color: u.active ? '#10b981' : '#ef4444',
                                  }}
                                >
                                  {u.active ? 'Đang hoạt động' : 'Đã khóa'}
                                </button>
                              ) : (
                                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                                  {u.active ? 'Hoạt động' : 'Đã khóa'}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          <div className="tbs-card space-y-3.5 p-5 lg:col-span-2">
            <h2 className="text-base font-bold">Cấp / Cập nhật quyền Tổ Toán</h2>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Chỉ tài khoản <code className="tbs-mono">super_admin</code> mới được phép ghi vào{' '}
              <code className="tbs-mono">/user_roles/{'{uid}'}</code>. Giáo viên đăng nhập Google lần đầu rồi gửi UID để nâng quyền.
            </p>
            <div className="space-y-2.5 text-xs">
              <input
                value={newUid}
                onChange={(e) => setNewUid(e.target.value)}
                placeholder="Firebase User UID"
                className="tbs-mono w-full rounded-xl px-3 py-2 outline-none"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              />
              <input
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Email giáo viên / trợ giảng"
                className="w-full rounded-xl px-3 py-2 outline-none"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              />
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Họ và tên hiển thị"
                className="w-full rounded-xl px-3 py-2 outline-none"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              />
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
                className="w-full rounded-xl px-3 py-2 outline-none"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              >
                {(Object.keys(ROLE_META) as UserRole[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_META[r].label}
                  </option>
                ))}
              </select>
              <input
                value={newClasses}
                onChange={(e) => setNewClasses(e.target.value)}
                placeholder="Lớp phụ trách (vd: 12A1, 12A2, 11A3)"
                className="w-full rounded-xl px-3 py-2 outline-none"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              />
              <button
                type="button"
                disabled={!isAuthenticated || !permissions.canManageRoles}
                onClick={handleSaveRoleEntry}
                className="w-full rounded-xl py-2.5 text-xs font-semibold text-white transition disabled:opacity-50"
                style={{ background: 'var(--accent-primary)' }}
              >
                Lưu phân quyền lên Firestore
              </button>
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: 4-Layer Storage & Spark Telemetry */}
      {tab === 'storage' && (
        <section className="grid gap-5 lg:grid-cols-2">
          <div className="tbs-card space-y-4 p-5">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Database className="h-4 w-4 text-sky-500" />
              Giám sát Hạn mức Firebase Spark Miễn phí (Hôm nay: {quota.dateKey})
            </h2>
            <div className="space-y-3 text-xs">
              {[
                {
                  label: 'Firestore Reads (đọc)',
                  val: quota.firestoreReads,
                  max: SPARK_DAILY_LIMITS.firestoreReads,
                  pct: sparkPct.readPct,
                  color: '#0ea5e9',
                },
                {
                  label: 'Firestore Writes (ghi)',
                  val: quota.firestoreWrites,
                  max: SPARK_DAILY_LIMITS.firestoreWrites,
                  pct: sparkPct.writePct,
                  color: '#8b5cf6',
                },
                {
                  label: 'Firestore Deletes (xóa)',
                  val: quota.firestoreDeletes,
                  max: SPARK_DAILY_LIMITS.firestoreDeletes,
                  pct: sparkPct.deletePct,
                  color: '#f59e0b',
                },
              ].map((row) => (
                <div key={row.label}>
                  <div className="flex justify-between">
                    <span className="font-medium">{row.label}</span>
                    <span className="tbs-mono" style={{ color: 'var(--text-muted)' }}>
                      {row.val.toLocaleString('vi-VN')} / {row.max.toLocaleString('vi-VN')} ({row.pct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full" style={{ background: 'var(--bg-surface-2)' }}>
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${Math.max(2, row.pct)}%`, background: row.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="rounded-xl p-3 text-xs" style={{ background: 'var(--bg-surface-2)' }}>
              <strong>Hiệu quả tầng Static CDN Layer-2:</strong> {quota.staticCdnHits} lượt đọc phục vụ từ CDN (tiết kiệm{' '}
              <strong>{sparkPct.cacheSavingsPct}%</strong> lượt đọc Firestore). Khi quy mô vượt gói miễn phí, chỉ cần bật Blaze mà không phải sửa lại cấu trúc dữ liệu.
            </div>
          </div>

          <div className="tbs-card space-y-4 p-5">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Cloud className="h-4 w-4 text-emerald-500" />
              Tầng 3 · Cloudflare R2 (10GB Free) &amp; Dự phòng Drive 3 cấp
            </h2>
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold">Cloudflare R2 Public Base URL (tùy chọn)</label>
                <input
                  value={cdnCfg.r2PublicBaseUrl}
                  onChange={(e) => setCdnCfg({ ...cdnCfg, r2PublicBaseUrl: e.target.value })}
                  placeholder="https://pub-xxxx.r2.dev/bankq-images"
                  className="tbs-mono w-full rounded-xl px-3 py-2 outline-none"
                  style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                />
              </div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={cdnCfg.preferR2OverDrive}
                  onChange={(e) => setCdnCfg({ ...cdnCfg, preferR2OverDrive: e.target.checked })}
                />
                <span>Ưu tiên tải ảnh từ Cloudflare R2 trước khi dự phòng về Google Drive</span>
              </label>
              <button
                type="button"
                disabled={!isSuperAdmin}
                onClick={handleSaveCdn}
                className="rounded-xl px-4 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
                style={{ background: 'var(--accent-primary)' }}
              >
                {isSuperAdmin ? 'Lưu cấu hình CDN' : '🔒 Chỉ Super Admin sửa cấu hình chung'}
              </button>
              {storageMsg && (
                <div className="text-emerald-600 dark:text-emerald-400">{storageMsg}</div>
              )}

              <div className="pt-2">
                <label className="mb-1 block font-semibold">Kiểm thử chuỗi phân giải URL ảnh (R2 → Drive)</label>
                <input
                  value={testDriveRef}
                  onChange={(e) => setTestDriveRef(e.target.value)}
                  className="tbs-mono w-full rounded-xl px-3 py-2 text-[11px] outline-none"
                  style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                />
                <ol className="mt-2 space-y-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {resolvedPreviewUrls.map((u, idx) => (
                    <li key={u} className="tbs-mono truncate">
                      {idx + 1}. {u}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: Unified Google Sheets & Apps Script */}
      {tab === 'sheets' && (
        <section className="tbs-card space-y-4 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold">Tầng 4 · Cầu nối Google Sheets &amp; Drive 5TB Thống nhất (v4)</h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Thay thế 3 bản Apps Script rời rạc trước đây bằng 1 chuẩn JSON có xác thực `API_SECRET` và báo lỗi HTTP thật.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGasModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
            >
              <FileCode2 className="h-4 w-4" />
              Xem &amp; Sao chép mã Code.gs Hợp nhất
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-2 text-xs">
            <div>
              <label className="mb-1 block font-semibold">URL Web App Apps Script (/exec)</label>
              <input
                value={sheetsCfg.gasWebAppUrl}
                onChange={(e) => setSheetsCfg({ ...sheetsCfg, gasWebAppUrl: e.target.value })}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="tbs-mono w-full rounded-xl px-3 py-2 outline-none"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Mã bí mật (API_SECRET)</label>
              <input
                type="password"
                value={sheetsCfg.gasSecret}
                onChange={(e) => setSheetsCfg({ ...sheetsCfg, gasSecret: e.target.value })}
                placeholder="Khớp hằng số API_SECRET trong Code.gs"
                className="tbs-mono w-full rounded-xl px-3 py-2 outline-none"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Google Sheet ID — BankQ-Hung</label>
              <input
                value={sheetsCfg.bankqSheetId}
                onChange={(e) => setSheetsCfg({ ...sheetsCfg, bankqSheetId: e.target.value })}
                className="tbs-mono w-full rounded-xl px-3 py-2 outline-none"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Google Sheet ID — Sổ điểm &amp; Kết quả</label>
              <input
                value={sheetsCfg.scoresSheetId}
                onChange={(e) => setSheetsCfg({ ...sheetsCfg, scoresSheetId: e.target.value })}
                className="tbs-mono w-full rounded-xl px-3 py-2 outline-none"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={!isSuperAdmin}
              onClick={handleSaveSheets}
              className="rounded-xl px-4 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            >
              {isSuperAdmin ? 'Lưu cấu hình' : '🔒 Chỉ Super Admin lưu cấu hình chung'}
            </button>
            <button
              type="button"
              disabled={gasBusy}
              onClick={handlePingGas}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
              style={{ background: 'var(--accent-primary)' }}
            >
              {gasBusy ? 'Đang kiểm tra...' : 'Kiểm tra kết nối (Ping)'}
            </button>
            {sheetsCfg.lastSyncedAt && (
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Đồng bộ gần nhất: {new Date(sheetsCfg.lastSyncedAt).toLocaleString('vi-VN')}
              </span>
            )}
          </div>

          {gasStatus && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                gasStatus.kind === 'ok'
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
              }`}
            >
              {gasStatus.text}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: IndexedDB Backup & Security Audit Log */}
      {tab === 'backup' && (
        <section className="grid gap-5 lg:grid-cols-5">
          <div className="tbs-card space-y-4 p-5 lg:col-span-2">
            <h2 className="text-base font-bold">Sao lưu &amp; Khôi phục IndexedDB Cục bộ</h2>
            <div className="rounded-xl p-3.5 text-xs" style={{ background: 'var(--bg-surface-2)' }}>
              <div>
                Dung lượng trình duyệt đang dùng:{' '}
                <strong>{(idbStats.usageBytes / (1024 * 1024)).toFixed(2)} MB</strong>
                {idbStats.quotaBytes > 0 && (
                  <span style={{ color: 'var(--text-muted)' }}>
                    {' '}
                    / {(idbStats.quotaBytes / (1024 * 1024)).toFixed(0)} MB khả dụng
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Lưu trữ tăng dần từng bản ghi (`tbs_math_universe_db`), khắc phục giới hạn 5 MB của `localStorage`.
              </p>
            </div>

            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={stripSecrets}
                onChange={(e) => setStripSecrets(e.target.checked)}
              />
              <span>Tự động ẩn khóa API/Secret khi xuất file sao lưu (Khuyên dùng)</span>
            </label>

            <button
              type="button"
              onClick={handleExportBackup}
              className="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold text-white"
              style={{ background: 'var(--accent-primary)' }}
            >
              <Download className="h-4 w-4" />
              Xuất bản sao lưu (.json)
            </button>

            <div className="space-y-2 pt-2" style={{ borderTop: '1px solid var(--border-subtle)' }}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">Khôi phục từ tệp sao lưu</span>
                <select
                  value={isSuperAdmin ? restoreMode : 'merge'}
                  onChange={(e) => setRestoreMode(e.target.value as 'merge' | 'replace')}
                  disabled={!isSuperAdmin}
                  className="rounded-lg px-2 py-1 text-xs disabled:opacity-70"
                  style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                >
                  <option value="merge">Gộp thêm (An toàn)</option>
                  {isSuperAdmin && <option value="replace">Ghi đè toàn bộ (Admin)</option>}
                </select>
              </div>
              <label
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold"
                style={{ background: 'var(--bg-surface-2)', border: '1px dashed var(--border-strong)' }}
              >
                <Upload className="h-4 w-4" />
                Chọn tệp `.json` để khôi phục
                <input type="file" accept=".json" onChange={handleImportBackup} className="hidden" />
              </label>
            </div>

            {backupMsg && (
              <div
                className={`rounded-xl px-3 py-2 text-xs font-medium ${
                  backupMsg.kind === 'ok'
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                }`}
              >
                {backupMsg.text}
              </div>
            )}
          </div>

          <div className="tbs-card space-y-3 p-5 lg:col-span-3">
            <h2 className="text-base font-bold">Nhật ký Bảo mật &amp; Đồng bộ (Audit Log)</h2>
            <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
              {auditLogs.length === 0 ? (
                <div className="py-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                  Chưa có sự kiện nào được ghi nhận trong phiên này.
                </div>
              ) : (
                auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl p-3 text-xs"
                    style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="tbs-mono font-semibold" style={{ color: 'var(--accent-primary)' }}>
                        {log.action}
                      </span>
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {new Date(log.timestamp).toLocaleString('vi-VN')}
                      </span>
                    </div>
                    <div className="mt-1" style={{ color: 'var(--text-primary)' }}>
                      {log.detail}
                    </div>
                    <div className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Tác nhân: {log.actorEmail || log.actorUid}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      )}

      {/* Modal: Unified Code.gs Template */}
      {gasModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
          onClick={() => setGasModalOpen(false)}
        >
          <div
            className="tbs-card flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between px-5 py-3.5"
              style={{ borderBottom: '1px solid var(--border-subtle)' }}
            >
              <h3 className="text-sm font-bold">Mã nguồn Unified Google Apps Script Bridge (Code.gs v4)</h3>
              <button type="button" onClick={() => setGasModalOpen(false)} aria-label="Đóng">
                <X className="h-4 w-4" />
              </button>
            </div>
            <pre
              className="tbs-mono flex-1 overflow-auto p-4 text-xs leading-relaxed"
              style={{ background: 'var(--bg-surface-2)' }}
            >
              {UNIFIED_GAS_TEMPLATE}
            </pre>
            <div
              className="flex items-center justify-between px-5 py-3"
              style={{ borderTop: '1px solid var(--border-subtle)' }}
            >
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Dán vào script.google.com → Deploy → Web App
              </span>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(UNIFIED_GAS_TEMPLATE);
                  setCopiedGas(true);
                  setTimeout(() => setCopiedGas(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ background: 'var(--accent-primary)' }}
              >
                {copiedGas ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedGas ? 'Đã sao chép!' : 'Sao chép Code.gs'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
