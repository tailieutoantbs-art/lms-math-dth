import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Flame,
  Heart,
  Play,
  Shield,
  Snowflake,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { assetUrl } from '@core/assetUrl';
import { isShortAnswerMatch } from '@core/exam/scoringEngine';
import {
  DIFFICULTY_PRESETS,
  applyBattleReward,
  playGameSfx,
  type DifficultyMode,
  type UnifiedRpgProfile,
} from '@core/game/rpgEngine';
import { mountBattle3DStage, type Battle3DStageHandle } from '@core/game/threeStage';
import { BONUS_3D_ARENAS, MULTIVERSE_3D_WORLDS, type Bonus3DArenaSpec, type WorldThemeSpec } from '@core/game/worldCatalog';
import type { UnifiedQuestion } from '@core/schemas';
import { recordQuotaEvent } from '@core/storage/quotaTelemetry';
import { MathText } from '@ui/MathText';
import { Tilt3D } from '@ui/Tilt3D';
import { Embedded3DGameFrame } from './Embedded3DGameFrame';

interface Multiverse3DPanelProps {
  profile: UnifiedRpgProfile;
  onUpdateProfile: (next: UnifiedRpgProfile) => void;
}

export function Multiverse3DPanel({ profile, onUpdateProfile }: Multiverse3DPanelProps) {
  const [selectedWorldId, setSelectedWorldId] = useState<string>('k12-sovereign');
  const [launchedEngine, setLaunchedEngine] = useState<{ title: string; subtitle: string; path: string } | null>(null);
  const [difficulty, setDifficulty] = useState<DifficultyMode>('medium');
  const [playMode, setPlayMode] = useState<'solo' | 'raid4'>('solo');
  const [questions, setQuestions] = useState<UnifiedQuestion[]>([]);
  const [loadingQs, setLoadingQs] = useState(false);

  // Battle State
  const [inBattle, setInBattle] = useState(false);
  const [waveIdx, setWaveIdx] = useState(0);
  const [heroHp, setHeroHp] = useState(4);
  const [bossHp, setBossHp] = useState(6);
  const [bossMaxHp, setBossMaxHp] = useState(6);
  const [rage, setRage] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [shieldReady, setShieldReady] = useState(true);
  const [freezeLeft, setFreezeLeft] = useState(2);
  const [timeLeft, setTimeLeft] = useState(35);
  const [saInput, setSaInput] = useState('');
  const [raidTurn, setRaidTurn] = useState(0);
  const [battleLog, setBattleLog] = useState<string>('Sẵn sàng xuất kích!');
  const [victorySummary, setVictorySummary] = useState<{ won: boolean; xp: number; stars: number } | null>(null);

  const stageHostRef = useRef<HTMLDivElement | null>(null);
  const stageHandleRef = useRef<Battle3DStageHandle | null>(null);

  const world: WorldThemeSpec = useMemo(
    () => MULTIVERSE_3D_WORLDS.find((w) => w.id === selectedWorldId) ?? MULTIVERSE_3D_WORLDS[0]!,
    [selectedWorldId]
  );

  // Load real BankQ questions for selected grade (K5–K12)
  useEffect(() => {
    setLoadingQs(true);
    fetch(assetUrl(`data/bankq-k${world.grade}.json`))
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { questions?: UnifiedQuestion[] } | null) => {
        if (d) recordQuotaEvent('staticCdnHits', 1);
        setQuestions((d?.questions ?? []).filter((q) => q.type === 'MC' || q.type === 'SA'));
      })
      .catch(() => setQuestions([]))
      .finally(() => setLoadingQs(false));
  }, [world.grade]);

  // Mount & strictly DISPOSE Three.js WebGL 3D Stage whenever battle world changes
  useEffect(() => {
    if (!inBattle || !stageHostRef.current) return;
    const handle = mountBattle3DStage(stageHostRef.current, world, {
      heroGender: profile.heroGender,
      evolutionTier: profile.evolutionTier,
    });
    stageHandleRef.current = handle;
    return () => {
      handle.dispose();
      stageHandleRef.current = null;
    };
  }, [inBattle, world, profile.heroGender, profile.evolutionTier]);

  // Countdown timer per wave
  useEffect(() => {
    if (!inBattle || victorySummary) return;
    const iv = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleWrongAnswer('Hết thời gian! Boss phản công.');
          return DIFFICULTY_PRESETS[difficulty].timeSec;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inBattle, victorySummary, difficulty, waveIdx]);

  const activeQuestion = questions.length > 0 ? questions[waveIdx % questions.length] : null;

  const startBattle = () => {
    const preset = DIFFICULTY_PRESETS[difficulty];
    setInBattle(true);
    setVictorySummary(null);
    setWaveIdx(Math.floor(Math.random() * Math.max(1, questions.length)));
    setHeroHp(preset.heroHp);
    setBossHp(preset.waves);
    setBossMaxHp(preset.waves);
    setRage(0);
    setCombo(0);
    setMaxCombo(0);
    setShieldReady(true);
    setFreezeLeft(2);
    setTimeLeft(preset.timeSec);
    setSaInput('');
    setRaidTurn(0);
    setBattleLog(`Đối đầu ${world.bossName} (${world.mechanicLabel})!`);
  };

  const finishBattle = (won: boolean, finalMaxCombo: number) => {
    const preset = DIFFICULTY_PRESETS[difficulty];
    const xpGained = won ? Math.round(90 * preset.xpMultiplier + finalMaxCombo * 12) : 20;
    const starsEarned = won ? preset.starReward : 0;
    const nextProfile = applyBattleReward(profile, {
      worldId: world.id,
      xpGained,
      starsEarned,
      maxCombo: finalMaxCombo,
    });
    onUpdateProfile(nextProfile);
    setVictorySummary({ won, xp: xpGained, stars: starsEarned });
    playGameSfx(won ? 'victory' : 'wrong');
  };

  const handleCorrectAnswer = (useUltimate = false) => {
    const dmg = useUltimate ? 2 : 1;
    const nextCombo = combo + 1;
    const nextMaxCombo = Math.max(maxCombo, nextCombo);
    const nextBossHp = Math.max(0, bossHp - dmg);
    const nextRage = useUltimate ? 0 : Math.min(100, rage + 34);

    setCombo(nextCombo);
    setMaxCombo(nextMaxCombo);
    setBossHp(nextBossHp);
    setRage(nextRage);
    setSaInput('');
    setTimeLeft(DIFFICULTY_PRESETS[difficulty].timeSec);
    if (playMode === 'raid4') setRaidTurn((t) => (t + 1) % 4);

    stageHandleRef.current?.triggerHeroAttack(useUltimate);
    playGameSfx(useUltimate ? 'ultimate' : 'hit');
    if (nextBossHp <= bossMaxHp / 2) {
      stageHandleRef.current?.setBossEnraged(true);
    }

    if (nextBossHp <= 0) {
      setBattleLog(`🏆 Đánh bại ${world.bossName}!`);
      finishBattle(true, nextMaxCombo);
    } else {
      setBattleLog(
        useUltimate
          ? `⚡ TUYỆT KỸ ${world.ultimateName}! Gây ${dmg} sát thương chí mạng (Combo x${nextCombo})!`
          : `💥 Chuẩn xác! Gây sát thương lên ${world.bossName} (Combo x${nextCombo}).`
      );
      setWaveIdx((w) => w + 1);
    }
  };

  const handleWrongAnswer = (reason = 'Chưa chính xác!') => {
    stageHandleRef.current?.triggerBossHit();
    playGameSfx('wrong');
    setSaInput('');
    if (playMode === 'raid4') setRaidTurn((t) => (t + 1) % 4);

    if (shieldReady) {
      setShieldReady(false);
      setBattleLog(`🛡️ Khiên Thụ Động đã đỡ đòn phản công! Chuỗi Combo x${combo} được bảo toàn.`);
      setWaveIdx((w) => w + 1);
      setTimeLeft(DIFFICULTY_PRESETS[difficulty].timeSec);
      return;
    }

    const nextHp = Math.max(0, heroHp - 1);
    setHeroHp(nextHp);
    setCombo(0);
    setBattleLog(`❌ ${reason} Mất 1 HP (còn ${nextHp} HP).`);
    if (nextHp <= 0) {
      finishBattle(false, maxCombo);
    } else {
      setWaveIdx((w) => w + 1);
      setTimeLeft(DIFFICULTY_PRESETS[difficulty].timeSec);
    }
  };

  const handlePickMc = (optIdx: number) => {
    if (!activeQuestion) return;
    const letter = String.fromCharCode(65 + optIdx);
    const correct = activeQuestion.answer.trim().toUpperCase();
    if (letter === correct) handleCorrectAnswer(false);
    else handleWrongAnswer(`Đáp án đúng là ${correct}.`);
  };

  const handleSubmitSa = () => {
    if (!activeQuestion || !saInput.trim()) return;
    if (isShortAnswerMatch(saInput, activeQuestion.answer)) handleCorrectAnswer(false);
    else handleWrongAnswer(`Đáp án chuẩn là ${activeQuestion.answer}.`);
  };

  if (launchedEngine) {
    return (
      <Embedded3DGameFrame
        enginePath={launchedEngine.path}
        title={launchedEngine.title}
        subtitle={launchedEngine.subtitle}
        freeUnlockAll3D={profile.freeUnlockAll3D}
        onClose={() => setLaunchedEngine(null)}
        closeLabel="Quay lại 8 Vũ trụ 3D"
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* World Selector Strip (All 8 Multiverse 3D Worlds K5–K12) */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {MULTIVERSE_3D_WORLDS.map((w) => {
          const active = w.id === selectedWorldId;
          const stars = profile.completedWorldStages[w.id] ?? 0;
          return (
            <Tilt3D
              key={w.id}
              c1={w.accentCss}
              c2={w.accentCss}
              max={5}
              className="p-0"
              style={
                active
                  ? {
                      boxShadow: `0 0 0 2px ${w.accentCss}, 0 var(--depth) 0 -1px ${w.accentCss}`,
                    }
                  : undefined
              }
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedWorldId(w.id);
                  setInBattle(false);
                  setVictorySummary(null);
                }}
                className="block w-full p-3.5 pt-4 text-left"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="tbs-chip">
                    Khối {w.grade} · {w.genre}
                  </span>
                  <span className="font-bold text-amber-500">{'★'.repeat(stars)}{'☆'.repeat(3 - stars)}</span>
                </div>
                <div className="mt-2 text-sm font-extrabold leading-snug">{w.name}</div>
                <div className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {w.mechanicLabel}
                </div>
              </button>
            </Tilt3D>
          );
        })}
      </div>

      {/* Hero Forge / Briefing OR Live 3D Battle Arena */}
      {!inBattle ? (
        <div className="tbs-card grid gap-5 p-5 lg:grid-cols-5">
          <div className="space-y-3 lg:col-span-3">
            <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold" style={{ background: `${world.accentCss}22`, color: world.accentCss }}>
              <Sparkles className="h-3.5 w-3.5" /> {world.name} · Boss: {world.bossName}
            </div>
            <h2 className="text-xl font-extrabold">{world.mechanicLabel}</h2>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {world.mechanicDesc} · Nguồn đề trực tiếp: <strong>{questions.length} câu BankQ Khối {world.grade}</strong> (KaTeX sắc nét).
            </p>

            {/* Hero Gender & Evolution Preview */}
            <div className="grid gap-2.5 sm:grid-cols-2 text-xs">
              {(
                [
                  { gender: 'male', name: world.hero.maleName, title: world.hero.maleTitle },
                  { gender: 'female', name: world.hero.femaleName, title: world.hero.femaleTitle },
                ] as const
              ).map((h) => (
                <button
                  key={h.gender}
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, heroGender: h.gender, heroName: h.name })}
                  className="rounded-xl p-3 text-left"
                  style={{
                    background: profile.heroGender === h.gender ? 'var(--accent-soft)' : 'var(--bg-surface-2)',
                    border: profile.heroGender === h.gender ? '1.5px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="font-bold">{h.gender === 'male' ? '⚔️' : '✨'} {h.name}</div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{h.title}</div>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
              <span>Bậc tiến hóa: <strong>Bậc {profile.evolutionTier}/4</strong></span>
              <span>Thú cưng Bậc 4: <strong>{world.hero.petName}</strong></span>
              <span>Hạng Thợ săn: <strong className="text-amber-500">{profile.hunterRank}</strong></span>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl p-4 text-xs lg:col-span-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
            <div className="font-bold">Thiết lập Trận đấu 3D</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['easy', 'medium', 'hard'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  className="rounded-lg py-1.5 font-semibold"
                  style={{
                    background: difficulty === d ? 'var(--accent-primary)' : 'var(--bg-surface)',
                    color: difficulty === d ? '#fff' : 'var(--text-secondary)',
                  }}
                >
                  {d === 'easy' ? 'Dễ' : d === 'medium' ? 'Trung bình' : 'Khó'}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setPlayMode('solo')}
                className="rounded-lg py-1.5 font-semibold"
                style={{
                  background: playMode === 'solo' ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  color: playMode === 'solo' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                }}
              >
                Chơi Cá nhân (Solo)
              </button>
              <button
                type="button"
                onClick={() => setPlayMode('raid4')}
                className="rounded-lg py-1.5 font-semibold"
                style={{
                  background: playMode === 'raid4' ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  color: playMode === 'raid4' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                }}
              >
                Đột kích 4 Đội
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                setLaunchedEngine({
                  title: `Khối ${world.grade} · ${world.name}`,
                  subtitle: `${world.genre} · ${world.mechanicLabel}`,
                  path: world.engineHtmlPath,
                })
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-extrabold text-white shadow-md transition hover:opacity-95"
              style={{ background: world.accentCss }}
            >
              <Play className="h-4 w-4" />
              Vào {world.name} (Bản 3D Đầy Đủ)
            </button>

            <button
              type="button"
              disabled={loadingQs || questions.length === 0}
              onClick={startBattle}
              className="flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold transition hover:opacity-90 disabled:opacity-40"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              {loadingQs ? 'Đang nạp đề BankQ...' : `Chơi Nhanh (Chế độ Offline nhẹ · ${questions.length} câu)`}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* HUD Bar */}
          <div className="tbs-card flex flex-wrap items-center justify-between gap-3 p-3.5 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1 font-bold text-rose-500">
                <Heart className="h-4 w-4 fill-rose-500" /> HP: {heroHp}
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-amber-500">
                <Flame className="h-4 w-4" /> Combo x{combo}
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-sky-500">
                <Zap className="h-4 w-4" /> Nộ: {rage}%
              </span>
              {shieldReady && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-500">
                  <Shield className="h-3 w-3" /> Khiên sẵn sàng
                </span>
              )}
              {playMode === 'raid4' && (
                <span className="rounded-full bg-violet-500/15 px-2.5 py-0.5 font-bold text-violet-500">
                  Lượt Đội {raidTurn + 1}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="font-bold">
                {world.bossName}: <span className="text-rose-500">{bossHp}/{bossMaxHp} HP</span>
              </span>
              <span className="tbs-mono rounded-lg px-2 py-1 font-bold" style={{ background: 'var(--bg-surface-2)' }}>
                ⏱ {timeLeft}s
              </span>
              <button
                type="button"
                disabled={freezeLeft <= 0}
                onClick={() => {
                  setFreezeLeft((f) => f - 1);
                  setTimeLeft((t) => t + 20);
                  setBattleLog('❄️ Đóng băng thời gian (+20 giây suy nghĩ)!');
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold disabled:opacity-40"
                style={{ background: 'rgba(14,165,233,0.16)', color: '#0284c7' }}
              >
                <Snowflake className="h-3.5 w-3.5" /> Đóng băng ({freezeLeft})
              </button>
              <button
                type="button"
                onClick={() => setInBattle(false)}
                className="rounded-lg px-2.5 py-1 font-semibold"
                style={{ background: 'var(--bg-surface-2)' }}
              >
                Rời trận
              </button>
            </div>
          </div>

          {/* Real Three.js WebGL 3D Stage */}
          <div className="tbs-card overflow-hidden p-2">
            <div ref={stageHostRef} className="h-[280px] w-full overflow-hidden rounded-xl" />
            <div className="mt-2 flex items-center justify-between px-2 text-xs">
              <span className="font-semibold" style={{ color: 'var(--accent-primary)' }}>{battleLog}</span>
              {rage >= 100 && !victorySummary && (
                <button
                  type="button"
                  onClick={() => handleCorrectAnswer(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-1.5 font-extrabold text-slate-950 animate-pulse"
                >
                  <Swords className="h-4 w-4" /> KÍCH HOẠT {world.ultimateName}!
                </button>
              )}
            </div>
          </div>

          {/* Victory / Defeat OR Active BankQ Question */}
          {victorySummary ? (
            <div className="tbs-card mx-auto max-w-lg space-y-3 p-6 text-center">
              <Trophy className={`mx-auto h-12 w-12 ${victorySummary.won ? 'text-amber-500' : 'text-slate-400'}`} />
              <h3 className="text-xl font-extrabold">
                {victorySummary.won ? `CHIẾN THẮNG ${world.name.toUpperCase()}!` : 'HẾT HP — HÃY THỬ LẠI NHÉ!'}
              </h3>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Nhận <strong>+{victorySummary.xp} XP</strong> · <strong>+{victorySummary.stars} ★</strong> · Đã lưu Cloud/IDB RPG Profile (Cấp {profile.level} · {profile.hunterRank})!
              </p>
              <div className="flex justify-center gap-2">
                <button type="button" onClick={startBattle} className="rounded-xl px-4 py-2 text-xs font-bold text-white" style={{ background: 'var(--accent-primary)' }}>
                  Đánh lại
                </button>
                <button type="button" onClick={() => setInBattle(false)} className="rounded-xl px-4 py-2 text-xs font-semibold" style={{ background: 'var(--bg-surface-2)' }}>
                  Chọn Thế giới khác
                </button>
              </div>
            </div>
          ) : activeQuestion ? (
            <div key={activeQuestion.id} className="tbs-card space-y-3 p-5">
              <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
                <span className="tbs-mono font-bold">{activeQuestion.id}</span>
                <span>{activeQuestion.chapter} · {activeQuestion.level}</span>
              </div>
              <div className="text-base leading-relaxed font-medium">
                <MathText text={activeQuestion.stem} />
              </div>

              {activeQuestion.type === 'MC' ? (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {activeQuestion.options.slice(0, 4).map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handlePickMc(idx)}
                      className="rounded-xl p-3 text-left text-sm transition hover:-translate-y-0.5"
                      style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                    >
                      <strong className="mr-2" style={{ color: 'var(--accent-primary)' }}>
                        {String.fromCharCode(65 + idx)}.
                      </strong>
                      <MathText text={opt} />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    value={saInput}
                    onChange={(e) => setSaInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSubmitSa()}
                    placeholder="Nhập đáp số chính xác để tấn công Boss..."
                    className="tbs-mono flex-1 rounded-xl px-3.5 py-2.5 text-sm outline-none"
                    style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-strong)' }}
                  />
                  <button
                    type="button"
                    onClick={handleSubmitSa}
                    className="rounded-xl px-5 py-2.5 text-sm font-bold text-white"
                    style={{ background: world.accentCss }}
                  >
                    Tấn công!
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
      {/* 2 Siêu phẩm 3D Bổ sung từ bản gốc VUI_HOC_TOAN_TBS (Odyssey 3D & Đường Đua Cyber 3D) */}
      {!inBattle && (
        <div className="grid gap-3 md:grid-cols-2">
          {BONUS_3D_ARENAS.map((arena: Bonus3DArenaSpec) => (
            <Tilt3D key={arena.id} c1={arena.accentCss} c2={arena.accentCss} max={4} className="p-0">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0 flex-1 space-y-1">
                  <span className="tbs-chip">{arena.badge}</span>
                  <div className="text-sm font-extrabold">{arena.name}</div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {arena.subtitle}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setLaunchedEngine({
                      title: arena.name,
                      subtitle: arena.subtitle,
                      path: arena.engineHtmlPath,
                    })
                  }
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold text-white shadow transition hover:opacity-95"
                  style={{ background: arena.accentCss }}
                >
                  <Play className="h-3.5 w-3.5" /> Mở Game 3D
                </button>
              </div>
            </Tilt3D>
          ))}
        </div>
      )}
    </div>
  );
}
