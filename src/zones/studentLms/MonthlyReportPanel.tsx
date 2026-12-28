import { useState } from 'react';
import { Award, CheckCircle2, Copy, Lock, Plus, Printer, Unlock } from 'lucide-react';
import {
  buildCertificateHtml,
  buildZaloParentSummary,
  type MonthlySnapshot,
  type Student360Record,
} from '@core/lms/student360Store';

interface MonthlyReportPanelProps {
  student: Student360Record;
  onUpdateStudent: (updated: Student360Record) => void;
}

export function MonthlyReportPanel({ student, onUpdateStudent }: MonthlyReportPanelProps) {
  const [month, setMonth] = useState('2026-12');
  const [avgScore, setAvgScore] = useState(7.5);
  const [comment, setComment] = useState('');
  const [certTitle, setCertTitle] = useState('Hoàn thành xuất sắc Lộ trình Vá gốc & Chinh phục Toán học');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleAddSnapshot = () => {
    const masteredCount = Object.values(student.skillMastery).filter(
      (v) => v === 'mastered' || v === 'solid'
    ).length;

    const tt22Rating: MonthlySnapshot['tt22Rating'] =
      avgScore >= 8 ? 'Tốt' : avgScore >= 6.5 ? 'Khá' : avgScore >= 5 ? 'Đạt' : 'Chưa đạt';
    const tt27PrimaryRating: MonthlySnapshot['tt27PrimaryRating'] =
      avgScore >= 8 ? 'Hoàn thành tốt' : avgScore >= 5 ? 'Hoàn thành' : 'Chưa hoàn thành';

    const snap: MonthlySnapshot = {
      id: `snap_${month}_${Date.now()}`,
      month,
      avgScore,
      masteredSkillsCount: masteredCount,
      microWins: student.microWins,
      tt22Rating,
      tt27PrimaryRating,
      locked: false,
      teacherComment: comment.trim() || 'Học sinh duy trì nhịp học đều đặn.',
      createdAt: Date.now(),
    };

    onUpdateStudent({
      ...student,
      monthlySnapshots: [snap, ...student.monthlySnapshots],
    });
    setComment('');
    showToast(`Đã chốt Báo cáo Tháng ${month} cho ${student.fullName}!`);
  };

  const handleLockSnapshot = (snapId: string) => {
    const next = student.monthlySnapshots.map((s) =>
      s.id === snapId ? { ...s, locked: true } : s
    );
    onUpdateStudent({ ...student, monthlySnapshots: next });
    showToast('Đã khóa Snapshot bất biến — tuân thủ quy tắc bảo vệ monthly_snapshots của Firestore!');
  };

  const handlePrintCertificate = () => {
    const html = buildCertificateHtml(student, certTitle);
    const w = window.open('', '_blank', 'width=1024,height=720');
    if (!w) return;
    w.document.write(html);
    w.document.close();
    setTimeout(() => w.print(), 300);
  };

  const zaloSummary = buildZaloParentSummary(student);

  return (
    <div className="space-y-4">
      {toast && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2 text-xs">
        {/* Create & Lock Monthly Snapshot */}
        <div className="tbs-card space-y-3 p-5">
          <h3 className="text-sm font-bold">
            Chốt Báo cáo Tháng ({student.grade <= 5 ? 'Thông tư 27 · Tiểu học' : 'Thông tư 22 · THCS/THPT'})
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block font-semibold">Tháng báo cáo</label>
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="w-full rounded-xl px-3 py-2"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Điểm trung bình tháng</label>
              <input
                type="number"
                step={0.1}
                min={0}
                max={10}
                value={avgScore}
                onChange={(e) => setAvgScore(Number(e.target.value) || 0)}
                className="w-full rounded-xl px-3 py-2 font-bold"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              />
            </div>
          </div>
          <textarea
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Nhận xét sư phạm & khuyến nghị gửi gia đình..."
            className="w-full rounded-xl p-3"
            style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
          />
          <button
            type="button"
            onClick={handleAddSnapshot}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-bold text-white"
            style={{ background: 'var(--accent-primary)' }}
          >
            <Plus className="h-3.5 w-3.5" /> Tạo bản ghi Báo cáo Tháng
          </button>

          {/* Snapshot List */}
          <div className="space-y-2 pt-2">
            {student.monthlySnapshots.map((s) => (
              <div
                key={s.id}
                className="rounded-xl p-3"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold">
                    Tháng {s.month} · TB <span style={{ color: 'var(--accent-primary)' }}>{s.avgScore}đ</span> ·{' '}
                    {student.grade <= 5 ? `TT27: ${s.tt27PrimaryRating}` : `TT22: ${s.tt22Rating}`}
                  </div>
                  {s.locked ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      <Lock className="h-3 w-3" /> Đã khóa bất biến
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleLockSnapshot(s.id)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold"
                      style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
                    >
                      <Unlock className="h-3 w-3" /> Khóa Snapshot
                    </button>
                  )}
                </div>
                <div className="mt-1" style={{ color: 'var(--text-secondary)' }}>{s.teacherComment}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Zalo Summary + Printable Certificate */}
        <div className="space-y-4">
          <div className="tbs-card space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Tin nhắn Báo cáo gửi Zalo Phụ huynh</h3>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(zaloSummary);
                  showToast('Đã sao chép tin nhắn báo cáo chuẩn Zalo!');
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
              >
                <Copy className="h-3.5 w-3.5" /> Sao chép Zalo
              </button>
            </div>
            <pre
              className="whitespace-pre-wrap rounded-xl p-3.5 leading-relaxed"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            >
              {zaloSummary}
            </pre>
          </div>

          <div className="tbs-card space-y-3 p-5">
            <h3 className="flex items-center gap-1.5 text-sm font-bold">
              <Award className="h-4 w-4 text-amber-500" /> In Giấy Khen / Chứng nhận Hoàn thành Chặng
            </h3>
            <input
              value={certTitle}
              onChange={(e) => setCertTitle(e.target.value)}
              className="w-full rounded-xl px-3 py-2"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />
            <button
              type="button"
              onClick={handlePrintCertificate}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 font-bold text-slate-950 hover:bg-amber-400"
            >
              <Printer className="h-4 w-4" /> Xem &amp; In Chứng nhận A4 Ngang
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
