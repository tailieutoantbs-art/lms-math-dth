import { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, GitBranch, Sparkles } from 'lucide-react';
import {
  KNOWLEDGE_GRAPH,
  computeObstacleStage,
  findRootBottlenecks,
  generateWeeklyRoadmapFromBottlenecks,
  type WeeklyTaskItem,
} from '@core/lms/remedialGraph';
import type { Student360Record } from '@core/lms/student360Store';
import type { MasteryLevel } from '@core/schemas';

interface RemedialMapPanelProps {
  student: Student360Record;
  onUpdateStudent: (updated: Student360Record) => void;
}

const MASTERY_CYCLE: MasteryLevel[] = ['gap', 'shaky', 'solid', 'mastered'];
const MASTERY_META: Record<MasteryLevel, { label: string; bg: string; color: string }> = {
  gap: { label: 'Mất gốc', bg: 'rgba(239,68,68,0.16)', color: '#dc2626' },
  shaky: { label: 'Chập chờn', bg: 'rgba(245,158,11,0.16)', color: '#d97706' },
  solid: { label: 'Vững cơ bản', bg: 'rgba(14,165,233,0.16)', color: '#0284c7' },
  mastered: { label: 'Thành thạo', bg: 'rgba(16,185,129,0.16)', color: '#059669' },
};

const TIER_LABELS: Record<number, string> = {
  0: 'Tầng 0 · Nền tảng Tiểu học & Lớp 6–7 (P01, S01–S04)',
  1: 'Tầng 1 · Đại số cốt lõi THCS (S05–S08)',
  2: 'Tầng 2 · Phương trình, Hàm số & Hình học phẳng (S09–S13)',
  3: 'Tầng 3 · Cầu nối Chuyển cấp Lớp 9–10 (S14–S16)',
  4: 'Tầng 4 · Chuyên sâu THPT Lớp 11–12 (S17–S20)',
};

export function RemedialMapPanel({ student, onUpdateStudent }: RemedialMapPanelProps) {
  const bottlenecks = useMemo(
    () => findRootBottlenecks(student.skillMastery, student.grade),
    [student.skillMastery, student.grade]
  );

  const cycleSkillMastery = (skillId: string) => {
    const current = student.skillMastery[skillId] ?? 'solid';
    const nextIdx = (MASTERY_CYCLE.indexOf(current) + 1) % MASTERY_CYCLE.length;
    const nextMastery = { ...student.skillMastery, [skillId]: MASTERY_CYCLE[nextIdx]! };
    onUpdateStudent({
      ...student,
      skillMastery: nextMastery,
      obstacleStage: computeObstacleStage(nextMastery),
    });
  };

  const handleAutoRoadmap = () => {
    const nextRoadmap = generateWeeklyRoadmapFromBottlenecks(student.skillMastery, student.grade);
    onUpdateStudent({ ...student, weeklyRoadmap: nextRoadmap });
  };

  const updateTask = (taskId: string, patch: Partial<WeeklyTaskItem>) => {
    const nextTasks = student.weeklyRoadmap.map((t) => (t.id === taskId ? { ...t, ...patch } : t));
    onUpdateStudent({
      ...student,
      weeklyRoadmap: nextTasks,
      microWins: patch.step3MiniCheckScore !== undefined && patch.step3MiniCheckScore !== null && patch.step3MiniCheckScore >= 7
        ? student.microWins + 1
        : student.microWins,
    });
  };

  return (
    <div className="space-y-4">
      {/* Root Bottleneck Banner */}
      <div className="tbs-card flex flex-col gap-3 p-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold">
            <GitBranch className="h-4 w-4 text-emerald-500" />
            Bản đồ Kiến thức Tiên quyết K1–K12 ({student.fullName} — Khối {student.grade})
          </h2>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            Bấm vào từng ô kỹ năng để cập nhật mức độ làm chủ (Mất gốc → Chập chờn → Vững cơ bản → Thành thạo). Thuật toán tự động truy vết nút thắt sâu nhất!
          </p>
        </div>

        <button
          type="button"
          onClick={handleAutoRoadmap}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
          style={{ background: 'var(--accent-primary)' }}
        >
          <Sparkles className="h-4 w-4" /> Tự sinh Lộ trình 4 Tuần từ Nút thắt gốc
        </button>
      </div>

      {/* Root Bottleneck Alert Chips */}
      {bottlenecks.length > 0 && (
        <div className="tbs-card p-4 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-amber-600 dark:text-amber-400">
            <AlertTriangle className="h-4 w-4" />
            Phát hiện {bottlenecks.length} Nút thắt gốc ưu tiên xử lý trước:
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {bottlenecks.map((b) => (
              <span
                key={b.id}
                className="rounded-xl px-3 py-1.5 font-semibold"
                style={{ background: 'rgba(245,158,11,0.14)', border: '1px solid rgba(245,158,11,0.35)' }}
              >
                <strong>{b.id}</strong> ({b.gradeRange}): {b.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Tiered Skill Graph */}
      <div className="space-y-3">
        {[0, 1, 2, 3, 4].map((tier) => {
          const nodes = KNOWLEDGE_GRAPH.filter((n) => n.tier === tier);
          return (
            <div key={tier} className="tbs-card space-y-2.5 p-4">
              <div className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
                {TIER_LABELS[tier]}
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {nodes.map((node) => {
                  const lvl = student.skillMastery[node.id] ?? 'solid';
                  const meta = MASTERY_META[lvl];
                  const isRoot = bottlenecks.some((b) => b.id === node.id);
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => cycleSkillMastery(node.id)}
                      className="rounded-xl p-3 text-left transition hover:-translate-y-0.5"
                      style={{
                        background: 'var(--bg-surface-2)',
                        border: isRoot ? `2px solid ${meta.color}` : '1px solid var(--border-subtle)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-1.5 text-[11px]">
                        <span className="tbs-mono font-extrabold">{node.id}</span>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                          style={{ background: meta.bg, color: meta.color }}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <div className="mt-1 text-xs font-bold leading-snug">{node.name}</div>
                      <div className="mt-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {node.gradeRange}
                        {node.prerequisites.length > 0 ? ` · Tiên quyết: ${node.prerequisites.join(', ')}` : ''}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Weekly Roadmap & Mini-Check 10p */}
      <div className="tbs-card space-y-3 p-5">
        <h3 className="text-sm font-bold">Lộ trình Can thiệp theo Tuần &amp; Điểm Mini-Check 10 phút</h3>
        {student.weeklyRoadmap.length === 0 ? (
          <div className="py-4 text-xs" style={{ color: 'var(--text-muted)' }}>
            Chưa có lộ trình tuần — bấm <strong>Tự sinh Lộ trình 4 Tuần từ Nút thắt gốc</strong> ở trên.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {student.weeklyRoadmap.map((task) => (
              <div key={task.id} className="space-y-2 rounded-xl p-3.5 text-xs" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                <div className="flex items-center justify-between">
                  <span className="font-bold" style={{ color: 'var(--accent-primary)' }}>
                    {task.weekLabel} · {task.skillId}
                  </span>
                  {task.step3MiniCheckScore !== null && task.step3MiniCheckScore >= 7 && (
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-500">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Đạt ({task.step3MiniCheckScore}đ)
                    </span>
                  )}
                </div>
                <div className="font-semibold">{task.skillName}</div>
                <div className="flex flex-wrap gap-3 pt-1">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={task.step1CardDone}
                      onChange={(e) => updateTask(task.id, { step1CardDone: e.target.checked })}
                    />
                    <span>1. Thẻ vá gốc 5p</span>
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={task.step2DrillDone}
                      onChange={(e) => updateTask(task.id, { step2DrillDone: e.target.checked })}
                    />
                    <span>2. BT Bậc thang</span>
                  </label>
                  <label className="flex items-center gap-1.5">
                    <span>3. Mini-Check:</span>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      step={0.5}
                      value={task.step3MiniCheckScore ?? ''}
                      onChange={(e) =>
                        updateTask(task.id, {
                          step3MiniCheckScore: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      placeholder="0–10"
                      className="w-16 rounded-lg px-2 py-0.5 text-center font-bold"
                      style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
