import { useMemo, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CloudUpload,
  Download,
  Edit3,
  Printer,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { exportScoreboardCsv } from '@core/exam/cttAnalytics';
import {
  SCORECARD_TEMPLATE_META,
  buildPrintableScorecardHtml,
  type ScorecardTemplateId,
} from '@core/exam/scorecardTemplates';
import {
  computeEssayScore,
  getTt22Rank,
  round2,
  type EssayStepVerdict,
  type GradedStudentRecord,
  type ScoringConfig,
} from '@core/exam/scoringEngine';
import { callUnifiedGas, loadSheetsSyncConfig } from '@core/storage/sheetsSync';

interface ScoreboardPanelProps {
  students: GradedStudentRecord[];
  scoringConfig: ScoringConfig;
  onUpdateStudent: (updated: GradedStudentRecord) => void;
  onImportRoster: (newStudents: GradedStudentRecord[]) => void;
}

type FilterMode = 'all' | 'graded' | 'flagged' | 'missing';

export function ScoreboardPanel({
  students,
  scoringConfig,
  onUpdateStudent,
  onImportRoster,
}: ScoreboardPanelProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<GradedStudentRecord | null>(null);
  const [scorecardTpl, setScorecardTpl] = useState<ScorecardTemplateId>('school');
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  const handlePrintScorecard = (student: GradedStudentRecord) => {
    const html = buildPrintableScorecardHtml(student, 'Kỳ Kiểm tra Toán TBS (CV 7991)', scorecardTpl);
    const win = window.open('', '_blank', 'width=860,height=920');
    if (win) {
      win.document.write(html);
      win.document.close();
      win.focus();
    }
  };

  const flaggedCount = useMemo(
    () => students.filter((s) => s.status === 'graded' && (s.flags.length > 0 || s.confidence < 0.75)).length,
    [students]
  );

  const filtered = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return students.filter((s) => {
      if (filter === 'graded' && s.status !== 'graded') return false;
      if (filter === 'missing' && s.status !== 'missing') return false;
      if (filter === 'flagged' && !(s.status === 'graded' && (s.flags.length > 0 || s.confidence < 0.75))) return false;
      if (kw && !`${s.sbd} ${s.name} ${s.className} ${s.examCode}`.toLowerCase().includes(kw)) return false;
      return true;
    });
  }, [students, filter, search]);

  const handleImportCsvRoster = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const added: GradedStudentRecord[] = [];
    lines.forEach((line, idx) => {
      if (idx === 0 && /sbd|họ|name/i.test(line)) return;
      const cols = line.split(/[,;\t]/).map((c) => c.replace(/^"|"$/g, '').trim());
      const sbd = cols[0] || String(idx + 1).padStart(3, '0');
      const name = cols[1] || cols[0] || `Học sinh ${idx + 1}`;
      const cls = cols[2] || '12A1';
      added.push({
        id: `roster_${Date.now()}_${idx}`,
        sbd,
        name,
        className: cls,
        examCode: '101',
        status: 'missing',
        source: 'manual',
        p1: 0,
        p2: 0,
        p3: 0,
        p4: 0,
        total: 0,
        maxPoints: 10,
        confidence: 1,
        flags: [],
        wrongP1: [],
        wrongP2: [],
        wrongP3: [],
        essayVerdicts: [],
        tabSwitchCount: 0,
        note: 'Nạp từ danh sách lớp CSV',
        submittedAt: Date.now(),
      });
    });
    if (added.length > 0) {
      onImportRoster(added);
      setSyncMsg(`Đã nạp ${added.length} học sinh từ tệp CSV vào danh sách lớp!`);
    }
    e.target.value = '';
  };

  const handleExportCsv = () => {
    const csv = exportScoreboardCsv(students);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SoDiem_CV7991_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePushSheets = async () => {
    const cfg = loadSheetsSyncConfig();
    if (!cfg.gasWebAppUrl.trim()) {
      setSyncMsg('Chưa cấu hình URL Google Apps Script ở mục "Quản trị & Lưu trữ" -> tab Google Sheets & GAS.');
      return;
    }
    try {
      const rows = [
        ['STT', 'SBD', 'Họ và tên', 'Lớp', 'Mã đề', 'P.I', 'P.II', 'P.III', 'P.IV', 'TỔNG', 'Xếp loại', 'Ghi chú'],
        ...students.map((s, i) => [
          i + 1,
          s.sbd,
          s.name,
          s.className,
          s.examCode,
          s.p1,
          s.p2,
          s.p3,
          s.p4,
          s.total,
          getTt22Rank(s.total, s.maxPoints, s.status),
          s.note,
        ]),
      ];
      await callUnifiedGas('pushScores', cfg, { sheetTab: 'KetQua_CV7991_v4', rows });
      setSyncMsg(`Đã đồng bộ ${students.length} học sinh lên Google Sheets thành công!`);
    } catch (err) {
      setSyncMsg(err instanceof Error ? err.message : 'Lỗi đẩy Google Sheets.');
    }
  };

  const updateEditingVerdict = (stepIdx: number, verdict: EssayStepVerdict) => {
    if (!editing) return;
    const nextVerdicts: EssayStepVerdict[] = scoringConfig.essayRubric.map(
      (_, i) => (i === stepIdx ? verdict : editing.essayVerdicts[i] ?? 'sai')
    );
    const nextP4 = computeEssayScore(scoringConfig.essayRubric, nextVerdicts, scoringConfig.essayStrictness);
    const nextTotal = round2(editing.p1 + editing.p2 + editing.p3 + nextP4);
    setEditing({ ...editing, essayVerdicts: nextVerdicts, p4: nextP4, total: nextTotal, status: 'graded' });
  };

  return (
    <div className="space-y-4">
      {syncMsg && (
        <div className="rounded-xl bg-sky-500/15 px-4 py-2.5 text-xs font-semibold text-sky-600 dark:text-sky-400">
          {syncMsg}
        </div>
      )}

      {/* Filter & Export Bar */}
      <div className="tbs-card flex flex-wrap items-center justify-between gap-2 p-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `Tất cả (${students.length})` },
              { id: 'graded', label: `Đã chấm (${students.filter((s) => s.status === 'graded').length})` },
              { id: 'flagged', label: `Cần rà soát (${flaggedCount})` },
              { id: 'missing', label: `Thiếu bài (${students.filter((s) => s.status === 'missing').length})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className="rounded-xl px-3 py-1.5 font-semibold"
              style={{
                background: filter === f.id ? 'var(--accent-primary)' : 'var(--bg-surface-2)',
                color: filter === f.id ? '#fff' : 'var(--text-secondary)',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl px-3 py-1.5" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
            <Search className="h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm tên, SBD, mã đề..." className="bg-transparent outline-none" />
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl px-3 py-1.5 font-semibold" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
            <Upload className="h-3.5 w-3.5" /> Nhập DS lớp CSV
            <input type="file" accept=".csv,.txt" onChange={(e) => void handleImportCsvRoster(e)} className="hidden" />
          </label>
          <button type="button" onClick={handleExportCsv} className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-semibold" style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}>
            <Download className="h-3.5 w-3.5" /> Xuất Excel CSV
          </button>
          <button type="button" onClick={() => void handlePushSheets()} className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-semibold text-white" style={{ background: 'var(--accent-primary)' }}>
            <CloudUpload className="h-3.5 w-3.5" /> Ghi Google Sheets
          </button>
        </div>
      </div>

      {/* 12-Column CV 7991 Scoreboard Table */}
      <div className="tbs-card overflow-x-auto p-4">
        <table className="w-full text-left text-xs">
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
              <th className="py-2 pr-2">STT</th>
              <th className="py-2 pr-2">SBD</th>
              <th className="py-2 pr-3">Họ và tên</th>
              <th className="py-2 pr-2">Lớp</th>
              <th className="py-2 pr-2">Mã đề</th>
              <th className="py-2 pr-2">P.I</th>
              <th className="py-2 pr-2">P.II</th>
              <th className="py-2 pr-2">P.III</th>
              <th className="py-2 pr-2">P.IV</th>
              <th className="py-2 pr-2">TỔNG</th>
              <th className="py-2 pr-2">Xếp loại</th>
              <th className="py-2 text-right">Rà soát</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((s, idx) => {
              const rank = getTt22Rank(s.total, s.maxPoints, s.status);
              const needsReview = s.flags.length > 0 || s.confidence < 0.75;
              return (
                <tr key={s.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td className="py-2.5 pr-2">{idx + 1}</td>
                  <td className="tbs-mono py-2.5 pr-2 font-semibold">{s.sbd}</td>
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <span>{s.name}</span>
                      {needsReview && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-600 dark:text-amber-400">
                          <AlertTriangle className="h-3 w-3" /> Rà soát
                        </span>
                      )}
                    </div>
                    <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      Nguồn: {s.source} {s.note ? `· ${s.note}` : ''}
                    </div>
                  </td>
                  <td className="py-2.5 pr-2">{s.className}</td>
                  <td className="tbs-mono py-2.5 pr-2 font-bold">{s.examCode}</td>
                  <td className="py-2.5 pr-2">{s.status === 'missing' ? '—' : s.p1}</td>
                  <td className="py-2.5 pr-2">{s.status === 'missing' ? '—' : s.p2}</td>
                  <td className="py-2.5 pr-2">{s.status === 'missing' ? '—' : s.p3}</td>
                  <td className="py-2.5 pr-2">{s.status === 'missing' ? '—' : s.p4}</td>
                  <td className="py-2.5 pr-2 font-extrabold" style={{ color: 'var(--accent-primary)' }}>
                    {s.status === 'missing' ? '—' : s.total}
                  </td>
                  <td className="py-2.5 pr-2">
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{
                        background:
                          rank === 'Giỏi'
                            ? 'rgba(16,185,129,0.16)'
                            : rank === 'Khá'
                              ? 'rgba(14,165,233,0.16)'
                              : rank === 'Chưa đạt'
                                ? 'rgba(239,68,68,0.16)'
                                : 'var(--bg-surface-2)',
                        color:
                          rank === 'Giỏi'
                            ? '#059669'
                            : rank === 'Khá'
                              ? '#0284c7'
                              : rank === 'Chưa đạt'
                                ? '#dc2626'
                                : 'var(--text-secondary)',
                      }}
                    >
                      {rank}
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <select
                        value={scorecardTpl}
                        onChange={(e) => setScorecardTpl(e.target.value as ScorecardTemplateId)}
                        aria-label="Chọn mẫu phiếu điểm A4"
                        className="hidden rounded-lg px-1.5 py-1 text-[10px] font-semibold xl:inline-block"
                        style={{ background: 'var(--bg-surface-2)' }}
                      >
                        {(Object.keys(SCORECARD_TEMPLATE_META) as ScorecardTemplateId[]).map((k) => (
                          <option key={k} value={k}>{SCORECARD_TEMPLATE_META[k].label}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handlePrintScorecard(s)}
                        title="In Phiếu Điểm A4 (4 mẫu chuẩn Bộ/Sở/Trường/Tự luyện)"
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-blue-600 dark:text-sky-300"
                        style={{ background: 'var(--accent-soft)' }}
                      >
                        <Printer className="h-3 w-3" /> In A4
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing({ ...s })}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold"
                        style={{ background: 'var(--bg-surface-2)' }}
                      >
                        <Edit3 className="h-3 w-3" /> Chi tiết
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Live Grading Inspector Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm" onClick={() => setEditing(null)}>
          <div className="tbs-card max-h-[90vh] w-full max-w-2xl overflow-y-auto p-5 space-y-4 text-xs" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Trình Rà soát &amp; Chấm Tự luận — {editing.name} (SBD {editing.sbd})</h3>
              <button type="button" onClick={() => setEditing(null)}><X className="h-4 w-4" /></button>
            </div>

            {editing.imageRef && (
              <img src={editing.imageRef} alt="Bài làm học sinh" className="max-h-64 w-full rounded-xl border bg-white object-contain" style={{ borderColor: 'var(--border-subtle)' }} />
            )}

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(['p1', 'p2', 'p3', 'p4'] as const).map((field, i) => (
                <div key={field}>
                  <label className="mb-1 block font-semibold">Phần {['I (TN)', 'II (Đ/S)', 'III (TLN)', 'IV (TL)'][i]}</label>
                  <input
                    type="number"
                    step={0.05}
                    value={editing[field]}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 0;
                      const next = { ...editing, [field]: val, status: 'graded' as const };
                      next.total = round2(next.p1 + next.p2 + next.p3 + next.p4);
                      setEditing(next);
                    }}
                    className="w-full rounded-xl px-3 py-2 font-bold"
                    style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                  />
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <div className="font-bold">Chấm nhanh Phần IV theo Rubric ({scoringConfig.essayStrictness}):</div>
              {scoringConfig.essayRubric.map((step, idx) => (
                <div key={step.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl p-2.5" style={{ background: 'var(--bg-surface-2)' }}>
                  <div>
                    <strong>{step.questionLabel} ({step.maxPoints}đ):</strong> {step.description}
                  </div>
                  <select
                    value={editing.essayVerdicts[idx] ?? 'sai'}
                    onChange={(e) => updateEditingVerdict(idx, e.target.value as EssayStepVerdict)}
                    className="rounded-lg px-2 py-1 font-semibold"
                    style={{ background: 'var(--bg-surface)' }}
                  >
                    <option value="dung">Đúng trọn vẹn</option>
                    <option value="thieu_trinh_bay">Thiếu trình bày</option>
                    <option value="sai_tinh_toan">Sai tính toán</option>
                    <option value="sai">Sai / Không làm</option>
                  </select>
                </div>
              ))}
            </div>

            <textarea
              rows={2}
              value={editing.note}
              onChange={(e) => setEditing({ ...editing, note: e.target.value })}
              placeholder="Nhận xét gửi học sinh / phụ huynh..."
              className="w-full rounded-xl p-3"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />

            <div className="flex items-center justify-between">
              <div className="text-sm font-extrabold" style={{ color: 'var(--accent-primary)' }}>
                Tổng điểm: {editing.total} / {editing.maxPoints} đ ({getTt22Rank(editing.total, editing.maxPoints, 'graded')})
              </div>
              <button
                type="button"
                onClick={() => {
                  onUpdateStudent({ ...editing, flags: [], confidence: Math.max(editing.confidence, 0.98) });
                  setEditing(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white"
              >
                <CheckCircle2 className="h-4 w-4" /> Xác nhận &amp; Xóa cờ rà soát
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
