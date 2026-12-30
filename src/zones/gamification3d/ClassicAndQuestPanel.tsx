import { useEffect, useState } from 'react';
import { CheckCircle2, Flame, Shield, Sparkles, Unlock, Zap } from 'lucide-react';
import { assetUrl } from '@core/assetUrl';
import { isShortAnswerMatch } from '@core/exam/scoringEngine';
import {
  loadSavedCampaigns,
  saveCampaignConfig,
  type CustomCampaignConfig,
} from '@core/game/arenaRealtimeService';
import { playGameSfx, type UnifiedRpgProfile } from '@core/game/rpgEngine';
import type { UnifiedQuestion } from '@core/schemas';
import { MathText } from '@ui/MathText';
import { Embedded3DGameFrame } from './Embedded3DGameFrame';

interface ClassicAndQuestPanelProps {
  mode: 'tower-flow' | 'quest-studio';
  profile: UnifiedRpgProfile;
  onUpdateProfile: (next: UnifiedRpgProfile) => void;
}

export function ClassicAndQuestPanel({ mode, profile, onUpdateProfile }: ClassicAndQuestPanelProps) {
  // Tower Defense 2D + Adaptive Flow state
  const [tdViewMode, setTdViewMode] = useState<'full-original' | 'quick-td'>('full-original');
  const [tdGrade, setTdGrade] = useState(10);
  const [questions, setQuestions] = useState<UnifiedQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [mana, setMana] = useState(120);
  const [towers, setTowers] = useState(2);
  const [baseHp, setBaseHp] = useState(100);
  const [wave, setWave] = useState(1);
  const [flowLevel, setFlowLevel] = useState<'NB' | 'TH' | 'VD' | 'VDC'>('NB');
  const [flowStreak, setFlowStreak] = useState(0);
  const [saInput, setSaInput] = useState('');
  const [tdMsg, setTdMsg] = useState('Trả lời đúng để kiếm Mana ⚡ xây Tháp Toán Học & kích hoạt SIÊU ĐẠO HÀM!');

  // Quest Studio state
  const [campaigns, setCampaigns] = useState<Record<string, CustomCampaignConfig>>({});
  const [campGrade, setCampGrade] = useState(10);
  const [campTitle, setCampTitle] = useState('Chiến dịch Ôn thi Giữa kỳ 1 — Toán 10');
  const [campMode, setCampMode] = useState<'merge' | 'override'>('merge');
  const [openAt, setOpenAt] = useState('2026-12-01');
  const [closeAt, setCloseAt] = useState('2026-12-31');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    fetch(assetUrl(`data/bankq-${mode === 'tower-flow' ? `k${tdGrade}` : `k${campGrade}`}.json`))
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { questions?: UnifiedQuestion[] } | null) => {
        const list = d?.questions ?? [];
        setQuestions(
          mode === 'quest-studio'
            ? list
            : list.filter((q) => q.type === 'MC' || q.type === 'SA')
        );
        setQIdx(0);
        setSaInput('');
      })
      .catch(() => setQuestions([]));
  }, [mode, tdGrade, campGrade]);

  useEffect(() => {
    if (mode === 'quest-studio') {
      void loadSavedCampaigns().then(setCampaigns);
    }
  }, [mode]);

  if (mode === 'quest-studio') {
    const handleSaveCampaign = async () => {
      const next = await saveCampaignConfig({
        grade: campGrade,
        title: campTitle.trim() || `Chiến dịch Khối ${campGrade}`,
        mode: campMode,
        openAt,
        closeAt,
        freeUnlockAll3D: profile.freeUnlockAll3D,
        questionIds: questions.slice(0, 12).map((q) => q.id),
        updatedAt: Date.now(),
      });
      setCampaigns(next);
      setSavedNotice(`Đã lưu chiến dịch 3D Khối ${campGrade} (${campMode.toUpperCase()}, gắn ${Math.min(12, questions.length)} câu BankQ)!`);
      setTimeout(() => setSavedNotice(null), 4000);
    };

    return (
      <div className="grid gap-4 lg:grid-cols-5 text-xs">
        <div className="tbs-card space-y-3.5 p-5 lg:col-span-3">
          <h3 className="text-base font-bold">Quest Studio — Biên soạn Chiến dịch 3D K5–K12</h3>
          <p style={{ color: 'var(--text-muted)' }}>
            Kết nối trực tiếp Ngân hàng BankQ Hợp nhất (xóa lỗi K5–K9 không nhận đề GV giao) và đấu nối thật quyền <strong>Mở khóa tự do toàn bộ ải 3D (`freeUnlockAll3D`)</strong>.
          </p>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">Khối lớp áp dụng</label>
              <select value={campGrade} onChange={(e) => setCampGrade(Number(e.target.value))} className="w-full rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                {[5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                  <option key={g} value={g}>Khối {g}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Chế độ trộn ải</label>
              <select value={campMode} onChange={(e) => setCampMode(e.target.value as 'merge' | 'override')} className="w-full rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                <option value="merge">Merge (Gộp thêm vào ải gốc)</option>
                <option value="override">Override (Thay thế ải gốc bằng đề GV)</option>
              </select>
            </div>
          </div>

          <input value={campTitle} onChange={(e) => setCampTitle(e.target.value)} placeholder="Tên chiến dịch 3D..." className="w-full rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block font-semibold">Mở ải từ ngày</label>
              <input type="date" value={openAt} onChange={(e) => setOpenAt(e.target.value)} className="w-full rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Đóng ải ngày</label>
              <input type="date" value={closeAt} onChange={(e) => setCloseAt(e.target.value)} className="w-full rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
            </div>
          </div>

          <label className="flex items-center gap-2 rounded-xl p-3" style={{ background: 'var(--bg-surface-2)' }}>
            <input
              type="checkbox"
              checked={profile.freeUnlockAll3D}
              onChange={(e) => onUpdateProfile({ ...profile, freeUnlockAll3D: e.target.checked })}
            />
            <Unlock className="h-4 w-4 text-amber-500" />
            <span>Bật quyền Quản trị `freeUnlockAll3D` (Mở tự do toàn bộ thế giới 3D để giảng dạy trên lớp)</span>
          </label>

          <button type="button" onClick={() => void handleSaveCampaign()} className="rounded-xl px-4 py-2.5 font-bold text-white" style={{ background: 'var(--accent-primary)' }}>
            Xuất bản Chiến dịch 3D (Gắn {Math.min(12, questions.length)} câu BankQ K{campGrade})
          </button>

          {savedNotice && (
            <div className="flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3.5 py-2 font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" /> {savedNotice}
            </div>
          )}
        </div>

        <div className="tbs-card space-y-2.5 p-5 lg:col-span-2">
          <h4 className="text-sm font-bold">Chiến dịch đã xuất bản ({Object.keys(campaigns).length})</h4>
          {Object.values(campaigns).length === 0 ? (
            <div className="py-6 text-center" style={{ color: 'var(--text-muted)' }}>Chưa có chiến dịch tùy biến nào.</div>
          ) : (
            Object.values(campaigns).map((c) => (
              <div key={`k${c.grade}`} className="rounded-xl p-3" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                <div className="font-bold">Khối {c.grade}: {c.title}</div>
                <div className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Chế độ: {c.mode} · {c.questionIds.length} câu · {c.openAt} → {c.closeAt}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // TOWER DEFENSE 2D + ADAPTIVE FLOW
  const activeQ = questions[qIdx % Math.max(1, questions.length)] ?? null;
  const levelsOrder: Array<'NB' | 'TH' | 'VD' | 'VDC'> = ['NB', 'TH', 'VD', 'VDC'];

  const applyTdOutcome = (ok: boolean, expected?: string) => {
    if (ok) {
      playGameSfx('hit');
      const nextStreak = flowStreak + 1;
      setMana((m) => m + 60);
      setFlowStreak(nextStreak);
      if (nextStreak >= 3) {
        const curIdx = levelsOrder.indexOf(flowLevel);
        if (curIdx < 3) setFlowLevel(levelsOrder[curIdx + 1]!);
        setFlowStreak(0);
      }
      setWave((w) => w + 1);
      onUpdateProfile({ ...profile, xp: profile.xp + 20 });
      setTdMsg(`⚡ +60 Mana! Đẩy lùi đợt quái lỗi sai #${wave} (+20 XP).`);
    } else {
      playGameSfx('wrong');
      setBaseHp((h) => Math.max(0, h - 15));
      setFlowStreak(0);
      setTdMsg(`❌ Quái lỗi sai tấn công thành! (Đáp án: ${expected ?? '?'}) · Còn ${Math.max(0, baseHp - 15)}% HP.`);
    }
    setSaInput('');
    setQIdx((i) => i + 1);
  };

  const handleAnswerTd = (optIdx: number) => {
    if (!activeQ) return;
    const expected = activeQ.answer.trim().toUpperCase();
    applyTdOutcome(String.fromCharCode(65 + optIdx) === expected, expected);
  };

  const handleAnswerTdSa = () => {
    if (!activeQ || !saInput.trim()) return;
    applyTdOutcome(isShortAnswerMatch(saInput, activeQ.answer), activeQ.answer);
  };

  if (tdViewMode === 'full-original') {
    return (
      <div className="space-y-3">
        <div className="tbs-card flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setTdViewMode('full-original')} className="tbs-pill-btn is-active">
              🚀 Bản Gốc Thủ Thành 2D &amp; Adaptive Flow (Canvas Đầy Đủ)
            </button>
            <button type="button" onClick={() => setTdViewMode('quick-td')} className="tbs-pill-btn">
              ⚡ Chế độ Nhanh (Offline)
            </button>
          </div>
          <span style={{ color: 'var(--text-muted)' }}>Game Show 3-in-1 · Thủ Thành 2D · Luyện Flow · Cổng .tbs.json</span>
        </div>
        <Embedded3DGameFrame
          enginePath="vui-hoc-toan/VUI_HOC_TOAN_TBS_GAMES/01_Dau_Truong_2D_Thu_Thanh_Flow.html"
          title="Đấu Trường 2D Thủ Thành & Adaptive Flow (Bản Gốc)"
          subtitle="Thủ Thành Canvas 2D · Luyện Flow thích ứng NB→VDC · Game Show 3-in-1 Broadcast"
          freeUnlockAll3D={profile.freeUnlockAll3D}
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="tbs-card flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setTdViewMode('full-original')} className="tbs-pill-btn">
            🚀 Bản Gốc Thủ Thành 2D &amp; Adaptive Flow (Canvas Đầy Đủ)
          </button>
          <button type="button" onClick={() => setTdViewMode('quick-td')} className="tbs-pill-btn is-active">
            ⚡ Chế độ Nhanh (Offline)
          </button>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
      <div className="tbs-card space-y-4 p-5 lg:col-span-2 text-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold">Thủ Thành 2D &amp; Luyện Flow Thích Ứng</h3>
          <select value={tdGrade} onChange={(e) => setTdGrade(Number(e.target.value))} className="rounded-lg px-2 py-1 font-bold" style={{ background: 'var(--bg-surface-2)' }}>
            {[6, 7, 8, 9, 10, 11, 12].map((g) => (
              <option key={g} value={g}>Khối {g}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl p-2.5" style={{ background: 'var(--bg-surface-2)' }}>
            <div className="text-amber-500 font-extrabold text-base">⚡ {mana}</div>
            <div style={{ color: 'var(--text-muted)' }}>Mana</div>
          </div>
          <div className="rounded-xl p-2.5" style={{ background: 'var(--bg-surface-2)' }}>
            <div className="text-sky-500 font-extrabold text-base">🗼 {towers}</div>
            <div style={{ color: 'var(--text-muted)' }}>Tháp Toán</div>
          </div>
          <div className="rounded-xl p-2.5" style={{ background: 'var(--bg-surface-2)' }}>
            <div className="text-emerald-500 font-extrabold text-base">{baseHp}%</div>
            <div style={{ color: 'var(--text-muted)' }}>Thành trì</div>
          </div>
        </div>

        <div className="rounded-xl p-3 space-y-2" style={{ background: 'var(--bg-surface-2)' }}>
          <div className="flex items-center justify-between font-bold">
            <span className="inline-flex items-center gap-1"><Flame className="h-3.5 w-3.5 text-orange-500" /> Nhịp Flow thích ứng</span>
            <span style={{ color: 'var(--accent-primary)' }}>Mức: {flowLevel} (Wave {wave})</span>
          </div>
          <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>{tdMsg}</div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={mana < 100}
            onClick={() => {
              setMana((m) => m - 100);
              setTowers((t) => t + 1);
              playGameSfx('hit');
              setTdMsg('🗼 Đã xây thêm 1 Tháp Pháo Lượng Giác (-100 Mana)!');
            }}
            className="inline-flex items-center justify-center gap-1 rounded-xl py-2 font-bold text-white disabled:opacity-40"
            style={{ background: 'var(--accent-primary)' }}
          >
            <Shield className="h-3.5 w-3.5" /> Xây Tháp (-100⚡)
          </button>
          <button
            type="button"
            disabled={mana < 150}
            onClick={() => {
              setMana((m) => m - 150);
              setBaseHp((h) => Math.min(100, h + 25));
              playGameSfx('ultimate');
              setTdMsg('⚡ SIÊU ĐẠO HÀM! Quét sạch bản đồ & hồi +25% HP thành trì!');
            }}
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-amber-500 py-2 font-bold text-slate-950 disabled:opacity-40"
          >
            <Zap className="h-3.5 w-3.5" /> Siêu Đạo Hàm (-150⚡)
          </button>
        </div>
      </div>

      <div className="tbs-card space-y-3 p-5 lg:col-span-3">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: 'var(--accent-primary)' }}>
            <Sparkles className="h-4 w-4" /> Câu hỏi Thủ Thành — BankQ Khối {tdGrade}
          </span>
          <span style={{ color: 'var(--text-muted)' }}>{activeQ?.id}</span>
        </div>

        {activeQ ? (
          <div key={activeQ.id} className="space-y-3">
            <div className="text-base leading-relaxed font-medium">
              <MathText text={activeQ.stem} />
            </div>
            {activeQ.type === 'MC' ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {activeQ.options.slice(0, 4).map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleAnswerTd(idx)}
                    className="rounded-xl p-3 text-left text-sm font-medium transition hover:-translate-y-0.5"
                    style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                  >
                    <strong className="mr-1.5" style={{ color: 'var(--accent-primary)' }}>{String.fromCharCode(65 + idx)}.</strong>
                    <MathText text={opt} />
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  value={saInput}
                  onChange={(e) => setSaInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAnswerTdSa()}
                  placeholder="Nhập đáp số chính xác để bắn pháo..."
                  className="tbs-mono flex-1 rounded-xl px-3.5 py-2.5 text-sm font-bold outline-none"
                  style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-strong)' }}
                />
                <button
                  type="button"
                  onClick={handleAnswerTdSa}
                  className="rounded-xl px-5 py-2.5 text-sm font-bold text-white"
                  style={{ background: 'var(--accent-primary)' }}
                >
                  Bắn pháo!
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="py-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>Đang tải câu hỏi...</div>
        )}
      </div>
    </div>
    </div>
  );
}
