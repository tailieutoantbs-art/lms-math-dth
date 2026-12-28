import { Award, Clock, Play, Trophy, Users } from 'lucide-react';
import { SEASON_LEADERBOARD, SEASONAL_MOCK_EXAMS } from '@core/community/communityStore';

interface SeasonalExamPanelProps {
  onLaunchMockExam: (title: string, tex: string) => void;
}

export function SeasonalExamPanel({ onLaunchMockExam }: SeasonalExamPanelProps) {
  return (
    <div className="grid gap-4 lg:grid-cols-12 text-xs">
      {/* Seasonal Mock Exams */}
      <div className="space-y-3 lg:col-span-7">
        <h3 className="text-sm font-bold">Kỳ thi Thử Cộng đồng Theo Mùa giải 2026</h3>
        {SEASONAL_MOCK_EXAMS.map((exam) => (
          <div key={exam.id} className="tbs-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                  style={{
                    background: exam.status === 'live' ? 'rgba(16,185,129,0.16)' : 'rgba(245,158,11,0.16)',
                    color: exam.status === 'live' ? '#10b981' : '#d97706',
                  }}
                >
                  {exam.status === 'live' ? '● Đang mở thi' : 'Sắp mở cổng'}
                </span>
                <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
                  {exam.seasonTitle} · Khối {exam.grade}
                </span>
              </div>
              <div className="text-sm font-extrabold">{exam.title}</div>
              <div className="flex items-center gap-3 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {exam.durationMin} phút</span>
                <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {exam.participants} thí sinh đã tham gia</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onLaunchMockExam(exam.title, exam.texPayload)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 font-bold text-white"
              style={{ background: 'var(--accent-primary)' }}
            >
              <Play className="h-3.5 w-3.5" /> Vào Phòng thi Thử ngay
            </button>
          </div>
        ))}
      </div>

      {/* Season Leaderboard */}
      <div className="tbs-card space-y-3 p-5 lg:col-span-5">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-sm font-bold">
            <Trophy className="h-4 w-4 text-amber-500" /> Bảng Xếp hạng Mùa Xuân 2026
          </h3>
          <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
            Liên trường TBS
          </span>
        </div>

        <div className="space-y-2">
          {SEASON_LEADERBOARD.map((row) => (
            <div
              key={row.rank}
              className="flex items-center justify-between rounded-xl px-3 py-2.5"
              style={{
                background: row.rank <= 3 ? 'var(--accent-soft)' : 'var(--bg-surface-2)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-full font-extrabold"
                  style={{
                    background:
                      row.medal === 'gold'
                        ? '#f59e0b'
                        : row.medal === 'silver'
                          ? '#94a3b8'
                          : row.medal === 'bronze'
                            ? '#c2410c'
                            : 'var(--bg-surface)',
                    color: row.medal === 'none' ? 'var(--text-primary)' : '#fff',
                  }}
                >
                  {row.rank}
                </span>
                <div>
                  <div className="font-bold">{row.studentName}</div>
                  <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    Khối {row.grade} · {row.school}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="tbs-mono text-sm font-extrabold" style={{ color: 'var(--accent-primary)' }}>
                  {row.score.toFixed(1)} đ
                </div>
                <div className="inline-flex items-center gap-0.5 text-[10px] text-amber-500 font-bold">
                  <Award className="h-3 w-3" /> {row.xp} XP
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
