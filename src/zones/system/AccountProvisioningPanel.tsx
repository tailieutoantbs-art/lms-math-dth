import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CheckCircle2,
  Download,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  Users,
} from 'lucide-react';
import { assetUrl } from '@core/assetUrl';
import { useAuth } from '@core/auth/AuthContext';
import { canModifyOrDeleteResource } from '@core/auth/rbac';
import {
  exportProvisionedStudentsCsv,
  generateTempPassword,
  inferGradeFromClassName,
  loadAuthorizedTeachers,
  loadProvisionedStudents,
  parseStudentsCsv,
  parseTeachersCsv,
  saveAuthorizedTeachers,
  saveProvisionedStudents,
  type AuthorizedTeacherAccount,
  type ProvisionedStudentAccount,
} from '@core/auth/accountProvisioning';
import { setStoredTeacherPin } from '@core/lms/student360Store';

export function AccountProvisioningPanel() {
  const { firebaseUser, profile, isAuthenticated, isAccountActive, effectiveRole, isSuperAdmin } = useAuth();
  const [subView, setSubView] = useState<'students' | 'teachers'>('students');

  const canModifyStudent = (s: ProvisionedStudentAccount) =>
    canModifyOrDeleteResource({
      isAuthenticated,
      role: effectiveRole,
      active: isAccountActive,
      currentUid: firebaseUser?.uid,
      ownerUid: s.ownerUid,
      isShared: s.isShared,
    });
  const [students, setStudents] = useState<ProvisionedStudentAccount[]>([]);
  const [teachers, setTeachers] = useState<AuthorizedTeacherAccount[]>([]);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [toast, setToast] = useState<string | null>(null);

  // Add student form
  const [stuId, setStuId] = useState('');
  const [stuName, setStuName] = useState('');
  const [stuClass, setStuClass] = useState('12A1');

  // Add teacher form
  const [tEmail, setTEmail] = useState('');
  const [tName, setTName] = useState('');
  const [tDept, setTDept] = useState('Tổ Toán TBS');
  const [tRole, setTRole] = useState<AuthorizedTeacherAccount['role']>('teacher');

  // Teacher PIN change (SHA-256 salted)
  const [newPin, setNewPin] = useState('');

  useEffect(() => {
    void loadProvisionedStudents().then(setStudents);
    void loadAuthorizedTeachers().then(setTeachers);
  }, []);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const classes = useMemo(() => {
    const s = new Set<string>(students.map((x) => x.className));
    return ['ALL', ...Array.from(s).sort()];
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (classFilter !== 'ALL' && s.className !== classFilter) return false;
      if (q && !`${s.id} ${s.name} ${s.className}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [students, classFilter, search]);

  const commitStudents = async (next: ProvisionedStudentAccount[]) => {
    setStudents(next);
    await saveProvisionedStudents(next);
  };

  const commitTeachers = async (next: AuthorizedTeacherAccount[]) => {
    setTeachers(next);
    await saveAuthorizedTeachers(next);
  };

  const handleAddStudent = async (e: FormEvent) => {
    e.preventDefault();
    if (!stuName.trim()) return;
    const id = (stuId.trim() || `TBS${String(students.length + 101)}`).toUpperCase();
    const existing = students.find((s) => s.id === id);
    if (existing && !canModifyStudent(existing)) {
      flash(`🔒 Mã HS ${id} thuộc danh sách chung hoặc của GV khác — không thể ghi đè! Hãy nhập Mã HS khác.`);
      return;
    }
    const cls = stuClass.trim().toUpperCase() || '12A1';
    const created: ProvisionedStudentAccount = {
      id,
      name: stuName.trim(),
      className: cls,
      grade: inferGradeFromClassName(cls),
      tempPassword: generateTempPassword('TBS'),
      mustChangePassword: true,
      active: true,
      createdAt: Date.now(),
      ownerUid: firebaseUser?.uid ?? 'local',
      ownerName: profile?.displayName || firebaseUser?.email || 'Giáo viên',
      isShared: false,
    };
    await commitStudents([created, ...students.filter((s) => s.id !== id)]);
    setStuId('');
    setStuName('');
    flash(`Đã cấp tài khoản HS ${created.id} — Mật khẩu tạm: ${created.tempPassword}`);
  };

  const handleImportStudentsCsv = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseStudentsCsv(text);
    if (parsed.length === 0) {
      flash('Không đọc được dòng học sinh hợp lệ từ file CSV.');
      return;
    }
    const map = new Map(students.map((s) => [s.id, s]));
    let added = 0;
    let skippedShared = 0;
    for (const s of parsed) {
      const prev = map.get(s.id);
      if (prev && !canModifyStudent(prev)) {
        skippedShared++;
        continue;
      }
      map.set(s.id, {
        ...s,
        ownerUid: firebaseUser?.uid ?? 'local',
        ownerName: profile?.displayName || firebaseUser?.email || 'Giáo viên',
        isShared: false,
      });
      added++;
    }
    await commitStudents(Array.from(map.values()));
    flash(
      `Đã cấp & cập nhật ${added} tài khoản Học sinh của bạn từ CSV${skippedShared > 0 ? ` (bỏ qua ${skippedShared} mã thuộc danh sách chung/GV khác)` : ''}!`
    );
    e.target.value = '';
  };

  const handleExportStudentsCsv = () => {
    const csv = exportProvisionedStudentsCsv(filteredStudents);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Danh_Sach_Cap_Tai_Khoan_HS_${classFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    flash('Đã xuất danh sách Tài khoản & Mật khẩu tạm (.csv UTF-8 BOM) để phát cho lớp!');
  };

  const handleAddTeacher = async (e: FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) {
      flash('🔒 Danh sách Giáo viên toàn trường là dữ liệu chung — chỉ Super Admin mới được thêm/sửa/xóa.');
      return;
    }
    const em = tEmail.trim().toLowerCase();
    if (!em.includes('@')) return;
    const created: AuthorizedTeacherAccount = {
      email: em,
      name: tName.trim() || em.split('@')[0] || 'Giáo viên TBS',
      department: tDept.trim() || 'Tổ Toán TBS',
      role: tRole,
      active: true,
      addedAt: Date.now(),
    };
    await commitTeachers([created, ...teachers.filter((t) => t.email !== em)]);
    setTEmail('');
    setTName('');
    flash(`Đã cấp quyền Giáo viên (${created.role}) cho ${created.email}!`);
  };

  const handleImportTeachersCsv = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!isSuperAdmin) {
      flash('🔒 Chỉ Super Admin mới được nhập danh sách Giáo viên toàn trường.');
      e.target.value = '';
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseTeachersCsv(text);
    if (parsed.length === 0) {
      flash('Không tìm thấy email giáo viên hợp lệ trong file CSV.');
      return;
    }
    const map = new Map(teachers.map((t) => [t.email, t]));
    for (const t of parsed) map.set(t.email, t);
    await commitTeachers(Array.from(map.values()));
    flash(`Đã nhập & phân quyền hàng loạt ${parsed.length} Giáo viên từ CSV!`);
    e.target.value = '';
  };

  const handleSavePin = async (e: FormEvent) => {
    e.preventDefault();
    if (newPin.trim().length < 4) {
      flash('Mã PIN giáo viên cần tối thiểu 4 ký tự.');
      return;
    }
    await setStoredTeacherPin(newPin.trim());
    setNewPin('');
    flash('Đã cập nhật Mã PIN Giáo viên mới (mã hóa SHA-256 salted, 0 mật khẩu cứng)!');
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Sub-mode Toggle */}
      <div className="tbs-card flex flex-wrap items-center justify-between gap-2 p-4">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSubView('students')}
            className={`tbs-pill-btn ${subView === 'students' ? 'is-active' : ''}`}
          >
            <Users className="h-3.5 w-3.5" /> Cấp &amp; Quản trị Tài khoản Học sinh ({students.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView('teachers')}
            className={`tbs-pill-btn ${subView === 'teachers' ? 'is-active' : ''}`}
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Cấp quyền Giáo viên &amp; PIN ({teachers.length})
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <a href={assetUrl('templates/Mau_Cap_Tai_Khoan_Hoc_Sinh_TBS.csv')} download className="tbs-pill-btn">
            <Download className="h-3.5 w-3.5 text-emerald-500" /> Mẫu CSV HS
          </a>
          <a href={assetUrl('templates/Mau_Cap_Tai_Khoan_Giao_Vien_TBS.csv')} download className="tbs-pill-btn">
            <Download className="h-3.5 w-3.5 text-sky-500" /> Mẫu CSV GV
          </a>
        </div>
      </div>

      {toast && (
        <div className="flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3.5 py-2 font-semibold text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      {subView === 'students' ? (
        <div className="space-y-4">
          {/* Quick Provision Form + CSV Bulk Import/Export */}
          <div className="tbs-card space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold">Cấp Tài khoản Học sinh (Thủ công hoặc Hàng loạt CSV)</h3>
              <div className="flex flex-wrap gap-2">
                <label className="tbs-btn-emerald inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs">
                  <Upload className="h-3.5 w-3.5" /> Nhập hàng loạt từ CSV
                  <input type="file" accept=".csv,.txt" className="hidden" onChange={(e) => void handleImportStudentsCsv(e)} />
                </label>
                <button type="button" onClick={handleExportStudentsCsv} className="tbs-pill-btn is-gold">
                  <Download className="h-3.5 w-3.5" /> Xuất Phiếu Tài khoản (.csv)
                </button>
              </div>
            </div>

            <form onSubmit={(e) => void handleAddStudent(e)} className="grid gap-2 sm:grid-cols-4">
              <input value={stuId} onChange={(e) => setStuId(e.target.value)} placeholder="Mã HS / SBD (vd: TBS1205)" className="tbs-mono rounded-xl px-3 py-2 uppercase" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
              <input value={stuName} onChange={(e) => setStuName(e.target.value)} placeholder="Họ và tên Học sinh *" required className="rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
              <input value={stuClass} onChange={(e) => setStuClass(e.target.value)} placeholder="Lớp (vd: 12A1)" className="rounded-xl px-3 py-2 uppercase" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
              <button type="submit" className="tbs-btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2">
                <Plus className="h-3.5 w-3.5" /> Cấp tài khoản &amp; MK tạm
              </button>
            </form>
          </div>

          {/* Student Accounts Directory Table */}
          <div className="tbs-card space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm Mã HS, Họ tên, Lớp..." className="w-56 rounded-xl py-1.5 pl-8 pr-3 outline-none" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
              </div>
              <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="rounded-xl px-3 py-1.5 font-bold" style={{ background: 'var(--bg-surface-2)' }}>
                {classes.map((c) => <option key={c} value={c}>{c === 'ALL' ? 'Tất cả các lớp' : `Lớp ${c}`}</option>)}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                    <th className="py-2 pr-2">Mã HS / SBD</th>
                    <th className="py-2 pr-2">Họ và tên</th>
                    <th className="py-2 pr-2">Lớp (Khối)</th>
                    <th className="py-2 pr-2">Mật khẩu tạm</th>
                    <th className="py-2 pr-2">Trạng thái</th>
                    <th className="py-2 text-right">Quản trị</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((s) => {
                    const modifiable = canModifyStudent(s);
                    const isSharedStu = s.isShared || !s.ownerUid || s.ownerUid === 'system';
                    return (
                    <tr key={s.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td className="tbs-mono py-2.5 pr-2 font-bold">
                        {s.id}
                        <div className="mt-0.5 font-sans text-[10px] font-semibold" style={{ color: isSharedStu ? '#0284c7' : '#059669' }}>
                          {isSharedStu ? '🌐 Chung' : s.ownerUid === firebaseUser?.uid ? '👤 Của tôi' : `👤 ${s.ownerName || 'GV khác'}`}
                        </div>
                      </td>
                      <td className="py-2.5 pr-2 font-semibold">{s.name}</td>
                      <td className="py-2.5 pr-2">{s.className} (K{s.grade})</td>
                      <td className="tbs-mono py-2.5 pr-2 font-bold text-indigo-600 dark:text-sky-300">
                        {s.tempPassword}
                        {s.mustChangePassword && (
                          <span className="ml-1.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-600 dark:text-amber-300">Đổi lần đầu</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-2">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${s.active ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/15 text-rose-500'}`}>
                          {s.active ? 'Đang mở' : 'Đã khóa'}
                        </span>
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            disabled={!modifiable}
                            onClick={() => {
                              if (!modifiable) return;
                              const nextPw = generateTempPassword('TBS');
                              void commitStudents(
                                students.map((x) => (x.id === s.id ? { ...x, tempPassword: nextPw, mustChangePassword: true } : x))
                              );
                              flash(`Đã đặt lại MK tạm cho ${s.id}: ${nextPw}`);
                            }}
                            title={modifiable ? 'Cấp lại mật khẩu tạm' : 'Danh sách chung / GV khác — không thể sửa'}
                            className="rounded-lg p-1.5 hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-35"
                            style={{ background: 'var(--bg-surface-2)' }}
                          >
                            <RefreshCw className="h-3.5 w-3.5 text-sky-500" />
                          </button>
                          <button
                            type="button"
                            disabled={!modifiable}
                            onClick={() => {
                              if (!modifiable) return;
                              void commitStudents(students.map((x) => (x.id === s.id ? { ...x, active: !x.active } : x)));
                            }}
                            title={modifiable ? (s.active ? 'Khóa tài khoản' : 'Mở khóa tài khoản') : 'Danh sách chung / GV khác — không thể khóa'}
                            className="rounded-lg p-1.5 hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-35"
                            style={{ background: 'var(--bg-surface-2)' }}
                          >
                            {s.active ? <Lock className="h-3.5 w-3.5 text-amber-500" /> : <Unlock className="h-3.5 w-3.5 text-emerald-500" />}
                          </button>
                          <button
                            type="button"
                            disabled={!modifiable}
                            onClick={() => {
                              if (!modifiable) return;
                              void commitStudents(students.filter((x) => x.id !== s.id));
                            }}
                            title={modifiable ? 'Xóa tài khoản HS tự tạo' : 'Danh sách chung / GV khác — không thể xóa'}
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10 disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Teacher Whitelist */}
          <div className="tbs-card space-y-3.5 p-5 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold">Danh sách Giáo viên Được Cấp quyền (Google OAuth)</h3>
              {isSuperAdmin ? (
                <label className="tbs-btn-emerald inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs">
                  <Upload className="h-3.5 w-3.5" /> Nhập GV từ CSV
                  <input type="file" accept=".csv,.txt" className="hidden" onChange={(e) => void handleImportTeachersCsv(e)} />
                </label>
              ) : (
                <span className="rounded-full bg-sky-500/15 px-2.5 py-1 text-[11px] font-bold text-sky-600 dark:text-sky-300">
                  🌐 Dữ liệu chung (Chỉ Super Admin chỉnh sửa)
                </span>
              )}
            </div>

            {isSuperAdmin && (
            <form onSubmit={(e) => void handleAddTeacher(e)} className="grid gap-2 sm:grid-cols-5">
              <input type="email" required value={tEmail} onChange={(e) => setTEmail(e.target.value)} placeholder="Email Google GV *" className="rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
              <input value={tName} onChange={(e) => setTName(e.target.value)} placeholder="Họ tên Giáo viên" className="rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
              <input value={tDept} onChange={(e) => setTDept(e.target.value)} placeholder="Tổ chuyên môn" className="rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
              <select value={tRole} onChange={(e) => setTRole(e.target.value as AuthorizedTeacherAccount['role'])} className="rounded-xl px-2.5 py-2 font-semibold" style={{ background: 'var(--bg-surface-2)' }}>
                <option value="teacher">Giáo viên</option>
                <option value="dept_head">Tổ trưởng CM</option>
                <option value="super_admin">Quản trị viên</option>
              </select>
              <button type="submit" className="tbs-btn-primary inline-flex items-center justify-center gap-1 px-3 py-2">
                <Plus className="h-3.5 w-3.5" /> Cấp quyền GV
              </button>
            </form>
            )}

            <div className="space-y-2">
              {teachers.map((t) => (
                <div key={t.email} className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2.5" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                  <div>
                    <div className="font-bold">{t.name} <span className="tbs-mono text-[11px] opacity-75">({t.email})</span></div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{t.department} · Vai trò: <strong>{t.role}</strong></div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={!isSuperAdmin}
                      onClick={() => {
                        if (!isSuperAdmin) return;
                        void commitTeachers(teachers.map((x) => (x.email === t.email ? { ...x, active: !x.active } : x)));
                      }}
                      className={`rounded-lg px-2.5 py-1 font-bold disabled:cursor-not-allowed disabled:opacity-60 ${t.active ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/15 text-rose-500'}`}
                    >
                      {t.active ? 'Đang kích hoạt' : 'Tạm khóa'}
                    </button>
                    {isSuperAdmin && (
                      <button type="button" onClick={() => void commitTeachers(teachers.filter((x) => x.email !== t.email))} className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10" title="Xóa giáo viên">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Teacher PIN Security */}
          <div className="tbs-card space-y-3 p-5 lg:col-span-4">
            <h3 className="flex items-center gap-1.5 text-sm font-extrabold">
              <KeyRound className="h-4 w-4 text-amber-500" /> Đổi Mã PIN Giáo viên &amp; Student Lock
            </h3>
            <p style={{ color: 'var(--text-muted)' }}>
              Mã PIN dùng để mở khóa Chế độ Học sinh (Student Lock) và xác thực nhanh giáo viên trên máy lớp học. Lưu bằng hàm băm <strong>SHA-256 + Salt</strong> cục bộ (tuyệt đối không dùng mật khẩu cứng).
            </p>
            <form onSubmit={(e) => void handleSavePin(e)} className="space-y-2.5">
              <input
                type="password"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="Nhập mã PIN mới (>= 4 ký tự)..."
                className="w-full rounded-xl px-3 py-2"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              />
              <button type="submit" className="tbs-btn-gold w-full py-2 font-bold">
                Cập nhật Mã PIN Bảo mật
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
