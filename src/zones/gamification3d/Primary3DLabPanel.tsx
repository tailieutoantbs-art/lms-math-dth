import { useEffect, useState } from 'react';
import { Box, CheckCircle2, Scale, Trophy, Volume2 } from 'lucide-react';
import { assetUrl } from '@core/assetUrl';
import { playGameSfx, speakVietnamese, type UnifiedRpgProfile } from '@core/game/rpgEngine';
import { PRIMARY_TROPHIES } from '@core/game/worldCatalog';
import type { UnifiedQuestion } from '@core/schemas';
import { recordQuotaEvent } from '@core/storage/quotaTelemetry';
import { MathText } from '@ui/MathText';
import { Embedded3DGameFrame } from './Embedded3DGameFrame';

interface Primary3DLabPanelProps {
  profile: UnifiedRpgProfile;
  onUpdateProfile: (next: UnifiedRpgProfile) => void;
}

const VOXEL_MISSIONS: Record<number, { prompt: string; targetBlocks: number }> = {
  1: { prompt: 'Đếm và đặt đúng 6 khối gỗ để xây cầu qua suối!', targetBlocks: 6 },
  2: { prompt: 'Xếp 2 hàng, mỗi hàng 4 khối (2 × 4 = 8 khối) lên đảo Voxel!', targetBlocks: 8 },
  3: { prompt: 'Tạo hình chữ nhật kích thước 3 × 4 (diện tích 12 ô vuông)!', targetBlocks: 12 },
  4: { prompt: 'Xếp hình vuông cạnh 4 (diện tích 16 ô vuông)!', targetBlocks: 16 },
  5: { prompt: 'Xây bệ kho báu gồm 10 khối lập phương (thể tích 10 dm³)!', targetBlocks: 10 },
};

export function Primary3DLabPanel({ profile, onUpdateProfile }: Primary3DLabPanelProps) {
  const [viewMode, setViewMode] = useState<'full-original' | 'quick-lab'>('full-original');
  const [grade, setGrade] = useState<number>(3);
  const [questions, setQuestions] = useState<UnifiedQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Interactive 6x6 Voxel Grid (K1-K5 Island Builder)
  const [voxelGrid, setVoxelGrid] = useState<boolean[]>(() => new Array<boolean>(36).fill(false));
  const [balanceLeft, setBalanceLeft] = useState(7);
  const [balanceAdd, setBalanceAdd] = useState(0);
  const balanceTarget = 12;

  useEffect(() => {
    fetch(assetUrl(`data/bankq-k${grade}.json`))
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { questions?: UnifiedQuestion[] } | null) => {
        if (d) recordQuotaEvent('staticCdnHits', 1);
        setQuestions((d?.questions ?? []).filter((q) => q.type === 'MC'));
        setQIdx(0);
        setFeedback(null);
      })
      .catch(() => setQuestions([]));
  }, [grade]);

  const activeQ = questions[qIdx] ?? null;
  const placedCount = voxelGrid.filter(Boolean).length;
  const mission = VOXEL_MISSIONS[grade] ?? VOXEL_MISSIONS[1]!;

  const handleToggleCell = (idx: number) => {
    setVoxelGrid((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const handleCheckVoxel = () => {
    if (placedCount === mission.targetBlocks) {
      playGameSfx('victory');
      speakVietnamese('Hoan hô! Con đã xây đúng số khối quy định!');
      onUpdateProfile({
        ...profile,
        xp: profile.xp + 30,
        stars: profile.stars + 1,
        shards: profile.shards + 1,
      });
      setFeedback(`🎉 Chính xác ${placedCount} khối! Con nhận +1 ★ và +1 Mảnh Cúp 3D!`);
    } else {
      playGameSfx('wrong');
      setFeedback(`Hiện có ${placedCount} khối — nhiệm vụ cần đúng ${mission.targetBlocks} khối nhé!`);
    }
  };

  const handlePickPrimaryMc = (optIdx: number) => {
    if (!activeQ) return;
    const letter = String.fromCharCode(65 + optIdx);
    if (letter === activeQ.answer.trim().toUpperCase()) {
      playGameSfx('hit');
      speakVietnamese('Giỏi lắm! Đáp án hoàn toàn chính xác.');
      onUpdateProfile({ ...profile, xp: profile.xp + 20, stars: profile.stars + 1 });
      setFeedback(`⭐ Chính xác! ${activeQ.explain}`);
      setTimeout(() => setQIdx((i) => (i + 1) % Math.max(1, questions.length)), 1200);
    } else {
      playGameSfx('wrong');
      setFeedback(`Chưa đúng rồi, con thử suy nghĩ lại nhé! (Đáp án chuẩn: ${activeQ.answer})`);
    }
  };

  return (
    <div className="space-y-4">
      {/* Mode Switcher: Full Original Primary 3D Suite (6 Modules + Game Show) vs Quick Offline Lab */}
      <div className="tbs-card flex flex-wrap items-center justify-between gap-2 p-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('full-original')}
            className={`tbs-pill-btn ${viewMode === 'full-original' ? 'is-active' : ''}`}
          >
            🚀 Bản Gốc Tiểu Học 3D Đầy Đủ (6 Phân khu 3D + Game Show)
          </button>
          <button
            type="button"
            onClick={() => setViewMode('quick-lab')}
            className={`tbs-pill-btn ${viewMode === 'quick-lab' ? 'is-active' : ''}`}
          >
            ⚡ Phòng Lab Nhanh (Offline K1–K5)
          </button>
        </div>
        <span className="font-bold text-amber-500">
          ⭐ {profile.stars} Sao · 💎 {profile.shards} Mảnh Cúp
        </span>
      </div>

      {viewMode === 'full-original' ? (
        <Embedded3DGameFrame
          enginePath="vui-hoc-toan/vui-hoc-toan-tbs-full/index.html"
          title="VUI HỌC TOÁN TBS — Tiểu Học 3D Đầy Đủ (Khối 1–5)"
          subtitle="Xây Đảo Khối 3D Voxel · Phi Thuyền Toán 3D · Mở Hộp 3D · Cân Thăng Bằng 3D · Vũ Trụ STEM 3D · Phòng Cúp 3D · Game Show 4 vòng"
          freeUnlockAll3D={profile.freeUnlockAll3D}
        />
      ) : (
      <>
      {/* Primary Grade Selector K1–K5 */}
      <div className="tbs-card flex flex-wrap items-center justify-between gap-2 p-4 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 font-bold">Nhánh Tiểu học 3D (Khối 1–5 · TTS Tiếng Việt):</span>
          {[1, 2, 3, 4, 5].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => {
                setGrade(g);
                setVoxelGrid(new Array<boolean>(36).fill(false));
              }}
              className="rounded-xl px-3 py-1.5 font-bold"
              style={{
                background: grade === g ? 'var(--accent-primary)' : 'var(--bg-surface-2)',
                color: grade === g ? '#fff' : 'var(--text-secondary)',
              }}
            >
              Lớp {g}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Interactive Voxel Island Builder (6x6) */}
        <div className="tbs-card space-y-3 p-5 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-bold">
              <Box className="h-4 w-4 text-emerald-500" /> Xây Đảo Khối Voxel (Lớp {grade})
            </h3>
            <button
              type="button"
              onClick={() => speakVietnamese(mission.prompt)}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
            >
              <Volume2 className="h-3.5 w-3.5" /> Đọc đề
            </button>
          </div>
          <p className="font-semibold" style={{ color: 'var(--text-secondary)' }}>{mission.prompt}</p>

          <div className="mx-auto grid max-w-xs grid-cols-6 gap-1.5 rounded-2xl p-3" style={{ background: 'var(--bg-surface-2)' }}>
            {voxelGrid.map((filled, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleToggleCell(idx)}
                className="aspect-square rounded-lg border transition hover:scale-105"
                style={{
                  background: filled ? 'linear-gradient(135deg, #10b981, #059669)' : 'var(--bg-surface)',
                  borderColor: filled ? '#047857' : 'var(--border-subtle)',
                  boxShadow: filled ? '0 3px 0 #065f46' : 'none',
                }}
                aria-label={`Ô khối ${idx + 1}`}
              />
            ))}
          </div>

          <div className="flex items-center justify-between">
            <span>Số khối đã đặt: <strong>{placedCount}</strong> / {mission.targetBlocks}</span>
            <div className="flex gap-2">
              <button type="button" onClick={() => setVoxelGrid(new Array<boolean>(36).fill(false))} className="rounded-lg px-3 py-1.5 font-semibold" style={{ background: 'var(--bg-surface-2)' }}>
                Xóa đảo
              </button>
              <button type="button" onClick={handleCheckVoxel} className="rounded-lg bg-emerald-600 px-3.5 py-1.5 font-bold text-white">
                Kiểm tra Đảo
              </button>
            </div>
          </div>
        </div>

        {/* Live BankQ Primary Quiz (Connected directly to BankQ K1–K5!) */}
        <div className="tbs-card space-y-3 p-5">
          <div className="flex items-center justify-between text-xs">
            <h3 className="text-sm font-bold">Phi Thuyền Toán Học — BankQ Lớp {grade} ({questions.length} câu)</h3>
            {activeQ && (
              <button
                type="button"
                onClick={() => speakVietnamese(activeQ.stem)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
              >
                <Volume2 className="h-3.5 w-3.5" /> Đọc to
              </button>
            )}
          </div>

          {activeQ ? (
            <>
              <div className="rounded-xl p-3.5 text-base font-medium" style={{ background: 'var(--bg-surface-2)' }}>
                <MathText text={activeQ.stem} />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {activeQ.options.slice(0, 4).map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handlePickPrimaryMc(idx)}
                    className="rounded-xl p-3 text-left text-sm font-semibold transition hover:-translate-y-0.5"
                    style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                  >
                    <strong className="mr-1.5" style={{ color: 'var(--accent-primary)' }}>{String.fromCharCode(65 + idx)}.</strong>
                    <MathText text={opt} />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="py-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              Đang tải câu hỏi BankQ Lớp {grade}...
            </div>
          )}

          {/* Mini Balance Scale + Trophy Room */}
          <div className="grid gap-3 pt-2 sm:grid-cols-2 text-xs" style={{ borderTop: '1px solid var(--border-subtle)' }}>
            <div className="rounded-xl p-3 space-y-1.5" style={{ background: 'var(--bg-surface-2)' }}>
              <div className="flex items-center gap-1.5 font-bold">
                <Scale className="h-3.5 w-3.5 text-sky-500" /> Cân Thăng Bằng: {balanceLeft} + ? = {balanceTarget}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={balanceAdd}
                  onChange={(e) => setBalanceAdd(Number(e.target.value) || 0)}
                  className="w-20 rounded-lg px-2 py-1 font-bold"
                  style={{ background: 'var(--bg-surface)' }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (balanceLeft + balanceAdd === balanceTarget) {
                      playGameSfx('victory');
                      setFeedback(`⚖️ Cân bằng hoàn hảo! ${balanceLeft} + ${balanceAdd} = ${balanceTarget}`);
                      setBalanceLeft(Math.floor(Math.random() * 8) + 2);
                      setBalanceAdd(0);
                    } else {
                      playGameSfx('wrong');
                      setFeedback(`Cân bị nghiêng (${balanceLeft + balanceAdd} ≠ ${balanceTarget})!`);
                    }
                  }}
                  className="rounded-lg px-2.5 py-1 font-bold text-white"
                  style={{ background: 'var(--accent-primary)' }}
                >
                  Đặt quả cân
                </button>
              </div>
            </div>

            <div className="rounded-xl p-3 space-y-1.5" style={{ background: 'var(--bg-surface-2)' }}>
              <div className="flex items-center gap-1.5 font-bold">
                <Trophy className="h-3.5 w-3.5 text-amber-500" /> Phòng Cúp 3D ({profile.shards} mảnh)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRIMARY_TROPHIES.map((tr) => {
                  const unlocked = profile.shards >= tr.requiredShards;
                  return (
                    <span
                      key={tr.id}
                      className="rounded-md px-2 py-0.5 text-[10px] font-bold"
                      style={{
                        background: unlocked ? `${tr.color}25` : 'var(--bg-surface)',
                        color: unlocked ? tr.color : 'var(--text-muted)',
                      }}
                    >
                      {unlocked ? '🏆' : '🔒'} {tr.name}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
      </>
      )}
    </div>
  );
}
