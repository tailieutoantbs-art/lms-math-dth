import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  Award,
  BarChart3,
  CalendarDays,
  Download,
  FileSpreadsheet,
  GraduationCap,
  RefreshCw,
  RotateCcw,
  School,
  Search,
  Trophy,
  User,
  Users,
} from 'lucide-react';
import { get, ref } from 'firebase/database';
import { useAuth } from '@core/auth/AuthContext';
import type { GradedStudentRecord } from '@core/exam/scoringEngine';
import { getUnifiedRtdb } from '@core/firebase/firebaseConfig';
import { kvGet, kvSet } from '@core/storage/unifiedIdb';
import { recordQuotaEvent } from '@core/storage/quotaTelemetry';
import { Tilt3D } from './Tilt3D';

type LookupScope = 'school' | 'grade' | 'class' | 'personal';

interface PortalLeaderboardPanelProps {
  zone2Grades: GradedStudentRecord[];
}

interface UnifiedLeaderboardRow {
  id: string;
  sbd: string;
  name: string;
  className: string;
  grade: number;
  examCode: string;
  examTitle: string;
  p1: number;
  p2: number;
  p3: number;
  p4: number;
  total: number;
  violations: number;
  submittedAt: number;
  status: GradedStudentRecord['status'];
}

const CYCLE_STORAGE_KEY = 'tbs_leaderboard_cycle_v5';
const CLOUD_CACHE_KEY = 'tbs_leaderboard_cloud_cache_v5';

function removeVietnameseTones(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function inferGradeFromClass(className: string, fallback = 12): number {
  const m = className.match(/^(\d{1,2})/);
  if (m) {
    const g = Number(m[1]);
    if (g >= 1 && g <= 12) return g;
  }
  return fallback;
}

function fromGradedRecord(r: GradedStudentRecord): UnifiedLeaderboardRow {
  return {
    id: r.id,
    sbd: r.sbd,
    name: r.name,
    className: r.className || 'Chưa rõ',
    grade: inferGradeFromClass(r.className || ''),
    examCode: r.examCode || '101',
    examTitle: `Mã đề ${r.examCode || '101'}`,
    p1: r.p1,
    p2: r.p2,
    p3: r.p3,
    p4: r.p4,
    total: r.total,
    violations: r.tabSwitchCount ?? 0,
    submittedAt: r.submittedAt || Date.now(),
    status: r.status,
  };
}

export function PortalLeaderboardPanel({ zone2Grades }: PortalLeaderboardPanelProps) {
  const { effectiveRole } = useAuth();
  const isTeacher =
    effectiveRole === 'super_admin' ||
    effectiveRole === 'dept_head' ||
    effectiveRole === 'teacher' ||
    effectiveRole === 'assistant';

  const [cloudRows, setCloudRows] = useState<UnifiedLeaderboardRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  const [scope, setScope] = useState<LookupScope>('school');
  const [gradeFilter, setGradeFilter] = useState('12');
  const [classFilter, setClassFilter] = useState('ALL');
  const [examFilter, setExamFilter] = useState('ALL');
  const [query, setQuery] = useState('');

  const [cycleMs, setCycleMs] = useState<number>(0);
  const [onlyCurrentCycle, setOnlyCurrentCycle] = useState(true);

  useEffect(() => {
    void kvGet<number>(CYCLE_STORAGE_KEY).then((v) => {
      if (typeof v === 'number' && v > 0) setCycleMs(v);
    });
    void kvGet<UnifiedLeaderboardRow[]>(CLOUD_CACHE_KEY).then((cached) => {
      if (Array.isArray(cached) && cached.length > 0) {
        setCloudRows(cached);
      }
    });
  }, []);

  const flash = (msg: string) => {
    setSyncMsg(msg);
    window.setTimeout(() => setSyncMsg(null), 4000);
  };

  const syncFromCloud = useCallback(async (showFeedback = false) => {
    setLoading(true);
    try {
      const db = getUnifiedRtdb();
      const snap = await get(ref(db, 'exam_rooms'));
      recordQuotaEvent('rtdbOps', 1);
      const pulled: UnifiedLeaderboardRow[] = [];
      if (snap.exists()) {
        const rooms = snap.val() as Record<string, { meta?: { title?: string }; submissions?: Record<string, Record<string, unknown>> }>;
        Object.entries(rooms).forEach(([roomCode, room]) => {
          const roomTitle = room.meta?.title || roomCode;
          const subs = room.submissions;
          if (!subs) return;
          Object.entries(subs).forEach(([subId, row]) => {
            const cls = String(row.studentClass ?? '');
            pulled.push({
              id: String(row.id ?? `${roomCode}_${subId}`),
              sbd: String(row.sbd ?? ''),
              name: String(row.studentName ?? 'Học sinh'),
              className: cls || 'Chưa rõ',
              grade: inferGradeFromClass(cls),
              examCode: String(row.examCode ?? roomCode),
              examTitle: roomTitle,
              p1: Number(row.p1 ?? 0),
              p2: Number(row.p2 ?? 0),
              p3: Number(row.p3 ?? 0),
              p4: Number(row.p4 ?? 0),
              total: Number(row.totalPoints ?? 0),
              violations: Number(row.tabSwitchCount ?? 0),
              submittedAt: Number(row.submittedAt ?? Date.now()),
              status: 'graded',
            });
          });
        });
      }
      if (pulled.length > 0) {
        setCloudRows(pulled);
        setCloudSynced(true);
        await kvSet(CLOUD_CACHE_KEY, pulled);
        if (showFeedback) flash(`☁️ Đã đồng bộ ${pulled.length} bài thi trực tuyến từ Firebase Cloud!`);
      } else if (showFeedback) {
        flash('Đã kiểm tra Cloud — hiện đang hiển thị dữ liệu Sổ điểm & bộ nhớ cục bộ.');
      }
    } catch {
      if (showFeedback) flash('Chưa kết nối được Cloud (hoặc chưa đăng nhập). Đang hiển thị dữ liệu cục bộ.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Merge zone2Grades + cloudRows, deduplicating by (sbd + examCode + submittedAt)
  const allRows = useMemo(() => {
    const map = new Map<string, UnifiedLeaderboardRow>();
    zone2Grades.forEach((g) => {
      const row = fromGradedRecord(g);
      map.set(`${row.sbd}|${row.examCode}|${row.id}`, row);
    });
    cloudRows.forEach((row) => {
      map.set(`${row.sbd}|${row.examCode}|${row.id}`, row);
    });
    return Array.from(map.values());
  }, [zone2Grades, cloudRows]);

  const uniqueClasses = useMemo(
    () => Array.from(new Set(allRows.map((r) => r.className).filter(Boolean))).sort(),
    [allRows]
  );

  const uniqueExams = useMemo(() => {
    const map = new Map<string, string>();
    allRows.forEach((r) => {
      if (r.examCode && !map.has(r.examCode)) map.set(r.examCode, r.examTitle || r.examCode);
    });
    return Array.from(map.entries());
  }, [allRows]);

  const filteredRows = useMemo(() => {
    const q = removeVietnameseTones(query);
    return allRows
      .filter((r) => {
        if (cycleMs > 0 && onlyCurrentCycle && r.submittedAt < cycleMs) return false;
        if (examFilter !== 'ALL' && r.examCode !== examFilter) return false;
        if (scope === 'grade' && String(r.grade) !== String(gradeFilter)) return false;
        if (scope === 'class' && classFilter !== 'ALL' && r.className !== classFilter) return false;
        if (q) {
          const hay = removeVietnameseTones(`${r.sbd} ${r.name} ${r.className} ${r.examCode} ${r.examTitle}`);
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.status === 'missing' && b.status !== 'missing') return 1;
        if (b.status === 'missing' && a.status !== 'missing') return -1;
        return b.total - a.total || b.submittedAt - a.submittedAt;
      });
  }, [allRows, cycleMs, onlyCurrentCycle, examFilter, scope, gradeFilter, classFilter, query]);

  // Best graded score per student for 3D Top 3 Podium
  const top3 = useMemo(() => {
    const bestByStudent = new Map<string, UnifiedLeaderboardRow>();
    filteredRows.forEach((r) => {
      if (r.status === 'missing') return;
      const key = `${r.sbd}_${r.className}`;
      const existing = bestByStudent.get(key);
      if (!existing || r.total > existing.total) bestByStudent.set(key, r);
    });
    return Array.from(bestByStudent.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 3);
  }, [filteredRows]);

  // 4 Summary KPI stats
  const stats = useMemo(() => {
    const graded = filteredRows.filter((r) => r.status !== 'missing');
    if (graded.length === 0) return null;
    const avg = graded.reduce((sum, r) => sum + r.total, 0) / graded.length;
    const max = Math.max(...graded.map((r) => r.total));
    const excellent = graded.filter((r) => r.total >= 8).length;
    return { count: graded.length, avg, max, excellent };
  }, [filteredRows]);

  const handleResetCycle = async () => {
    if (!window.confirm('Chốt kỳ Bảng Vàng mới từ thời điểm hiện tại? (Dữ liệu lịch sử vẫn được giữ nguyên)')) return;
    const now = Date.now();
    await kvSet(CYCLE_STORAGE_KEY, now);
    setCycleMs(now);
    setOnlyCurrentCycle(true);
    flash('🏆 Đã chốt kỳ Bảng Vàng mới thành công!');
  };

  const exportCsv = () => {
    if (filteredRows.length === 0) {
      flash('Không có dữ liệu để xuất.');
      return;
    }
    const header = 'Hang,SBD,HoTen,Lop,Khoi,MaDe,P1,P2,P3,P4,TongDiem,ViPham,TrangThai,ThoiGianNop';
    const lines = filteredRows.map(
      (r, i) =>
        `${i + 1},"${r.sbd}","${r.name}","${r.className}",${r.grade},"${r.examCode}",${r.p1},${r.p2},${r.p3},${r.p4},${r.total.toFixed(2)},${r.violations},"${r.status === 'missing' ? 'Vắng' : 'Đã chấm'}","${new Date(r.submittedAt).toLocaleString('vi-VN')}"`
    );
    const blob = new Blob(['\ufeff' + [header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BangVang_EDUMATH_TBS_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    flash(`Đã xuất ${filteredRows.length} kết quả ra tệp CSV!`);
  };

  const exportExcel = () => {
    if (filteredRows.length === 0) {
      flash('Không có dữ liệu để xuất.');
      return;
    }
    const esc = (s: string | number) =>
      String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const body = filteredRows
      .map(
        (r, i) =>
          `<tr><td>${i + 1}</td><td>${esc(r.sbd)}</td><td>${esc(r.name)}</td><td>${esc(r.className)}</td><td>${r.grade}</td><td>${esc(r.examCode)}</td><td>${r.p1}</td><td>${r.p2}</td><td>${r.p3}</td><td>${r.p4}</td><td><b>${r.status === 'missing' ? 'Vắng' : r.total.toFixed(2)}</b></td><td>${r.violations}</td><td>${esc(new Date(r.submittedAt).toLocaleString('vi-VN'))}</td></tr>`
      )
      .join('');
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"/></head><body><table border="1"><thead><tr><th>Hạng</th><th>SBD</th><th>Họ và tên</th><th>Lớp</th><th>Khối</th><th>Mã đề</th><th>P1</th><th>P2</th><th>P3</th><th>P4</th><th>Tổng điểm</th><th>Vi phạm</th><th>Thời gian nộp</th></tr></thead><tbody>${body}</tbody></table></body></html>`;
    const blob = new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BangVang_EDUMATH_TBS_${new Date().toISOString().slice(0, 10)}.xls`;
    a.click();
    URL.revokeObjectURL(url);
    flash(`Đã xuất ${filteredRows.length} kết quả ra tệp Excel (.xls)!`);
  };

  return (
    <div
      className="tbs-zone-hero tbs-fade-up space-y-6 !p-5 sm:!p-7"
      style={{ '--c1': '#f59e0b', '--c2': '#ea580c' } as CSSProperties}
    >
      {/* Header + Actions */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-3.5">
          <div className="tbs-cube shrink-0">
            <Trophy className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="tbs-display text-lg font-black sm:text-xl">Bảng Vàng Vinh Danh 3D &amp; Tra Cứu Điểm</h2>
              <span
                className="tbs-chip"
                style={{ '--c1': cloudSynced ? '#10b981' : '#64748b' } as CSSProperties}
              >
                {cloudSynced ? '☁️ Đã đồng bộ Cloud' : '💾 Sổ điểm & Cục bộ'}
              </span>
            </div>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
              Tra cứu theo 4 phạm vi: Toàn trường · Khối · Lớp · Cá nhân · Lọc theo Mã đề thi
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void syncFromCloud(true)}
            className="tbs-pill-btn"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Đồng bộ Cloud
          </button>
          <button
            type="button"
            onClick={exportExcel}
            className="tbs-btn-emerald inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> Xuất Excel
          </button>
          <button type="button" onClick={exportCsv} className="tbs-pill-btn">
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
          {isTeacher && (
            <button
              type="button"
              onClick={() => void handleResetCycle()}
              className="tbs-pill-btn is-gold"
              title="Bắt đầu kỳ vinh danh mới (vẫn lưu toàn bộ lịch sử)"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Chốt kỳ mới
            </button>
          )}
        </div>
      </div>

      {syncMsg && (
        <div className="relative z-10 rounded-xl bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          {syncMsg}
        </div>
      )}

      {/* 4 Lookup Scopes + Cycle Switcher */}
      <div className="relative z-10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'school', label: 'Toàn trường', Icon: School },
                { id: 'grade', label: 'Theo Khối', Icon: GraduationCap },
                { id: 'class', label: 'Theo Lớp', Icon: Users },
                { id: 'personal', label: 'Tra cứu Cá nhân', Icon: User },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setScope(id)}
                className={`tbs-tab ${scope === id ? 'is-active' : ''}`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
          </div>

          {cycleMs > 0 && (
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--text-muted)' }}>
                <CalendarDays className="h-3.5 w-3.5 text-amber-500" />
                Kỳ từ: {new Date(cycleMs).toLocaleDateString('vi-VN')}
              </span>
              <button
                type="button"
                onClick={() => setOnlyCurrentCycle((v) => !v)}
                className={`tbs-pill-btn ${onlyCurrentCycle ? 'is-gold is-active' : ''}`}
              >
                {onlyCurrentCycle ? 'Chỉ kỳ hiện tại' : 'Toàn lịch sử'}
              </button>
            </div>
          )}
        </div>

        {/* Multi-Filter Bar */}
        <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                scope === 'personal'
                  ? 'Nhập Số báo danh (VD: 001) hoặc Họ và tên học sinh...'
                  : 'Tìm nhanh SBD, Họ tên, Lớp, Mã đề (hỗ trợ không dấu)...'
              }
              className="w-full rounded-xl border py-2.5 pl-9 pr-3 font-semibold outline-none focus:border-amber-500"
              style={{ background: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
            />
          </div>

          {scope === 'grade' ? (
            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              aria-label="Lọc theo khối"
              className="rounded-xl border px-3 py-2.5 font-bold"
              style={{ background: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
            >
              {[12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((g) => (
                <option key={g} value={String(g)}>Khối {g}</option>
              ))}
            </select>
          ) : scope === 'class' ? (
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              aria-label="Lọc theo lớp"
              className="rounded-xl border px-3 py-2.5 font-bold"
              style={{ background: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="ALL">Tất cả lớp ({uniqueClasses.length})</option>
              {uniqueClasses.map((c) => (
                <option key={c} value={c}>Lớp {c}</option>
              ))}
            </select>
          ) : (
            <div
              className="flex items-center justify-between rounded-xl border px-3 py-2.5 font-bold"
              style={{ background: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
            >
              <span>Kết quả khớp</span>
              <span className="tbs-mono font-black text-amber-600 dark:text-amber-400">{filteredRows.length} bài</span>
            </div>
          )}

          <select
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
            aria-label="Lọc theo mã đề"
            className="truncate rounded-xl border px-3 py-2.5 font-bold"
            style={{ background: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
          >
            <option value="ALL">Tất cả mã đề ({uniqueExams.length})</option>
            {uniqueExams.map(([code, title]) => (
              <option key={code} value={code}>
                [{code}] {title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4 Summary 3D KPI Cards */}
      {stats && (
        <div className="relative z-10 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <Tilt3D c1="#4f46e5" c2="#06b6d4" max={5} className="p-4">
            <div className="flex items-center gap-1 font-bold" style={{ color: 'var(--text-muted)' }}>
              <BarChart3 className="h-3.5 w-3.5 text-indigo-500" /> Số bài đã chấm
            </div>
            <div className="tbs-mono mt-1 text-2xl font-black text-indigo-600 dark:text-indigo-300">{stats.count}</div>
          </Tilt3D>
          <Tilt3D c1="#10b981" c2="#14b8a6" max={5} className="p-4">
            <div className="flex items-center gap-1 font-bold" style={{ color: 'var(--text-muted)' }}>
              <Award className="h-3.5 w-3.5 text-emerald-500" /> Điểm cao nhất
            </div>
            <div className="tbs-mono mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-300">
              {stats.max.toFixed(2)}đ
            </div>
          </Tilt3D>
          <Tilt3D c1="#f59e0b" c2="#f97316" max={5} className="p-4">
            <div className="font-bold" style={{ color: 'var(--text-muted)' }}>Điểm trung bình</div>
            <div className="tbs-mono mt-1 text-2xl font-black text-amber-600 dark:text-amber-300">
              {stats.avg.toFixed(2)}đ
            </div>
          </Tilt3D>
          <Tilt3D c1="#8b5cf6" c2="#ec4899" max={5} className="p-4">
            <div className="font-bold" style={{ color: 'var(--text-muted)' }}>Bài đạt Giỏi (≥ 8đ)</div>
            <div className="tbs-mono mt-1 text-2xl font-black text-violet-600 dark:text-violet-300">
              {stats.excellent}
            </div>
          </Tilt3D>
        </div>
      )}

      {/* 3D Honor Podium (School / Grade / Class scopes) */}
      {scope !== 'personal' && top3.length > 0 && (
        <div className="relative z-10 mx-auto grid max-w-2xl grid-cols-3 items-end gap-4 pt-2">
          {[top3[1], top3[0], top3[2]].map((item, idx) => {
            const rank = idx === 1 ? 1 : idx === 0 ? 2 : 3;
            const styleClass =
              rank === 1
                ? 'h-36 bg-gradient-to-t from-amber-600 via-amber-500 to-yellow-300 shadow-amber-500/40'
                : rank === 2
                  ? 'h-28 bg-gradient-to-t from-slate-500 via-slate-400 to-slate-200 shadow-slate-400/35'
                  : 'h-24 bg-gradient-to-t from-orange-700 via-orange-500 to-amber-400 shadow-orange-500/35';
            return (
              <div key={rank} className="text-center">
                {item ? (
                  <>
                    <div className="text-2xl leading-none">{rank === 1 ? '👑' : rank === 2 ? '🥈' : '🥉'}</div>
                    <div className="mt-1 truncate text-sm font-extrabold">{item.name}</div>
                    <div className="mb-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                      {item.className} ·{' '}
                      <strong className="tbs-mono" style={{ color: 'var(--accent-primary)' }}>
                        {item.total.toFixed(2)}đ
                      </strong>
                    </div>
                  </>
                ) : (
                  <div className="mb-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>—</div>
                )}
                <div
                  className={`${styleClass} flex items-center justify-center rounded-t-2xl border-t border-white/50 text-3xl font-black text-white shadow-xl`}
                  style={{ boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.45), 0 12px 24px -10px rgba(15,23,42,0.45)' }}
                >
                  #{rank}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Results Table */}
      <div
        className="relative z-10 max-h-[55vh] overflow-auto rounded-2xl border"
        style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-surface)' }}
      >
        <table className="w-full border-collapse text-left text-[13px]">
          <thead className="sticky top-0 z-10" style={{ background: 'var(--bg-surface-2)' }}>
            <tr style={{ color: 'var(--text-secondary)' }}>
              <th className="px-3.5 py-3">#</th>
              <th className="px-3.5 py-3">Học sinh</th>
              <th className="px-3.5 py-3">Lớp / Khối</th>
              <th className="px-3.5 py-3">Mã đề</th>
              <th className="px-3.5 py-3 text-right">P1 / P2 / P3 / P4</th>
              <th className="px-3.5 py-3 text-right">Tổng điểm</th>
              <th className="px-3.5 py-3 text-center">Vi phạm</th>
              <th className="px-3.5 py-3 text-right">Thời gian nộp</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                  {loading
                    ? 'Đang tải dữ liệu Bảng Vàng từ Cloud...'
                    : 'Chưa có bài nộp nào khớp bộ lọc. Hãy đổi phạm vi lọc hoặc hoàn thành bài thi tại Phòng Thi!'}
                </td>
              </tr>
            ) : (
              filteredRows.map((r, idx) => (
                <tr
                  key={`${r.id}_${idx}`}
                  className="border-t transition hover:bg-amber-500/5"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <td className="px-3.5 py-2.5 font-extrabold">
                    {r.status === 'missing'
                      ? '—'
                      : idx === 0
                        ? '🥇'
                        : idx === 1
                          ? '🥈'
                          : idx === 2
                            ? '🥉'
                            : idx + 1}
                  </td>
                  <td className="px-3.5 py-2.5 font-bold">
                    {r.name}{' '}
                    <span className="tbs-mono text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                      ({r.sbd})
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5">
                    {r.className}{' '}
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      (K{r.grade})
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5">
                    <span className="tbs-mono text-xs font-bold" style={{ color: 'var(--accent-primary)' }}>
                      {r.examCode}
                    </span>
                  </td>
                  <td className="tbs-mono px-3.5 py-2.5 text-right text-xs" style={{ color: 'var(--text-muted)' }}>
                    {r.p1} / {r.p2} / {r.p3} / {r.p4}
                  </td>
                  <td className="tbs-mono px-3.5 py-2.5 text-right font-black">
                    {r.status === 'missing' ? (
                      <span className="text-xs font-bold text-slate-400">Vắng</span>
                    ) : (
                      <span className="text-emerald-600 dark:text-emerald-400">{r.total.toFixed(2)} đ</span>
                    )}
                  </td>
                  <td className="px-3.5 py-2.5 text-center">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                        r.violations > 0 ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400' : 'opacity-50'
                      }`}
                    >
                      {r.violations}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 text-right text-xs" style={{ color: 'var(--text-muted)' }}>
                    {r.submittedAt ? new Date(r.submittedAt).toLocaleString('vi-VN') : '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
