import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Flame,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type { Student360Record } from '@core/lms/student360Store';
import { findRootBottlenecks } from '@core/lms/remedialGraph';
import { getDueFsrsCards } from '@core/lms/fsrsEngine';

interface Roster360PanelProps {
  students: Student360Record[];
  activeStudentId: string;
  onSelectStudent: (id: string) => void;
  onAddStudent: (student: Student360Record) => void;
  onUpdateStudent: (student: Student360Record) => void;
  onDeleteStudent?: (id: string) => void;
  canModifyStudent?: (student: Student360Record) => boolean;
  onSyncFromZone2: () => void;
}

const STAGE_META: Record<1 | 2 | 3 | 4, { label: string; color: string }> = {
  1: { label: 'Chặng 1 · Mất gốc sâu', color: '#ef4444' },
  2: { label: 'Chặng 2 · Vá nền tảng', color: '#f59e0b' },
  3: { label: 'Chặng 3 · Củng cố', color: '#0ea5e9' },
  4: { label: 'Chặng 4 · Bứt phá', color: '#10b981' },
};

export function Roster360Panel({
  students,
  activeStudentId,
  onSelectStudent,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
  canModifyStudent,
  onSyncFromZone2,
}: Roster360PanelProps) {
  const [classFilter, setClassFilter] = useState('ALL');
  const [stageFilter, setStageFilter] = useState<'ALL' | 1 | 2 | 3 | 4>('ALL');
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  // Add student form
  const [newName, setNewName] = useState('');
  const [newClass, setNewClass] = useState('12A1');
  const [newGrade, setNewGrade] = useState(12);
  const [newSbd, setNewSbd] = useState('');
  const [newPhone, setNewPhone] = useState('');

  const classes = useMemo(
    () => Array.from(new Set(students.map((s) => s.className).filter(Boolean))).sort(),
    [students]
  );

  const filtered = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return students.filter((s) => {
      if (classFilter !== 'ALL' && s.className !== classFilter) return false;
      if (stageFilter !== 'ALL' && s.obstacleStage !== stageFilter) return false;
      if (kw && !`${s.fullName} ${s.sbd} ${s.className}`.toLowerCase().includes(kw)) return false;
      return true;
    });
  }, [students, classFilter, stageFilter, search]);

  const activeStudent = students.find((s) => s.id === activeStudentId) ?? students[0] ?? null;

  const handleCreateStudent = () => {
    if (!newName.trim()) return;
    const rec: Student360Record = {
      id: `st360_${Date.now()}`,
      sbd: newSbd.trim() || String(students.length + 1).padStart(3, '0'),
      fullName: newName.trim(),
      className: newClass.trim() || '12A1',
      grade: newGrade,
      teacherName: 'Giáo viên bộ môn',
      parentPhone: newPhone.trim(),
      obstacleStage: 2,
      riskTags: [],
      adminDirective: '',
      xp: 0,
      level: 1,
      streakDays: 0,
      microWins: 0,
      competencies: { TDLL: 60, MHHT: 60, GQVD: 60, GTT: 65, CCPT: 70 },
      skillMastery: {},
      errorNotebook: [],
      weeklyRoadmap: [],
      monthlySnapshots: [],
      lastActiveAt: Date.now(),
    };
    onAddStudent(rec);
    onSelectStudent(rec.id);
    setNewName('');
    setNewSbd('');
    setNewPhone('');
    setAddOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Top Filters & Closed-Loop Sync Bar */}
      <div className="tbs-card flex flex-wrap items-center justify-between gap-2 p-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl px-3 py-1.5" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
            <Search className="h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm tên, SBD, lớp..." className="bg-transparent outline-none" />
          </div>

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="rounded-xl px-3 py-1.5"
            style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
          >
            <option value="ALL">Tất cả lớp ({classes.length})</option>
            {classes.map((c) => (
              <option key={c} value={c}>Lớp {c}</option>
            ))}
          </select>

          <select
            value={String(stageFilter)}
            onChange={(e) => setStageFilter(e.target.value === 'ALL' ? 'ALL' : (Number(e.target.value) as 1 | 2 | 3 | 4))}
            className="rounded-xl px-3 py-1.5"
            style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
          >
            <option value="ALL">Mọi chặng trở ngại</option>
            <option value="1">Chặng 1 · Mất gốc sâu</option>
            <option value="2">Chặng 2 · Vá nền tảng</option>
            <option value="3">Chặng 3 · Củng cố</option>
            <option value="4">Chặng 4 · Bứt phá</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onSyncFromZone2}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-700"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Đồng bộ từ Sổ điểm Phòng thi
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-bold text-white"
            style={{ background: 'var(--accent-primary)' }}
          >
            <Plus className="h-3.5 w-3.5" /> Thêm Học sinh
          </button>
        </div>
      </div>

      {/* Main Split: Roster List + Active Student 360° Deep Card */}
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="space-y-2.5 lg:col-span-2">
          {filtered.map((st) => {
            const active = st.id === activeStudent?.id;
            const stage = STAGE_META[st.obstacleStage];
            const dueCount = getDueFsrsCards(st.errorNotebook).length;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onSelectStudent(st.id)}
                className="tbs-card w-full p-4 text-left transition"
                style={{
                  borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                  background: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold">{st.fullName}</div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Lớp {st.className} · SBD {st.sbd} · Khối {st.grade}
                    </div>
                  </div>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                    style={{ background: `${stage.color}22`, color: stage.color }}
                  >
                    {stage.label}
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="h-3 w-3 text-amber-500" /> {st.microWins} Micro-Wins
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Flame className="h-3 w-3 text-orange-500" /> {st.streakDays} ngày
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Award className="h-3 w-3 text-sky-500" /> Lv.{st.level} ({st.xp} XP)
                  </span>
                  {dueCount > 0 && (
                    <span className="rounded bg-rose-500/15 px-1.5 py-0.5 font-semibold text-rose-600 dark:text-rose-400">
                      {dueCount} lỗi đến hạn FSRS
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Student 360° Deep View */}
        {activeStudent && (
          <div className="tbs-card space-y-4 p-5 lg:col-span-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>
                  <UserCheck className="h-4 w-4" /> Hồ sơ Học sinh 360° · {activeStudent.teacherName}
                </div>
                <h2 className="mt-1 text-xl font-extrabold">
                  {activeStudent.fullName} — Lớp {activeStudent.className}
                </h2>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  SBD: {activeStudent.sbd} · Phụ huynh: {activeStudent.parentPhone || 'Chưa cập nhật'} · Cấp {activeStudent.level} ({activeStudent.xp} XP)
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded-xl px-2.5 py-1 text-[11px] font-bold"
                  style={{
                    background: activeStudent.isShared || !activeStudent.ownerUid || activeStudent.ownerUid === 'system'
                      ? 'rgba(14,165,233,0.14)'
                      : 'rgba(16,185,129,0.14)',
                    color: activeStudent.isShared || !activeStudent.ownerUid || activeStudent.ownerUid === 'system'
                      ? '#0284c7'
                      : '#059669',
                  }}
                >
                  {activeStudent.isShared || !activeStudent.ownerUid || activeStudent.ownerUid === 'system'
                    ? '🌐 Dữ liệu chung (Chỉ Admin sửa/xóa)'
                    : '👤 HS tự tạo'}
                </span>
                <span
                  className="rounded-xl px-3 py-1.5 text-xs font-bold"
                  style={{
                    background: `${STAGE_META[activeStudent.obstacleStage].color}22`,
                    color: STAGE_META[activeStudent.obstacleStage].color,
                  }}
                >
                  {STAGE_META[activeStudent.obstacleStage].label}
                </span>
                {onDeleteStudent && (!canModifyStudent || canModifyStudent(activeStudent)) && (
                  <button
                    type="button"
                    onClick={() => onDeleteStudent(activeStudent.id)}
                    className="inline-flex items-center gap-1 rounded-xl bg-rose-500/12 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-500/20"
                    title="Xóa hồ sơ học sinh tự tạo"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Xóa HS
                  </button>
                )}
              </div>
            </div>

            {/* 5 GDPT 2018 Math Competencies */}
            <div className="space-y-2 rounded-2xl p-4 text-xs" style={{ background: 'var(--bg-surface-2)' }}>
              <div className="font-bold">5 Năng lực Toán học Cốt lõi (GDPT 2018)</div>
              {(
                [
                  ['TDLL', 'Tư duy & Lập luận Toán học', '#2563eb'],
                  ['MHHT', 'Mô hình hóa Toán học', '#0ea5e9'],
                  ['GQVD', 'Giải quyết vấn đề Toán học', '#10b981'],
                  ['GTT', 'Giao tiếp Toán học', '#8b5cf6'],
                  ['CCPT', 'Sử dụng công cụ & Phương tiện', '#f59e0b'],
                ] as const
              ).map(([code, label, color]) => {
                const val = activeStudent.competencies[code];
                return (
                  <div key={code}>
                    <div className="flex justify-between">
                      <span>{label}</span>
                      <span className="tbs-mono font-bold">{val}%</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full" style={{ background: 'var(--bg-surface)' }}>
                      <div className="h-full rounded-full" style={{ width: `${val}%`, background: color }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Detected Root Bottlenecks + Risk Tags */}
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-xl p-3.5" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                <div className="font-bold">Nút thắt gốc cần vá trước:</div>
                {(() => {
                  const roots = findRootBottlenecks(activeStudent.skillMastery, activeStudent.grade);
                  if (roots.length === 0) {
                    return <div className="mt-1.5 text-emerald-600 dark:text-emerald-400">Không phát hiện lỗ hổng gốc!</div>;
                  }
                  return (
                    <ul className="mt-1.5 space-y-1">
                      {roots.slice(0, 3).map((r) => (
                        <li key={r.id} className="flex items-center gap-1.5">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                          <span><strong>{r.id}:</strong> {r.name}</span>
                        </li>
                      ))}
                    </ul>
                  );
                })()}
              </div>

              <div className="rounded-xl p-3.5" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                <div className="font-bold">Chỉ đạo của Tổ trưởng / GV (Admin Directive):</div>
                <textarea
                  rows={3}
                  value={activeStudent.adminDirective}
                  onChange={(e) => onUpdateStudent({ ...activeStudent, adminDirective: e.target.value })}
                  placeholder="Ghi chú chỉ đạo chuyên môn cho trường hợp học sinh này..."
                  className="mt-1.5 w-full rounded-lg p-2 text-xs outline-none"
                  style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add Student Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm" onClick={() => setAddOpen(false)}>
          <div className="tbs-card w-full max-w-md space-y-3 p-5 text-xs" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Thêm Học sinh vào Hồ sơ 360°</h3>
              <button type="button" onClick={() => setAddOpen(false)}><X className="h-4 w-4" /></button>
            </div>
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Họ và tên học sinh" className="w-full rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
            <div className="grid grid-cols-3 gap-2">
              <input value={newClass} onChange={(e) => setNewClass(e.target.value)} placeholder="Lớp (12A1)" className="rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
              <input type="number" min={1} max={12} value={newGrade} onChange={(e) => setNewGrade(Number(e.target.value) || 12)} placeholder="Khối" className="rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
              <input value={newSbd} onChange={(e) => setNewSbd(e.target.value)} placeholder="SBD" className="tbs-mono rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
            </div>
            <input value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="SĐT Phụ huynh (tùy chọn)" className="w-full rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAddOpen(false)} className="rounded-xl px-4 py-2 font-semibold" style={{ background: 'var(--bg-surface-2)' }}>Hủy</button>
              <button type="button" onClick={handleCreateStudent} className="rounded-xl px-4 py-2 font-bold text-white" style={{ background: 'var(--accent-primary)' }}>Thêm học sinh</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
