import { useEffect, useState } from 'react';
import { Flag, Play, RotateCcw, Sparkles, Trophy, Users } from 'lucide-react';
import { assetUrl } from '@core/assetUrl';
import { isShortAnswerMatch } from '@core/exam/scoringEngine';
import { playGameSfx, type UnifiedRpgProfile } from '@core/game/rpgEngine';
import type { UnifiedQuestion } from '@core/schemas';
import { MathText } from '@ui/MathText';
import { Tilt3D } from '@ui/Tilt3D';

/**
 * TBS Math Universe — 14 Classroom Games Arcade & Duck Race Name Picker
 * Integrated cleanly from EDUMATH v4-unified (ZERO duplication with 8 Multiverse 3D worlds!).
 */

export interface ClassroomGameSpec {
  id: string;
  name: string;
  icon: string;
  subtitle: string;
  archetype: 'race' | 'tug' | 'quiz' | 'wheel' | 'millionaire' | 'shooter';
  sprite: string;
  accent: string;
}

export const CLASSROOM_14_GAMES: ClassroomGameSpec[] = [
  { id: 'olympia', name: 'Đường Lên Đỉnh Olympia', icon: '🏔️', subtitle: '4 vòng huyền thoại + Ngôi sao hy vọng x2', archetype: 'quiz', sprite: '/sprites/trophy.png', accent: '#1e3a8a' },
  { id: 'dau-truong', name: 'Đấu Trường Trực Tuyến', icon: '⚡', subtitle: 'Tốc độ & Chuỗi streak kiểu Kahoot', archetype: 'quiz', sprite: '/sprites/trophy.png', accent: '#4f46e5' },
  { id: 'keo-co', name: 'Kéo Co Tri Thức', icon: '🪢', subtitle: '2 đội đối kháng kéo dây kịch tính', archetype: 'tug', sprite: '/sprites/tug-blue.png', accent: '#dc2626' },
  { id: 'dua-xe', name: 'Đua Xe Tốc Độ', icon: '🏎️', subtitle: 'Trả lời đúng để nhấn ga F1 về đích', archetype: 'race', sprite: '/sprites/car.png', accent: '#ef4444' },
  { id: 'dua-vit', name: 'Đua Vịt Sông Xanh', icon: '🦆', subtitle: 'Vịt bơi về đích nhờ câu trả lời chuẩn', archetype: 'race', sprite: '/sprites/duck.png', accent: '#0284c7' },
  { id: 'dua-thuyen', name: 'Đua Thuyền Rồng', icon: '🐉', subtitle: 'Trống giục vang trời chèo thuyền về đích', archetype: 'race', sprite: '/sprites/boat.png', accent: '#059669' },
  { id: 'nhay-bao', name: 'Nhảy Bao Bố', icon: '🛍️', subtitle: 'Trò chơi dân gian — đúng là bật nhảy!', archetype: 'race', sprite: '/sprites/sacker.png', accent: '#65a30d' },
  { id: 'xuc-xac', name: 'Tung Xúc Xắc 3D', icon: '🎲', subtitle: 'Cờ tri thức vượt ô thưởng & tên lửa', archetype: 'race', sprite: '/sprites/pawn.png', accent: '#9333ea' },
  { id: 'trieu-phu', name: 'Ai Là Triệu Phú', icon: '💰', subtitle: '15 bậc thang 1.000.000đ + Trợ giúp 50:50', archetype: 'millionaire', sprite: '/sprites/trophy.png', accent: '#d97706' },
  { id: 'lat-manh', name: 'Lật Mảnh Ghép', icon: '🧩', subtitle: 'Lật mở tranh bí ẩn & đoán từ khóa', archetype: 'quiz', sprite: '/sprites/trophy.png', accent: '#ea580c' },
  { id: 'vong-quay', name: 'Vòng Quay Kỳ Diệu', icon: '🎡', subtitle: 'Quay thưởng x2 điểm · Quà bí mật', archetype: 'wheel', sprite: '/sprites/trophy.png', accent: '#db2777' },
  { id: 'o-chu', name: 'Ô Chữ Bí Ẩn', icon: '🔤', subtitle: 'Giải hàng ngang mở Từ khóa cột dọc', archetype: 'quiz', sprite: '/sprites/pawn.png', accent: '#0284c7' },
  { id: 'zombie', name: 'Chặn Zombie Toán Học', icon: '🧟', subtitle: 'Bắn hạ đàn Zombie bằng phím A · B · C · D', archetype: 'shooter', sprite: '/sprites/zombie.png', accent: '#16a34a' },
  { id: 'bong-bay', name: 'Bắn Bóng Bay', icon: '🎈', subtitle: 'Bắn trúng bóng đáp án đúng trước khi bay', archetype: 'shooter', sprite: '/sprites/balloon.png', accent: '#f43f5e' },
];

interface ClassroomArcadePanelProps {
  profile: UnifiedRpgProfile;
  onUpdateProfile: (next: UnifiedRpgProfile) => void;
}

const WHEEL_PRIZES = [10, 20, 30, 50, 100, 200];

export function ClassroomArcadePanel({ profile, onUpdateProfile }: ClassroomArcadePanelProps) {
  const [view, setView] = useState<'arcade' | 'duck-picker'>('arcade');
  const [selectedGameId, setSelectedGameId] = useState<string>('dua-xe');
  const [grade, setGrade] = useState<number>(10);
  const [questions, setQuestions] = useState<UnifiedQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  // Team Race / Tug / Wheel state
  const [teamScores, setTeamScores] = useState<number[]>([0, 0, 0]);
  const [activeTeam, setActiveTeam] = useState(0);
  const [tugOffset, setTugOffset] = useState(0); // -5..+5
  const [wheelBonus, setWheelBonus] = useState(20);
  const [fiftyHidden, setFiftyHidden] = useState<number[]>([]);
  const [saInput, setSaInput] = useState('');
  const [msg, setMsg] = useState('Chọn 1 trong 14 trò chơi lớp học và bấm Bắt đầu!');

  // Duck Race Name Picker state
  const [rosterRaw, setRosterRaw] = useState(
    'Nguyễn Minh Anh\nTrần Quốc Hưng\nLê Ngọc Bảo Trâm\nPhạm Gia Khang\nVõ Thảo Vy\nĐặng Thanh Tùng'
  );
  const [ducks, setDucks] = useState<Array<{ name: string; pos: number; color: string }>>([]);
  const [duckRacing, setDuckRacing] = useState(false);
  const [duckWinner, setDuckWinner] = useState<string | null>(null);

  const game = CLASSROOM_14_GAMES.find((g) => g.id === selectedGameId) ?? CLASSROOM_14_GAMES[0]!;

  useEffect(() => {
    fetch(assetUrl(`data/bankq-k${grade}.json`))
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { questions?: UnifiedQuestion[] } | null) => {
        const list = (d?.questions ?? []).filter((q) => q.type === 'MC' || q.type === 'SA');
        setQuestions(list);
        setQIdx(0);
      })
      .catch(() => setQuestions([]));
  }, [grade]);

  const activeQ = questions[qIdx % Math.max(1, questions.length)] ?? null;

  const startGame = () => {
    const teamCount = game.archetype === 'tug' ? 2 : game.archetype === 'millionaire' || game.archetype === 'shooter' ? 1 : 3;
    setTeamScores(Array(teamCount).fill(0));
    setActiveTeam(0);
    setTugOffset(0);
    setFiftyHidden([]);
    setSaInput('');
    setWheelBonus(WHEEL_PRIZES[Math.floor(Math.random() * WHEEL_PRIZES.length)]!);
    setQIdx(Math.floor(Math.random() * Math.max(1, questions.length)));
    setPlaying(true);
    setMsg(`Đang chơi ${game.name} — Nguồn BankQ Khối ${grade} (${questions.length} câu)!`);
  };

  const applyAnswerResult = (ok: boolean, expected: string) => {
    const pts = game.archetype === 'wheel' ? wheelBonus : game.archetype === 'millionaire' ? 100 : 10;
    if (ok) {
      playGameSfx('hit');
      setTeamScores((prev) => prev.map((s, i) => (i === activeTeam ? s + pts : s)));
      if (game.archetype === 'tug') {
        setTugOffset((prev) => Math.max(-5, Math.min(5, prev + (activeTeam === 0 ? -1 : 1))));
      }
      onUpdateProfile({ ...profile, xp: profile.xp + 15 });
      setMsg(`✅ Chính xác! Đội ${activeTeam + 1} ghi +${pts} điểm (+15 XP)!`);
    } else {
      playGameSfx('wrong');
      setMsg(`❌ Chưa đúng (Đáp án chuẩn: ${expected}). Chuyển lượt!`);
    }
    setActiveTeam((t) => (t + 1) % Math.max(1, teamScores.length));
    setFiftyHidden([]);
    setSaInput('');
    setWheelBonus(WHEEL_PRIZES[Math.floor(Math.random() * WHEEL_PRIZES.length)]!);
    setQIdx((i) => i + 1);
  };

  const handleUse5050 = () => {
    if (!activeQ || activeQ.type !== 'MC') return;
    const correctIdx = Math.max(0, activeQ.answer.trim().toUpperCase().charCodeAt(0) - 65);
    const wrongs = [0, 1, 2, 3].filter((i) => i !== correctIdx);
    setFiftyHidden(wrongs.slice(0, 2));
  };

  // Duck Race Animation
  useEffect(() => {
    if (!duckRacing) return;
    const iv = window.setInterval(() => {
      setDucks((prev) => {
        let winnerFound: string | null = null;
        const next = prev.map((d) => {
          const step = 3 + Math.random() * 9;
          const pos = Math.min(100, d.pos + step);
          if (pos >= 100 && !winnerFound) winnerFound = d.name;
          return { ...d, pos };
        });
        if (winnerFound) {
          setDuckRacing(false);
          setDuckWinner(winnerFound);
          playGameSfx('victory');
        }
        return next;
      });
    }, 120);
    return () => window.clearInterval(iv);
  }, [duckRacing]);

  const startDuckRace = () => {
    const names = rosterRaw.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 12);
    if (names.length < 2) return;
    const palette = ['#2563eb', '#dc2626', '#16a34a', '#d97706', '#7c3aed', '#db2777', '#0891b2', '#ea580c'];
    setDucks(names.map((name, i) => ({ name, pos: 0, color: palette[i % palette.length]! })));
    setDuckWinner(null);
    setDuckRacing(true);
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Sub-mode Toggle */}
      <div className="tbs-card flex flex-wrap items-center justify-between gap-2 p-3.5">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setView('arcade')}
            className={`tbs-pill-btn ${view === 'arcade' ? 'is-active' : ''}`}
          >
            🎮 Sân chơi 14 Game Lớp học
          </button>
          <button
            type="button"
            onClick={() => setView('duck-picker')}
            className={`tbs-pill-btn is-gold ${view === 'duck-picker' ? 'is-active' : ''}`}
          >
            🦆 Đua Vịt Gọi Tên Ngẫu Nhiên
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>Nguồn BankQ:</span>
          <select
            value={grade}
            onChange={(e) => setGrade(Number(e.target.value))}
            aria-label="Chọn khối câu hỏi 14 Game"
            className="rounded-xl px-2.5 py-1.5 font-bold"
            style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
              <option key={g} value={g}>Khối {g}</option>
            ))}
          </select>
        </div>
      </div>

      {view === 'duck-picker' ? (
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="tbs-card space-y-3 p-4 lg:col-span-4">
            <h3 className="flex items-center gap-1.5 text-sm font-extrabold">
              <Users className="h-4 w-4 text-sky-500" /> Danh sách Học sinh Đua Vịt
            </h3>
            <textarea
              value={rosterRaw}
              onChange={(e) => setRosterRaw(e.target.value)}
              rows={8}
              className="w-full rounded-xl p-2.5"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />
            <button
              type="button"
              disabled={duckRacing}
              onClick={startDuckRace}
              className="tbs-btn-gold flex w-full items-center justify-center gap-1.5 py-2.5 text-xs disabled:opacity-50"
            >
              <Flag className="h-4 w-4" /> {duckRacing ? 'Đang đua trên sông...' : 'Xuất phát Đua Vịt Gọi Tên!'}
            </button>
          </div>

          <div className="tbs-card space-y-3 p-5 lg:col-span-8">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold">🦆 Đường Đua Sông Xanh TBS</h3>
              {duckWinner && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-3 py-1 font-extrabold text-amber-600 dark:text-amber-300">
                  <Trophy className="h-4 w-4" /> Xin mời bạn: {duckWinner}!
                </span>
              )}
            </div>

            <div className="space-y-2.5 rounded-2xl bg-gradient-to-b from-sky-500/15 to-teal-500/15 p-4 border border-sky-500/25">
              {(ducks.length > 0 ? ducks : rosterRaw.split('\n').filter(Boolean).slice(0, 6).map((n) => ({ name: n, pos: 4, color: '#0284c7' }))).map((d, idx) => (
                <div key={`${d.name}-${idx}`} className="relative h-11 rounded-xl bg-white/60 dark:bg-slate-900/60 px-2 flex items-center overflow-hidden">
                  <span className="z-10 w-36 truncate font-bold text-[11px]">{d.name}</span>
                  <div className="relative flex-1 h-full">
                    <div
                      className="absolute top-1/2 -translate-y-1/2 flex items-center gap-1 transition-all duration-100"
                      style={{ left: `calc(${Math.min(88, d.pos)}% )` }}
                    >
                      <img src={assetUrl('sprites/duck.png')} alt="Vịt đua" className="h-8 w-8 object-contain drop-shadow" />
                    </div>
                  </div>
                  <span className="text-xs font-black text-rose-500">🏁</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : !playing ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
            {CLASSROOM_14_GAMES.map((g) => {
              const active = g.id === selectedGameId;
              return (
                <Tilt3D
                  key={g.id}
                  c1={g.accent}
                  c2={g.accent}
                  max={5}
                  className="p-0"
                  style={
                    active
                      ? { boxShadow: `0 0 0 2px ${g.accent}, 0 var(--depth) 0 -1px ${g.accent}` }
                      : undefined
                  }
                >
                  <button
                    type="button"
                    onClick={() => setSelectedGameId(g.id)}
                    className="flex h-full w-full flex-col justify-between p-3.5 pt-4 text-left"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <img src={assetUrl(g.sprite)} alt={g.name} className="h-10 w-10 object-contain drop-shadow" />
                      <span className="text-lg">{g.icon}</span>
                    </div>
                    <div className="mt-2 text-sm font-extrabold leading-snug">{g.name}</div>
                    <div className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>{g.subtitle}</div>
                  </button>
                </Tilt3D>
              );
            })}
          </div>

          <div className="tbs-card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <img src={assetUrl(game.sprite)} alt={game.name} className="h-12 w-12 object-contain" />
              <div>
                <div className="text-base font-extrabold">{game.icon} {game.name}</div>
                <div style={{ color: 'var(--text-muted)' }}>
                  {game.subtitle} · Sẵn sàng <strong>{questions.length} câu BankQ Khối {grade}</strong>.
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={questions.length === 0}
              onClick={startGame}
              className="tbs-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm disabled:opacity-40"
            >
              <Play className="h-4 w-4" /> Khởi chạy trên Lớp học!
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Live Stage Visual Track */}
          <div className="tbs-card space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-extrabold">
                <span>{game.icon} {game.name}</span>
                <span className="rounded-full bg-blue-600/15 px-2.5 py-0.5 text-xs text-blue-600 dark:text-sky-300">
                  Lượt Đội {activeTeam + 1}
                </span>
                {game.archetype === 'wheel' && (
                  <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs text-amber-600 dark:text-amber-300">
                    🎡 Ô thưởng: +{wheelBonus}đ
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                {game.archetype === 'millionaire' && (
                  <button type="button" onClick={handleUse5050} className="tbs-pill-btn is-gold">
                    50:50
                  </button>
                )}
                <button type="button" onClick={() => setPlaying(false)} className="tbs-pill-btn">
                  <RotateCcw className="h-3.5 w-3.5" /> Chọn game khác
                </button>
              </div>
            </div>

            {game.archetype === 'tug' ? (
              <div className="rounded-2xl bg-gradient-to-r from-blue-600/15 via-slate-500/10 to-rose-600/15 p-4">
                <div className="flex items-center justify-between font-extrabold">
                  <span className="text-blue-600">Đội 1 ({teamScores[0] ?? 0}đ)</span>
                  <span className="text-xs">{msg}</span>
                  <span className="text-rose-600">Đội 2 ({teamScores[1] ?? 0}đ)</span>
                </div>
                <div className="relative mt-3 flex h-14 items-center justify-center">
                  <div className="h-2 w-full rounded-full bg-amber-600/60" />
                  <div
                    className="absolute flex items-center gap-2 transition-all duration-300"
                    style={{ left: `calc(${50 + tugOffset * 8}% - 44px)` }}
                  >
                    <img src={assetUrl('sprites/tug-blue.png')} alt="Đội Xanh" className="h-11 w-11 object-contain" />
                    <img src={assetUrl('sprites/tug-red.png')} alt="Đội Đỏ" className="h-11 w-11 object-contain" />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2 rounded-2xl p-3" style={{ background: 'var(--bg-surface-2)' }}>
                {teamScores.map((sc, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <span className="w-24 font-bold">Đội {idx + 1} ({sc}đ)</span>
                    <div className="relative h-9 flex-1 rounded-xl bg-slate-900/10 dark:bg-slate-950/60">
                      <img
                        src={assetUrl(game.sprite)}
                        alt={game.name}
                        className="absolute top-1/2 h-8 w-8 -translate-y-1/2 object-contain transition-all duration-300"
                        style={{ left: `${Math.min(90, sc)}%` }}
                      />
                    </div>
                    <span>🏁</span>
                  </div>
                ))}
                <div className="flex items-center gap-1.5 pt-1 font-semibold" style={{ color: 'var(--accent-primary)' }}>
                  <Sparkles className="h-3.5 w-3.5" /> {msg}
                </div>
              </div>
            )}
          </div>

          {/* Active Question Card */}
          {activeQ && (
            <div key={activeQ.id} className="tbs-card space-y-3 p-5">
              <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
                <span className="tbs-mono font-bold">{activeQ.id}</span>
                <span>{activeQ.chapter} · {activeQ.level}</span>
              </div>
              <div className="text-base font-medium leading-relaxed">
                <MathText text={activeQ.stem} />
              </div>

              {activeQ.type === 'MC' ? (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {activeQ.options.slice(0, 4).map((opt, idx) => {
                    if (fiftyHidden.includes(idx)) return <div key={idx} className="rounded-xl p-3 opacity-20">Đã loại (50:50)</div>;
                    const lt = String.fromCharCode(65 + idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => applyAnswerResult(lt === activeQ.answer.trim().toUpperCase(), activeQ.answer)}
                        className="rounded-xl p-3 text-left text-sm font-medium transition hover:-translate-y-0.5"
                        style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                      >
                        <strong className="mr-2" style={{ color: 'var(--accent-primary)' }}>{lt}.</strong>
                        <MathText text={opt} />
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    value={saInput}
                    onChange={(e) => setSaInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && saInput.trim()) {
                        applyAnswerResult(isShortAnswerMatch(saInput, activeQ.answer), activeQ.answer);
                      }
                    }}
                    placeholder="Nhập đáp số chính xác..."
                    className="tbs-mono flex-1 rounded-xl px-3 py-2 text-sm font-bold"
                    style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-strong)' }}
                  />
                  <button
                    type="button"
                    onClick={() => saInput.trim() && applyAnswerResult(isShortAnswerMatch(saInput, activeQ.answer), activeQ.answer)}
                    className="tbs-btn-primary px-5 py-2 text-sm"
                  >
                    Chốt đáp án!
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
