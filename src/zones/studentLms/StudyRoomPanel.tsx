import { useMemo, useState } from 'react';
import {
  Brain,
  CheckCircle2,
  Flame,
  HelpCircle,
  Lock,
  Sparkles,
  Unlock,
} from 'lucide-react';
import { isShortAnswerMatch } from '@core/exam/scoringEngine';
import {
  getDueFsrsCards,
  getFsrsRetention,
  reviewFsrsCard,
  type FsrsRating,
} from '@core/lms/fsrsEngine';
import {
  KNOWLEDGE_GRAPH,
  SKILL_MAP,
  findRootBottlenecks,
} from '@core/lms/remedialGraph';
import { generateSocraticHints } from '@core/lms/socraticTutor';
import type { Student360Record } from '@core/lms/student360Store';
import { MathText } from '@ui/MathText';

interface StudyRoomPanelProps {
  student: Student360Record;
  onUpdateStudent: (updated: Student360Record) => void;
}

export function StudyRoomPanel({ student, onUpdateStudent }: StudyRoomPanelProps) {
  const roots = useMemo(
    () => findRootBottlenecks(student.skillMastery, student.grade),
    [student.skillMastery, student.grade]
  );

  const [selectedSkillId, setSelectedSkillId] = useState<string>(roots[0]?.id ?? 'S02');
  const activeSkill = SKILL_MAP[selectedSkillId] ?? KNOWLEDGE_GRAPH[0]!;

  // Stage 1 QuickCheck gate
  const [quickInput, setQuickInput] = useState('');
  const [stage1Passed, setStage1Passed] = useState(false);
  const [stage1Msg, setStage1Msg] = useState<string | null>(null);

  // Stage 2 3-Tier Scaffolded Drill + Socratic 3-tier hints
  const [tierAAnswer, setTierAAnswer] = useState<string | null>(null);
  const [tierBBlank, setTierBBlank] = useState('');
  const [socraticStep, setSocraticStep] = useState<0 | 1 | 2 | 3>(0);
  const [stage2Msg, setStage2Msg] = useState<string | null>(null);

  // Stage 3 FSRS Error Notebook review
  const dueCards = useMemo(() => getDueFsrsCards(student.errorNotebook), [student.errorNotebook]);
  const [fsrsFeedback, setFsrsFeedback] = useState<string | null>(null);

  const socraticHints = useMemo(
    () => generateSocraticHints(activeSkill.quickCheckQuestion, activeSkill.id, activeSkill.quickLessonSummary),
    [activeSkill]
  );

  const handleCheckStage1 = () => {
    if (isShortAnswerMatch(quickInput, activeSkill.quickCheckAnswer)) {
      setStage1Passed(true);
      setStage1Msg('Chính xác! Đã mở khóa Chặng 2 (Bài tập Bậc thang 3 tầng) +15 XP.');
      onUpdateStudent({
        ...student,
        xp: student.xp + 15,
        microWins: student.microWins + 1,
        lastActiveAt: Date.now(),
      });
    } else {
      setStage1Msg('Chưa khớp đáp số! Hãy đọc lại khung kiến thức 5 phút hoặc bấm Gia sư Socratic bên dưới.');
    }
  };

  const handleCompleteStage2 = () => {
    const okA = tierAAnswer === 'err2';
    const okB = isShortAnswerMatch(tierBBlank, activeSkill.quickCheckAnswer);
    if (okA && okB) {
      setStage2Msg('Xuất sắc! Hoàn thành bài tập bậc thang (+35 XP · +1 Micro-Win).');
      onUpdateStudent({
        ...student,
        xp: student.xp + 35,
        microWins: student.microWins + 1,
        skillMastery: { ...student.skillMastery, [activeSkill.id]: 'solid' },
        lastActiveAt: Date.now(),
      });
    } else {
      setStage2Msg(
        !okA
          ? 'Gợi ý Tầng A: Kiểm tra lỗi sai dấu / thiếu hạng tử ở Bước 2!'
          : 'Gợi ý Tầng B: Thử bấm Gia sư Socratic để kiểm tra lại phép tính ở ô điền khuyết!'
      );
    }
  };

  const handleRateFsrs = (questionId: string, rating: FsrsRating) => {
    const nextCards = student.errorNotebook.map((c) =>
      c.questionId === questionId ? reviewFsrsCard(c, rating) : c
    );
    const updatedCard = nextCards.find((c) => c.questionId === questionId);
    const xpGain = rating === 'again' ? 5 : rating === 'hard' ? 15 : 25;
    onUpdateStudent({
      ...student,
      errorNotebook: nextCards,
      xp: student.xp + xpGain,
      microWins: rating !== 'again' ? student.microWins + 1 : student.microWins,
      lastActiveAt: Date.now(),
    });
    if (updatedCard) {
      setFsrsFeedback(
        updatedCard.mastered
          ? `🎉 Đã PHỤC THÙ THÀNH CÔNG câu ${questionId}! (+${xpGain} XP)`
          : `Đã cập nhật lịch FSRS câu ${questionId}: ôn lại sau ${updatedCard.stabilityDays} ngày (Độ bền trí nhớ tăng lên ${updatedCard.stabilityDays}d · +${xpGain} XP).`
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* Skill Selector Strip */}
      <div className="tbs-card flex flex-wrap items-center justify-between gap-2 p-4 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold">Chọn kỹ năng luyện tập:</span>
          <select
            value={activeSkill.id}
            onChange={(e) => {
              setSelectedSkillId(e.target.value);
              setStage1Passed(false);
              setStage1Msg(null);
              setQuickInput('');
              setSocraticStep(0);
              setStage2Msg(null);
            }}
            className="rounded-xl px-3 py-1.5 font-semibold"
            style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
          >
            {KNOWLEDGE_GRAPH.map((sk) => (
              <option key={sk.id} value={sk.id}>
                {sk.id} ({sk.gradeRange}) — {sk.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3 font-semibold">
          <span className="inline-flex items-center gap-1 text-amber-500">
            <Sparkles className="h-4 w-4" /> {student.microWins} Micro-Wins
          </span>
          <span className="inline-flex items-center gap-1 text-orange-500">
            <Flame className="h-4 w-4" /> Chuỗi {student.streakDays} ngày
          </span>
        </div>
      </div>

      {/* 3-Stage Flow Grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* STAGE 1: 5-Minute Root-Patch Card + QuickCheck */}
        <div className="tbs-card space-y-3 p-5">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 text-xs font-bold text-sky-600 dark:text-sky-400">
              Chặng 1 · Thẻ Vá gốc 5 phút
            </span>
            {stage1Passed && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500">
                <Unlock className="h-3.5 w-3.5" /> Đã mở Chặng 2
              </span>
            )}
          </div>
          <h3 className="text-base font-bold">
            {activeSkill.id}: {activeSkill.name}
          </h3>
          <div
            className="rounded-xl p-3.5 text-sm leading-relaxed"
            style={{ background: 'var(--bg-surface-2)', borderLeft: '3px solid var(--accent-primary)' }}
          >
            <MathText text={activeSkill.quickLessonSummary} />
          </div>

          <div className="space-y-2 rounded-xl p-3.5 text-xs" style={{ background: 'var(--bg-surface-2)' }}>
            <div className="font-bold">Kiểm tra nhanh mở khóa (QuickCheck):</div>
            <div className="text-sm">
              <MathText text={activeSkill.quickCheckQuestion} />
            </div>
            <div className="flex gap-2 pt-1">
              <input
                value={quickInput}
                onChange={(e) => setQuickInput(e.target.value)}
                placeholder="Nhập đáp số..."
                className="tbs-mono flex-1 rounded-xl px-3 py-2 text-sm outline-none"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-strong)' }}
              />
              <button
                type="button"
                onClick={handleCheckStage1}
                className="rounded-xl px-4 py-2 font-bold text-white"
                style={{ background: 'var(--accent-primary)' }}
              >
                Kiểm tra
              </button>
            </div>
            {stage1Msg && (
              <div className={`font-semibold ${stage1Passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                {stage1Msg}
              </div>
            )}
          </div>
        </div>

        {/* STAGE 2: 3-Tier Scaffolded Drill + 3-Tier Socratic AI Tutor */}
        <div className="tbs-card space-y-3 p-5">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-violet-500/15 px-2.5 py-0.5 text-xs font-bold text-violet-600 dark:text-violet-400">
              Chặng 2 · Bài tập Bậc thang &amp; Gia sư Socratic
            </span>
            {!stage1Passed && (
              <span className="inline-flex items-center gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                <Lock className="h-3.5 w-3.5" /> Hoàn thành QuickCheck để mở
              </span>
            )}
          </div>

          <div className={`space-y-3 text-xs ${!stage1Passed ? 'opacity-60' : ''}`}>
            <div className="rounded-xl p-3" style={{ background: 'var(--bg-surface-2)' }}>
              <div className="font-bold">Tầng A (Bắt lỗi sai): Đâu là lỗi sai hay gặp nhất ở dạng {activeSkill.id}?</div>
              <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setTierAAnswer('err1')}
                  className="rounded-lg p-2 text-left"
                  style={{
                    background: tierAAnswer === 'err1' ? 'var(--accent-soft)' : 'var(--bg-surface)',
                    border: tierAAnswer === 'err1' ? '1px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
                  }}
                >
                  A. Viết đúng điều kiện xác định trước khi giải
                </button>
                <button
                  type="button"
                  onClick={() => setTierAAnswer('err2')}
                  className="rounded-lg p-2 text-left"
                  style={{
                    background: tierAAnswer === 'err2' ? 'var(--accent-soft)' : 'var(--bg-surface)',
                    border: tierAAnswer === 'err2' ? '1px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
                  }}
                >
                  B. Nhầm dấu / thiếu hạng tử khi biến đổi nhanh
                </button>
              </div>
            </div>

            <div className="rounded-xl p-3 space-y-2" style={{ background: 'var(--bg-surface-2)' }}>
              <div className="font-bold">Tầng B &amp; C (Điền khuyết chuẩn hóa): Nhập lại kết quả xác nhận</div>
              <input
                value={tierBBlank}
                onChange={(e) => setTierBBlank(e.target.value)}
                placeholder="Điền đáp số chính xác..."
                className="tbs-mono w-full rounded-xl px-3 py-2 outline-none"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
              />
              <button
                type="button"
                disabled={!stage1Passed}
                onClick={handleCompleteStage2}
                className="rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white disabled:opacity-40"
              >
                Nộp Chặng 2 (+35 XP)
              </button>
              {stage2Msg && <div className="font-semibold text-emerald-600 dark:text-emerald-400">{stage2Msg}</div>}
            </div>

            {/* 3-Tier Socratic Tutor */}
            <div className="rounded-xl p-3 space-y-2" style={{ background: 'var(--accent-soft)', border: '1px solid var(--accent-ring)' }}>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: 'var(--accent-primary)' }}>
                  <HelpCircle className="h-4 w-4" /> Gia sư AI Socratic (Gợi mở từng bước — không đưa đáp án ngay)
                </span>
                <button
                  type="button"
                  onClick={() => setSocraticStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : 3))}
                  className="rounded-lg px-2.5 py-1 font-bold text-white"
                  style={{ background: 'var(--accent-primary)' }}
                >
                  {socraticStep === 0 ? 'Xin gợi ý Bước 1' : socraticStep < 3 ? `Mở Bước ${socraticStep + 1}` : 'Đã mở 3 tầng'}
                </button>
              </div>
              {socraticStep >= 1 && (
                <div className="rounded-lg p-2" style={{ background: 'var(--bg-surface)' }}>
                  <MathText text={socraticHints.tier1Identify} />
                </div>
              )}
              {socraticStep >= 2 && (
                <div className="rounded-lg p-2" style={{ background: 'var(--bg-surface)' }}>
                  <MathText text={socraticHints.tier2Transform} />
                </div>
              )}
              {socraticStep >= 3 && (
                <div className="rounded-lg p-2" style={{ background: 'var(--bg-surface)' }}>
                  <MathText text={socraticHints.tier3Verify} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* STAGE 3: FSRS ERROR NOTEBOOK (SỔ TAY PHỤC THÙ LỖI SAI) */}
      <div className="tbs-card space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold">
              <Brain className="h-4 w-4 text-rose-500" />
              Chặng 3 · Sổ tay Phục thù Lỗi sai (Thuật toán Lặp lại Ngắt quãng FSRS)
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Tự động gom câu sai từ Thi Online, Quét OMR và Game 3D — tính xác suất ghi nhớ R(t) và lên lịch ôn 1 → 3 → 7 → 21 ngày.
            </p>
          </div>
          <span className="rounded-full bg-rose-500/15 px-3 py-1 text-xs font-bold text-rose-600 dark:text-rose-400">
            {dueCards.length} thẻ cần ôn ngay / {student.errorNotebook.length} tổng thẻ
          </span>
        </div>

        {fsrsFeedback && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{fsrsFeedback}</span>
          </div>
        )}

        {student.errorNotebook.length === 0 ? (
          <div className="rounded-xl p-6 text-center text-xs" style={{ background: 'var(--bg-surface-2)', color: 'var(--text-muted)' }}>
            🎉 Tuyệt vời! Sổ tay Phục thù hiện không còn lỗi sai tồn đọng.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {student.errorNotebook.map((card) => {
              const retentionPct = Math.round(getFsrsRetention(card) * 100);
              const isDue = !card.mastered && card.nextReviewAt <= Date.now();
              return (
                <div
                  key={card.questionId}
                  className="space-y-2.5 rounded-xl p-3.5 text-xs"
                  style={{
                    background: 'var(--bg-surface-2)',
                    border: card.mastered
                      ? '1px solid #10b981'
                      : isDue
                        ? '1.5px solid #ef4444'
                        : '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="tbs-mono font-bold">{card.questionId}</span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{
                        background: card.mastered ? 'rgba(16,185,129,0.16)' : isDue ? 'rgba(239,68,68,0.16)' : 'var(--bg-surface)',
                        color: card.mastered ? '#059669' : isDue ? '#dc2626' : 'var(--text-muted)',
                      }}
                    >
                      {card.mastered ? 'Đã phục thù ✓' : isDue ? 'Đến hạn ôn ngay!' : `Ôn sau ${card.stabilityDays}d`}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-3 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    <span>Nguồn: <strong>{card.source}</strong></span>
                    {card.skillId && <span>Kỹ năng: <strong>{card.skillId}</strong></span>}
                    <span>Trí nhớ R(t): <strong>{retentionPct}%</strong></span>
                    <span>Chuỗi đúng: <strong>{card.streak}/{card.targetStreak}</strong></span>
                  </div>

                  {!card.mastered && (
                    <div className="grid grid-cols-4 gap-1.5 pt-1">
                      {(
                        [
                          { id: 'again', label: 'Quên (0.5d)', color: '#ef4444' },
                          { id: 'hard', label: 'Khó', color: '#f59e0b' },
                          { id: 'good', label: 'Tốt', color: '#0ea5e9' },
                          { id: 'easy', label: 'Dễ (Nhớ sâu)', color: '#10b981' },
                        ] as const
                      ).map((btn) => (
                        <button
                          key={btn.id}
                          type="button"
                          onClick={() => handleRateFsrs(card.questionId, btn.id)}
                          className="rounded-lg py-1.5 text-[11px] font-bold text-white transition hover:opacity-90"
                          style={{ background: btn.color }}
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
