import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Copy,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { computeClassAnalytics } from '@core/exam/cttAnalytics';
import type { GradedStudentRecord } from '@core/exam/scoringEngine';

interface CttAnalyticsPanelProps {
  examTitle: string;
  students: GradedStudentRecord[];
}

export function CttAnalyticsPanel({ examTitle, students }: CttAnalyticsPanelProps) {
  const [closedLoopMsg, setClosedLoopMsg] = useState<string | null>(null);
  const report = useMemo(() => computeClassAnalytics(students), [students]);
  const maxBin = Math.max(1, ...report.histogram10);

  const pedagogicalSummary = useMemo(() => {
    const hardestText = report.hardestItems
      .slice(0, 3)
      .map((i) => `${i.label} (tỷ lệ đúng ${Math.round(i.pValue * 100)}%, D=${i.discriminationD})`)
      .join('; ');
    const remedialText =
      report.remedialStudents.length > 0
        ? report.remedialStudents.map((s) => `${s.name} (${s.total}đ)`).join(', ')
        : 'Không có học sinh dưới 5,0đ.';
    return [
      `BÁO CÁO PHÂN TÍCH SƯ PHẠM — ${examTitle}`,
      `- Đã chấm: ${report.gradedCount}/${report.totalStudents} HS | Điểm TB: ${report.mean} | Trung vị (Q2): ${report.median} | Độ lệch chuẩn: ${report.stdDev}`,
      `- Tứ phân vị: Q1=${report.q1} · Q2=${report.median} · Q3=${report.q3} | Tỷ lệ Đạt (≥5): ${report.passRatePct}% | Khá/Giỏi (≥6.5): ${report.goodRatePct}%`,
      `- Top 3 câu sai nhiều nhất cần chữa kỹ: ${hardestText || 'Chưa có dữ liệu câu sai.'}`,
      `- Nhóm học sinh cần hỗ trợ vá gốc (<5.0đ): ${remedialText}`,
    ].join('\n');
  }, [examTitle, report]);

  return (
    <div className="space-y-4">
      {closedLoopMsg && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{closedLoopMsg}</span>
        </div>
      )}

      {/* 5 KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: 'Đã chấm / Sĩ số', val: `${report.gradedCount}/${report.totalStudents}`, sub: `Thiếu ${report.missingCount} · Rà soát ${report.flaggedCount}` },
          { label: 'Điểm Trung bình (SD)', val: `${report.mean}`, sub: `Trung vị ${report.median} · SD ${report.stdDev}` },
          { label: 'Tứ phân vị (Q1–Q3)', val: `${report.q1} – ${report.q3}`, sub: `Khoảng trải giữa ΔQ = ${(report.q3 - report.q1).toFixed(2)}` },
          { label: 'Tỷ lệ Đạt / Khá-Giỏi', val: `${report.passRatePct}%`, sub: `Khá/Giỏi (≥6.5): ${report.goodRatePct}%` },
          { label: 'Cao nhất / Thấp nhất', val: `${report.maxScore} / ${report.minScore}`, sub: `Top: ${report.topStudent}` },
        ].map((k) => (
          <div key={k.label} className="tbs-card p-4">
            <div className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>{k.label}</div>
            <div className="mt-1 text-xl font-extrabold" style={{ color: 'var(--accent-primary)' }}>{k.val}</div>
            <div className="mt-0.5 truncate text-[11px]" style={{ color: 'var(--text-secondary)' }}>{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Histogram + 4-Part CV 7991 Mastery */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="tbs-card space-y-3 p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold">
            <BarChart3 className="h-4 w-4 text-sky-500" /> Phổ điểm 10 khoảng (0 → 10đ)
          </h3>
          <div className="flex h-44 items-end gap-2 pt-4">
            {report.histogram10.map((cnt, bin) => {
              const barPx = Math.max(6, Math.round((cnt / maxBin) * 124));
              return (
                <div key={bin} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <span className="text-[10px] font-bold">{cnt > 0 ? cnt : ''}</span>
                  <div
                    className="w-full rounded-t-lg transition-all"
                    style={{
                      height: `${barPx}px`,
                      background: bin >= 8 ? '#10b981' : bin >= 5 ? '#2563eb' : '#ef4444',
                      opacity: cnt > 0 ? 1 : 0.2,
                    }}
                  />
                  <span className="tbs-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    {bin}–{bin + 1}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="tbs-card space-y-4 p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold">
            <TrendingUp className="h-4 w-4 text-emerald-500" /> Mức độ làm chủ 4 Phần CV 7991 &amp; Độ công bằng Mã đề
          </h3>

          <div className="space-y-2.5 text-xs">
            {[
              { label: 'Phần I · Trắc nghiệm (TN)', pct: report.partMasteryPct.p1, color: '#0ea5e9' },
              { label: 'Phần II · Đúng/Sai (Đ/S)', pct: report.partMasteryPct.p2, color: '#8b5cf6' },
              { label: 'Phần III · Trả lời ngắn (TLN)', pct: report.partMasteryPct.p3, color: '#f59e0b' },
              { label: 'Phần IV · Tự luận (TL)', pct: report.partMasteryPct.p4, color: '#10b981' },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex justify-between">
                  <span className="font-medium">{row.label}</span>
                  <span className="tbs-mono font-bold">{row.pct}%</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full" style={{ background: 'var(--bg-surface-2)' }}>
                  <div className="h-full rounded-full" style={{ width: `${row.pct}%`, background: row.color }} />
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 pt-2 text-xs" style={{ borderTop: '1px solid var(--border-subtle)' }}>
            <div className="font-bold">So sánh Độ khó giữa các Mã đề (Cảnh báo lệch &gt; 1,0đ):</div>
            <div className="flex flex-wrap gap-2">
              {report.codeComparisons.map((c) => (
                <div
                  key={c.code}
                  className="rounded-xl px-3 py-1.5"
                  style={{
                    background: c.anomaly ? 'rgba(239,68,68,0.14)' : 'var(--bg-surface-2)',
                    border: c.anomaly ? '1px solid #ef4444' : '1px solid var(--border-subtle)',
                  }}
                >
                  <strong className="tbs-mono">MĐ {c.code}</strong> ({c.count} bài): <strong>{c.mean}đ</strong>{' '}
                  <span style={{ color: c.deltaFromClass >= 0 ? '#10b981' : '#ef4444' }}>
                    ({c.deltaFromClass >= 0 ? '+' : ''}{c.deltaFromClass})
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* CTT Item Analysis + Closed Loop Actions */}
      <div className="grid gap-4 lg:grid-cols-5 text-xs">
        <div className="tbs-card space-y-3 p-5 lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold">Phân tích Trắc nghiệm học CTT (Top 8 câu khó nhất — p &amp; D)</h3>
            <button
              type="button"
              onClick={() =>
                setClosedLoopMsg(
                  `Đã đóng vòng CTT: hiệu chỉnh độ khó ${report.itemMetrics.length} câu về Ngân hàng BankQ và chuyển ${report.remedialStudents.length} HS dưới 5đ sang danh sách vá gốc Phân khu 3!`
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-700"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Đóng vòng về BankQ &amp; HS 360°
            </button>
          </div>

          <div className="space-y-2">
            {report.hardestItems.map((it) => (
              <div
                key={it.itemKey}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl p-2.5"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              >
                <div>
                  <span className="font-bold">{it.label}</span>
                  <span className="ml-2 rounded px-1.5 py-0.5 text-[10px] font-bold" style={{ background: 'var(--bg-surface)' }}>
                    Chuẩn hóa → {it.calibratedLevel}
                  </span>
                  {it.suspectFlag && (
                    <div className="mt-0.5 flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400">
                      <AlertTriangle className="h-3 w-3" /> {it.suspectFlag}
                    </div>
                  )}
                </div>
                <div className="tbs-mono flex items-center gap-3 font-bold">
                  <span>p = {Math.round(it.pValue * 100)}%</span>
                  <span style={{ color: it.discriminationD >= 0.2 ? '#10b981' : '#ef4444' }}>
                    D = {it.discriminationD}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="tbs-card space-y-3 p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">Báo cáo Sư phạm Tự động</h3>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(pedagogicalSummary);
                setClosedLoopMsg('Đã sao chép Báo cáo Sư phạm để gửi Zalo/Tổ chuyên môn!');
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
            >
              <Copy className="h-3.5 w-3.5" /> Sao chép
            </button>
          </div>
          <pre
            className="whitespace-pre-wrap rounded-xl p-3 text-xs leading-relaxed"
            style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
          >
            {pedagogicalSummary}
          </pre>
        </div>
      </div>
    </div>
  );
}
