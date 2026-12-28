import { Calendar, CheckCircle2, Flame, HeartHandshake, Sparkles } from 'lucide-react';
import { getDueFsrsCards } from '@core/lms/fsrsEngine';
import { findRootBottlenecks } from '@core/lms/remedialGraph';
import type { Student360Record } from '@core/lms/student360Store';

interface ParentPortalPanelProps {
  student: Student360Record;
}

export function ParentPortalPanel({ student }: ParentPortalPanelProps) {
  const roots = findRootBottlenecks(student.skillMastery, student.grade);
  const dueCards = getDueFsrsCards(student.errorNotebook);
  const latest = student.monthlySnapshots[0];

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="tbs-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/15 px-3 py-1 text-xs font-bold text-violet-600 dark:text-violet-400">
              <HeartHandshake className="h-3.5 w-3.5" /> Cổng Phụ huynh (Chế độ Xem Minh bạch · Read-only)
            </div>
            <h2 className="mt-2 text-2xl font-extrabold">{student.fullName}</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Lớp {student.className} · Giáo viên phụ trách: {student.teacherName}
            </p>
          </div>

          <div className="flex gap-3 text-center text-xs">
            <div className="rounded-xl px-4 py-2.5" style={{ background: 'var(--bg-surface-2)' }}>
              <div className="flex items-center justify-center gap-1 text-amber-500 font-bold">
                <Sparkles className="h-3.5 w-3.5" /> {student.microWins}
              </div>
              <div style={{ color: 'var(--text-muted)' }}>Micro-Wins</div>
            </div>
            <div className="rounded-xl px-4 py-2.5" style={{ background: 'var(--bg-surface-2)' }}>
              <div className="flex items-center justify-center gap-1 text-orange-500 font-bold">
                <Flame className="h-3.5 w-3.5" /> {student.streakDays} ngày
              </div>
              <div style={{ color: 'var(--text-muted)' }}>Chuỗi học</div>
            </div>
            <div className="rounded-xl px-4 py-2.5" style={{ background: 'var(--bg-surface-2)' }}>
              <div className="font-bold" style={{ color: 'var(--accent-primary)' }}>
                {latest ? `${latest.avgScore}đ` : '—'}
              </div>
              <div style={{ color: 'var(--text-muted)' }}>TB gần nhất</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 text-xs">
        <div className="tbs-card space-y-2.5 p-5">
          <h3 className="flex items-center gap-1.5 text-sm font-bold">
            <Calendar className="h-4 w-4 text-sky-500" /> Việc con cần hoàn thành tuần này
          </h3>
          <p style={{ color: 'var(--text-secondary)' }}>
            Hiện có <strong>{dueCards.length} thẻ lỗi sai đến hạn ôn FSRS</strong> và{' '}
            <strong>{roots.length} kiến thức nền tảng</strong> đang được Thầy/Cô ưu tiên vá gốc:
          </p>
          <ul className="space-y-1.5">
            {roots.length === 0 ? (
              <li className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" /> Con đã vững nền tảng các kỹ năng cốt lõi!
              </li>
            ) : (
              roots.slice(0, 4).map((r) => (
                <li key={r.id} className="rounded-lg p-2" style={{ background: 'var(--bg-surface-2)' }}>
                  <strong>{r.id} ({r.gradeRange}):</strong> {r.name}
                </li>
              ))
            )}
          </ul>
        </div>

        <div className="tbs-card space-y-2.5 p-5">
          <h3 className="text-sm font-bold">Nhận xét &amp; Đồng hành từ Thầy/Cô</h3>
          <div className="rounded-xl p-3.5 leading-relaxed" style={{ background: 'var(--bg-surface-2)' }}>
            {latest?.teacherComment || 'Giáo viên sẽ cập nhật nhận xét định kỳ hằng tháng sau mỗi đợt kiểm tra.'}
          </div>
          {student.adminDirective && (
            <div className="rounded-xl p-3 text-[11px]" style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}>
              <strong>Định hướng chuyên môn:</strong> {student.adminDirective}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
