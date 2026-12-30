import { Sparkles, Target, Trophy } from 'lucide-react';
import { assetUrl } from '@core/assetUrl';

export interface ClassroomStageGame {
  id: string;
  name: string;
  icon: string;
  archetype: 'race' | 'tug' | 'quiz' | 'wheel' | 'millionaire' | 'shooter';
  sprite: string;
  accent: string;
}

interface ClassroomGameStageProps {
  game: ClassroomStageGame;
  teamScores: number[];
  activeTeam: number;
  tugOffset: number; // -5..+5 (negative = Blue left pulls, positive = Red right pulls)
  wheelBonus: number;
  wheelAngle: number;
  onSpinWheel: () => void;
  correctCount: number;
  wrongCount: number;
  lastHitSide?: 'left' | 'right' | null;
  msg: string;
}

const MILLIONAIRE_LADDER = [
  '100K', '200K', '300K', '500K', '1TR ★',
  '2TR', '3TR', '6TR', '10TR', '20TR ★',
  '30TR', '40TR', '60TR', '85TR', '100TR 👑',
];

const WHEEL_SEGMENTS = [
  { label: '+10đ', value: 10, color: '#2563eb' },
  { label: '+20đ', value: 20, color: '#059669' },
  { label: '+30đ', value: 30, color: '#d97706' },
  { label: '+50đ', value: 50, color: '#7c3aed' },
  { label: '+100đ', value: 100, color: '#db2777' },
  { label: '+200đ', value: 200, color: '#dc2626' },
];

const CROSSWORD_ROWS = [
  { hint: 'T', word: 'TICHPHAN', keyIdx: 0 },
  { hint: 'O', word: 'DOITHI', keyIdx: 1 },
  { hint: 'A', word: 'DAOHAM', keyIdx: 2 },
  { hint: 'N', word: 'NGUYENHAM', keyIdx: 0 },
  { hint: 'H', word: 'HINHCHOP', keyIdx: 0 },
];

export function ClassroomGameStage({
  game,
  teamScores,
  activeTeam,
  tugOffset,
  wheelBonus,
  wheelAngle,
  onSpinWheel,
  correctCount,
  wrongCount,
  msg,
}: ClassroomGameStageProps) {
  // =========================================================================
  // 1. KÉO CO TRI THỨC — 4 người mỗi đội, quay NGƯỢC HƯỚNG nhau, dây + cờ đỏ
  // =========================================================================
  if (game.id === 'keo-co') {
    const shiftPct = Math.max(-24, Math.min(24, tugOffset * 4.8));
    const winner = tugOffset <= -4 ? '🏆 ĐỘI XANH CHIẾN THẮNG!' : tugOffset >= 4 ? '🏆 ĐỘI ĐỎ CHIẾN THẮNG!' : null;

    return (
      <div className="overflow-hidden rounded-2xl border border-emerald-500/30 bg-gradient-to-b from-sky-500/15 via-emerald-500/15 to-emerald-700/25 p-4">
        {/* Top Score Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
          <div className="flex items-center gap-2 rounded-full bg-blue-600 px-3 py-1 text-white shadow">
            <span>🔵 Đội Xanh (4 thành viên)</span>
            <span className="rounded-full bg-white/20 px-2 py-0.5">{teamScores[0] ?? 0}đ</span>
          </div>
          <span className="text-center font-bold" style={{ color: 'var(--text-primary)' }}>
            {winner || msg}
          </span>
          <div className="flex items-center gap-2 rounded-full bg-rose-600 px-3 py-1 text-white shadow">
            <span className="rounded-full bg-white/20 px-2 py-0.5">{teamScores[1] ?? 0}đ</span>
            <span>Đội Đỏ (4 thành viên) 🔴</span>
          </div>
        </div>

        {/* Stadium Arena Pitch */}
        <div className="relative mt-3 h-32 overflow-hidden rounded-xl border border-emerald-600/30 bg-gradient-to-b from-emerald-500/20 via-emerald-600/25 to-emerald-700/35">
          {/* Left Blue Win Zone & Right Red Win Zone */}
          <div className="absolute inset-y-0 left-0 w-[16%] border-r-2 border-dashed border-blue-400/80 bg-blue-600/15 flex items-end justify-center pb-1.5 text-[10px] font-black text-blue-700 dark:text-blue-300">
            VẠCH XANH
          </div>
          <div className="absolute inset-y-0 right-0 w-[16%] border-l-2 border-dashed border-rose-400/80 bg-rose-600/15 flex items-end justify-center pb-1.5 text-[10px] font-black text-rose-700 dark:text-rose-300">
            VẠCH ĐỎ
          </div>

          {/* Center Chalk Line */}
          <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 border-l-2 border-dashed border-white/80" />

          {/* Moving Rope + 4 Blue Players (Left, pulling LEFT) + Red Center Ribbon + 4 Red Players (Right, FLIPPED pulling RIGHT) */}
          <div
            className="absolute inset-y-0 left-1/2 flex items-center transition-transform duration-500 ease-out"
            style={{ transform: `translateX(calc(-50% + ${shiftPct}%))` }}
          >
            {/* Braided Tug Rope passing right across both teams' hands */}
            <div
              className="pointer-events-none absolute left-4 right-4 top-[50%] z-10 h-2.5 -translate-y-1/2 rounded-full shadow"
              style={{
                background:
                  'repeating-linear-gradient(120deg, #b45309 0px, #b45309 6px, #f59e0b 6px, #f59e0b 12px)',
              }}
            />

            <div className="relative z-20 flex items-center gap-6 sm:gap-10">
              {/* LEFT TEAM: 4 Blue Players (tug-blue.png naturally faces RIGHT -> leans BACK to pull LEFT) */}
              <div className="flex items-end -space-x-4 sm:-space-x-3">
                {[0, 1, 2, 3].map((idx) => (
                  <img
                    key={`blue-${idx}`}
                    src={assetUrl('sprites/tug-blue.png')}
                    alt={`Thành viên Đội Xanh ${idx + 1}`}
                    className={`h-20 w-16 object-contain drop-shadow-md transition-transform duration-300 sm:h-24 sm:w-20 ${
                      activeTeam === 0 ? '-rotate-3 scale-[1.03]' : ''
                    }`}
                    style={{
                      transform: `translateY(${idx % 2 === 0 ? 0 : 2}px)`,
                      zIndex: 4 - idx,
                    }}
                  />
                ))}
              </div>

              {/* Center Knot + Red Ribbon Flag */}
              <div className="relative z-30 flex flex-col items-center">
                <div className="h-4 w-4 rounded-full border-2 border-white bg-rose-600 shadow-md" />
                <div className="h-7 w-2 rounded-b-full bg-gradient-to-b from-rose-500 to-amber-400 shadow" />
              </div>

              {/* RIGHT TEAM: 4 Red Players (tug-red.png FLIPPED via scaleX(-1) -> faces LEFT & leans BACK to pull RIGHT!) */}
              <div className="flex items-end -space-x-4 sm:-space-x-3">
                {[0, 1, 2, 3].map((idx) => (
                  <img
                    key={`red-${idx}`}
                    src={assetUrl('sprites/tug-red.png')}
                    alt={`Thành viên Đội Đỏ ${idx + 1}`}
                    className={`h-20 w-16 object-contain drop-shadow-md transition-transform duration-300 sm:h-24 sm:w-20 ${
                      activeTeam === 1 ? 'rotate-3 scale-[1.03]' : ''
                    }`}
                    style={{
                      transform: `scaleX(-1) translateY(${idx % 2 === 0 ? 0 : 2}px)`,
                      zIndex: idx + 1,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. ĐUA XE TỐC ĐỘ F1 (Asphalt Speedway with kerbs & distinct colored cars)
  // =========================================================================
  if (game.id === 'dua-xe') {
    const carFilters = ['none', 'hue-rotate(205deg) saturate(1.2)', 'hue-rotate(95deg) saturate(1.1)'];
    const teamColors = ['#ef4444', '#2563eb', '#16a34a'];
    return (
      <div className="space-y-2 rounded-2xl bg-slate-900 p-3.5 text-white shadow-inner">
        <div className="h-2 rounded-full" style={{ background: 'repeating-linear-gradient(90deg, #ef4444 0 14px, #ffffff 14px 28px)' }} />
        {teamScores.map((sc, idx) => (
          <div key={idx} className="flex items-center gap-3">
            <span className="w-24 shrink-0 text-xs font-extrabold" style={{ color: teamColors[idx % 3] }}>
              🏎️ Đội {idx + 1} ({sc}đ)
            </span>
            <div className="relative h-12 flex-1 overflow-hidden rounded-xl border border-slate-700 bg-slate-800">
              <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t-2 border-dashed border-amber-300/45" />
              <div className="pointer-events-none absolute inset-y-0 right-1 w-3" style={{ background: 'repeating-conic-gradient(#ffffff 0% 25%, #0f172a 0% 50%) 50% / 8px 8px' }} />
              <img
                src={assetUrl('sprites/car.png')}
                alt={`Xe F1 Đội ${idx + 1}`}
                className="absolute top-1/2 h-9 w-20 -translate-y-1/2 object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.65)] transition-all duration-500"
                style={{ left: `calc(${Math.min(82, sc)}% + 4px)`, filter: carFilters[idx % 3] }}
              />
            </div>
          </div>
        ))}
        <div className="h-2 rounded-full" style={{ background: 'repeating-linear-gradient(90deg, #ef4444 0 14px, #ffffff 14px 28px)' }} />
        <div className="flex items-center gap-1.5 pt-0.5 text-xs font-semibold text-amber-300">
          <Sparkles className="h-3.5 w-3.5" /> {msg}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. ĐUA VỊT SÔNG XANH & ĐUA THUYỀN RỒNG (Water River Track, proper aspect!)
  // =========================================================================
  if (game.id === 'dua-vit' || game.id === 'dua-thuyen') {
    const isBoat = game.id === 'dua-thuyen';
    const laneFilters = ['none', 'hue-rotate(190deg) saturate(1.1)', 'hue-rotate(95deg) saturate(1.1)'];
    return (
      <div className="space-y-2 rounded-2xl border border-sky-400/35 bg-gradient-to-b from-sky-600/20 via-cyan-600/25 to-teal-700/25 p-3.5">
        {teamScores.map((sc, idx) => (
          <div key={idx} className="flex items-center gap-3">
            <span className="w-24 shrink-0 text-xs font-extrabold">
              {isBoat ? '🐉' : '🦆'} Đội {idx + 1} ({sc}đ)
            </span>
            <div className="relative h-14 flex-1 overflow-hidden rounded-xl border border-sky-400/40 bg-gradient-to-r from-sky-500/35 via-cyan-500/40 to-teal-500/40">
              {/* Water shimmer lines */}
              <div className="pointer-events-none absolute inset-x-0 bottom-2 border-b border-dashed border-white/40" />
              <div className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-base">🏁</div>
              <img
                src={assetUrl(isBoat ? 'sprites/boat.png' : 'sprites/duck.png')}
                alt={isBoat ? `Thuyền Rồng Đội ${idx + 1}` : `Vịt Đua Đội ${idx + 1}`}
                className={`absolute top-1/2 -translate-y-1/2 object-contain drop-shadow-md transition-all duration-500 ${
                  isBoat ? 'h-12 w-28' : 'h-11 w-14'
                }`}
                style={{
                  left: `calc(${Math.min(isBoat ? 74 : 82, sc)}% + 4px)`,
                  filter: laneFilters[idx % 3],
                }}
              />
            </div>
          </div>
        ))}
        <div className="flex items-center gap-1.5 pt-0.5 text-xs font-semibold text-sky-700 dark:text-sky-300">
          <Sparkles className="h-3.5 w-3.5" /> {msg}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. NHẢY BAO BỐ (Schoolyard Grass Track with tall natural sacker sprite!)
  // =========================================================================
  if (game.id === 'nhay-bao') {
    const sackFilters = ['none', 'hue-rotate(180deg)', 'hue-rotate(60deg)'];
    return (
      <div className="space-y-2 rounded-2xl border border-lime-500/35 bg-gradient-to-b from-lime-500/15 to-emerald-600/20 p-3.5">
        {teamScores.map((sc, idx) => (
          <div key={idx} className="flex items-center gap-3">
            <span className="w-24 shrink-0 text-xs font-extrabold">🛍️ Đội {idx + 1} ({sc}đ)</span>
            <div className="relative h-16 flex-1 overflow-hidden rounded-xl border border-emerald-500/30 bg-emerald-600/15">
              <div className="pointer-events-none absolute inset-x-0 bottom-1.5 border-b border-dashed border-white/50" />
              <div className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-base">🏁</div>
              <img
                src={assetUrl('sprites/sacker.png')}
                alt={`Nhảy bao bố Đội ${idx + 1}`}
                className="absolute bottom-1 h-14 w-10 object-contain drop-shadow-md transition-all duration-500"
                style={{
                  left: `calc(${Math.min(84, sc)}% + 6px)`,
                  filter: sackFilters[idx % 3],
                }}
              />
            </div>
          </div>
        ))}
        <div className="flex items-center gap-1.5 pt-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <Sparkles className="h-3.5 w-3.5" /> {msg}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5. TUNG XÚC XẮC 3D (12-Tile Board Game Path + Pawn Pieces)
  // =========================================================================
  if (game.id === 'xuc-xac') {
    const pawnColors = ['#2563eb', '#e11d48', '#16a34a'];
    return (
      <div className="space-y-3 rounded-2xl border border-purple-500/30 bg-gradient-to-br from-purple-600/15 to-indigo-600/15 p-4">
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
          {Array.from({ length: 12 }, (_, tileIdx) => {
            const teamsHere = teamScores
              .map((sc, tIdx) => ({ tIdx, tile: Math.min(11, Math.floor(sc / 10)) }))
              .filter((x) => x.tile === tileIdx);
            const isBonus = tileIdx === 3 || tileIdx === 7;
            const isGoal = tileIdx === 11;
            return (
              <div
                key={tileIdx}
                className="relative flex h-14 flex-col items-center justify-between rounded-xl border p-1 text-[10px] font-extrabold"
                style={{
                  background: isGoal
                    ? 'rgba(245,158,11,0.28)'
                    : isBonus
                      ? 'rgba(168,85,247,0.2)'
                      : 'var(--bg-surface)',
                  borderColor: isGoal ? '#f59e0b' : 'var(--border-subtle)',
                }}
              >
                <span className="opacity-70">{tileIdx === 0 ? 'START' : isGoal ? '🏆' : isBonus ? '🚀' : `#${tileIdx}`}</span>
                <div className="flex items-center justify-center gap-0.5">
                  {teamsHere.map((tm) => (
                    <span
                      key={tm.tIdx}
                      className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-black text-white shadow"
                      style={{ background: pawnColors[tm.tIdx % 3] }}
                    >
                      {tm.tIdx + 1}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
          <div className="flex gap-2">
            {teamScores.map((sc, i) => (
              <span key={i} className="rounded-full px-2.5 py-0.5 text-white" style={{ background: pawnColors[i % 3] }}>
                Đội {i + 1}: Ô {Math.min(11, Math.floor(sc / 10)) + 1}/12 ({sc}đ)
              </span>
            ))}
          </div>
          <span style={{ color: 'var(--accent-primary)' }}>🎲 {msg}</span>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 6. CHẶN ZOMBIE TOÁN HỌC — Pháo đài BÊN TRÁI, đàn Zombie QUAY TRÁI (scaleX(-1)) tiến vào!
  // =========================================================================
  if (game.id === 'zombie') {
    const baseHp = Math.max(0, 100 - wrongCount * 20);
    const hordeAdvance = Math.min(58, wrongCount * 14);
    const zombiesDefeated = correctCount;

    return (
      <div className="space-y-2.5 rounded-2xl border border-emerald-600/35 bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 p-4 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <span className="text-emerald-300">🏰 Pháo Đài TBS: {baseHp}% HP</span>
          <span className="text-amber-300">💥 Đã hạ gục: {zombiesDefeated} Zombie · Điểm: {teamScores[0] ?? 0}đ</span>
        </div>
        <div className="relative h-28 overflow-hidden rounded-xl border border-emerald-500/30 bg-gradient-to-b from-slate-900/70 via-emerald-900/40 to-emerald-950/90">
          {/* Left Fortress Turret */}
          <div className="absolute inset-y-0 left-0 z-10 flex w-20 flex-col items-center justify-center border-r-2 border-emerald-400/50 bg-blue-900/50">
            <span className="text-3xl">🏰</span>
            <span className="mt-1 rounded bg-emerald-500/30 px-1.5 py-0.5 text-[9px] font-black text-emerald-200">
              PHÁO ĐÀI
            </span>
          </div>

          {/* Approaching Zombie Horde — FLIPPED via scaleX(-1) to face LEFT toward the fortress! */}
          <div
            className="absolute bottom-1 flex items-end gap-2 transition-all duration-500"
            style={{ right: `${Math.max(4, 8 + hordeAdvance)}%` }}
          >
            {[0, 1, 2, 3].map((z) => (
              <img
                key={z}
                src={assetUrl('sprites/zombie.png')}
                alt={`Zombie ${z + 1}`}
                className="h-20 w-14 object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.7)]"
                style={{
                  transform: `scaleX(-1) translateY(${z % 2 === 0 ? 0 : -4}px)`,
                }}
              />
            ))}
          </div>
        </div>
        <div className="text-xs font-semibold text-emerald-300">🎯 {msg}</div>
      </div>
    );
  }

  // =========================================================================
  // 7. BẮN BÓNG BAY — Bầu trời 4 quả bóng bay A · B · C · D đủ màu sắc
  // =========================================================================
  if (game.id === 'bong-bay') {
    const balloons = [
      { label: 'A', filter: 'hue-rotate(210deg) saturate(1.2)', offset: 'translate-y-0' },
      { label: 'B', filter: 'hue-rotate(115deg) saturate(1.1)', offset: '-translate-y-2' },
      { label: 'C', filter: 'hue-rotate(42deg) saturate(1.3)', offset: 'translate-y-1' },
      { label: 'D', filter: 'none', offset: '-translate-y-1' },
    ];
    return (
      <div className="space-y-2.5 rounded-2xl border border-sky-400/35 bg-gradient-to-b from-sky-400/25 via-sky-300/15 to-indigo-500/15 p-4">
        <div className="flex items-center justify-between text-xs font-extrabold">
          <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
            <Target className="h-4 w-4" /> Bắn trúng bóng đáp án đúng!
          </span>
          <span className="rounded-full bg-rose-500/15 px-3 py-0.5 text-rose-600 dark:text-rose-300">
            🎈 Đã bắn hạ: {correctCount} bóng · {teamScores[0] ?? 0}đ
          </span>
        </div>
        <div className="flex items-center justify-around py-2">
          {balloons.map((b) => (
            <div key={b.label} className={`relative flex flex-col items-center transition-transform duration-500 ${b.offset}`}>
              <img
                src={assetUrl('sprites/balloon.png')}
                alt={`Bóng bay ${b.label}`}
                className="h-20 w-14 object-contain drop-shadow-md"
                style={{ filter: b.filter }}
              />
              <span className="absolute top-4 text-sm font-black text-white drop-shadow">{b.label}</span>
            </div>
          ))}
        </div>
        <div className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>{msg}</div>
      </div>
    );
  }

  // =========================================================================
  // 8. AI LÀ TRIỆU PHÚ — Thang 15 Bậc Vàng Đen Sân Khấu Studio
  // =========================================================================
  if (game.id === 'trieu-phu') {
    const currentStep = Math.min(14, correctCount);
    return (
      <div className="space-y-3 rounded-2xl border border-amber-400/40 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-4 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-extrabold text-amber-300">💰 Bậc hiện tại: Câu {currentStep + 1}/15 ({MILLIONAIRE_LADDER[currentStep]})</span>
          <span className="rounded-full bg-amber-400/20 px-3 py-0.5 font-black text-amber-300">
            Tổng thưởng: {teamScores[0] ?? 0} điểm
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-15">
          {MILLIONAIRE_LADDER.map((tier, idx) => {
            const passed = idx < currentStep;
            const active = idx === currentStep;
            const milestone = idx === 4 || idx === 9 || idx === 14;
            return (
              <div
                key={tier}
                className="rounded-lg px-1 py-1.5 text-center text-[10px] font-extrabold transition"
                style={{
                  background: active
                    ? '#f59e0b'
                    : passed
                      ? 'rgba(16,185,129,0.28)'
                      : milestone
                        ? 'rgba(251,191,36,0.16)'
                        : 'rgba(255,255,255,0.06)',
                  color: active ? '#0f172a' : milestone ? '#fde68a' : '#e2e8f0',
                }}
              >
                <div>C{idx + 1}</div>
                <div className="text-[9px] opacity-90">{tier}</div>
              </div>
            );
          })}
        </div>
        <div className="text-xs font-semibold text-amber-200">✨ {msg}</div>
      </div>
    );
  }

  // =========================================================================
  // 9. VÒNG QUAY KỲ DIỆU — Vòng quay SVG 6 ô màu + Kim chỉ + Nút Quay
  // =========================================================================
  if (game.id === 'vong-quay') {
    return (
      <div className="grid items-center gap-4 rounded-2xl border border-pink-500/30 bg-gradient-to-br from-pink-500/12 via-purple-500/10 to-amber-500/12 p-4 sm:grid-cols-12">
        <div className="relative mx-auto flex flex-col items-center sm:col-span-4">
          <div className="z-10 -mb-2 text-lg font-black text-rose-500">▼</div>
          <svg
            viewBox="0 0 120 120"
            className="h-32 w-32 drop-shadow-lg transition-transform duration-700 ease-out"
            style={{ transform: `rotate(${wheelAngle}deg)` }}
          >
            {WHEEL_SEGMENTS.map((seg, i) => {
              const a1 = (i * 60 - 90) * (Math.PI / 180);
              const a2 = ((i + 1) * 60 - 90) * (Math.PI / 180);
              const x1 = 60 + 56 * Math.cos(a1);
              const y1 = 60 + 56 * Math.sin(a1);
              const x2 = 60 + 56 * Math.cos(a2);
              const y2 = 60 + 56 * Math.sin(a2);
              const mid = ((i + 0.5) * 60 - 90) * (Math.PI / 180);
              const tx = 60 + 36 * Math.cos(mid);
              const ty = 60 + 36 * Math.sin(mid);
              return (
                <g key={seg.label}>
                  <path d={`M60,60 L${x1},${y1} A56,56 0 0,1 ${x2},${y2} Z`} fill={seg.color} stroke="#ffffff" strokeWidth="1.5" />
                  <text x={tx} y={ty} fill="#ffffff" fontSize="9" fontWeight="800" textAnchor="middle" dominantBaseline="central">
                    {seg.label}
                  </text>
                </g>
              );
            })}
            <circle cx="60" cy="60" r="10" fill="#ffffff" stroke="#db2777" strokeWidth="3" />
          </svg>
        </div>
        <div className="space-y-2.5 sm:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-extrabold">🎡 Ô thưởng hiện tại: <span className="text-amber-500">+{wheelBonus} điểm</span></span>
            <button type="button" onClick={onSpinWheel} className="tbs-btn-gold px-3.5 py-1.5 text-xs">
              🎡 Quay Lại Ô Thưởng
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            {teamScores.map((sc, idx) => (
              <div
                key={idx}
                className="rounded-xl p-2 font-extrabold"
                style={{
                  background: activeTeam === idx ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  border: activeTeam === idx ? '1.5px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
                }}
              >
                Đội {idx + 1}: {sc}đ
              </div>
            ))}
          </div>
          <div className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>{msg}</div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 10. LẬT MẢNH GHÉP — Lưới 6 mảnh ghép che tranh Cúp Vàng bí ẩn
  // =========================================================================
  if (game.id === 'lat-manh') {
    return (
      <div className="space-y-3 rounded-2xl border border-orange-500/30 bg-gradient-to-br from-orange-500/12 to-amber-500/12 p-4">
        <div className="relative mx-auto grid max-w-md grid-cols-3 gap-1.5 overflow-hidden rounded-xl border border-amber-500/40 bg-gradient-to-br from-amber-200/40 via-sky-200/40 to-emerald-200/40 p-2">
          <img
            src={assetUrl('sprites/trophy.png')}
            alt="Bức tranh bí ẩn"
            className="pointer-events-none absolute inset-0 m-auto h-28 w-28 object-contain opacity-90"
          />
          {[0, 1, 2, 3, 4, 5].map((piece) => {
            const opened = piece < correctCount;
            return (
              <div
                key={piece}
                className={`relative z-10 flex h-14 items-center justify-center rounded-lg text-sm font-black transition-all duration-500 ${
                  opened ? 'bg-transparent text-transparent' : 'bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow'
                }`}
              >
                {opened ? '' : `Mảnh #${piece + 1}`}
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <span>🧩 Đã lật mở: {Math.min(6, correctCount)}/6 mảnh ghép</span>
          <span style={{ color: 'var(--accent-primary)' }}>{msg}</span>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 11. Ô CHỮ BÍ ẨN — Bảng 5 Hàng Ngang + Cột Từ Khóa Vàng
  // =========================================================================
  if (game.id === 'o-chu') {
    return (
      <div className="space-y-2.5 rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4">
        <div className="space-y-1.5">
          {CROSSWORD_ROWS.map((row, rIdx) => {
            const solved = rIdx < correctCount;
            return (
              <div key={row.word} className="flex items-center gap-1">
                <span className="w-12 text-[11px] font-extrabold opacity-75">Hàng {rIdx + 1}</span>
                {row.word.split('').map((ch, cIdx) => {
                  const isKey = cIdx === row.keyIdx;
                  return (
                    <span
                      key={cIdx}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-xs font-black shadow-sm"
                      style={{
                        background: isKey
                          ? solved ? '#f59e0b' : 'rgba(245,158,11,0.28)'
                          : solved ? '#0284c7' : 'var(--bg-surface)',
                        color: solved ? '#ffffff' : 'var(--text-muted)',
                        border: isKey ? '1.5px solid #f59e0b' : '1px solid var(--border-subtle)',
                      }}
                    >
                      {solved ? ch : '?'}
                    </span>
                  );
                })}
              </div>
            );
          })}
        </div>
        <div className="text-xs font-semibold text-sky-700 dark:text-sky-300">🔤 {msg}</div>
      </div>
    );
  }

  // =========================================================================
  // 12. ĐƯỜNG LÊN ĐỈNH OLYMPIA & ĐẤU TRƯỜNG TRỰC TUYẾN — Bục Vinh Quang 3 Đội
  // =========================================================================
  const podiumColors = ['#2563eb', '#e11d48', '#10b981'];
  const maxScore = Math.max(30, ...teamScores);
  return (
    <div className="space-y-3 rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950 via-blue-950 to-slate-900 p-4 text-white">
      {game.id === 'olympia' && (
        <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] font-extrabold">
          {['1. Khởi động', '2. Vượt chướng ngại', '3. Tăng tốc', '4. Về đích 🏔️'].map((r, i) => (
            <div
              key={r}
              className="rounded-lg py-1"
              style={{
                background: i === Math.min(3, Math.floor(correctCount / 2)) ? '#f59e0b' : 'rgba(255,255,255,0.08)',
                color: i === Math.min(3, Math.floor(correctCount / 2)) ? '#0f172a' : '#cbd5e1',
              }}
            >
              {r}
            </div>
          ))}
        </div>
      )}
      <div className="grid grid-cols-3 items-end gap-3 pt-2">
        {teamScores.map((sc, idx) => {
          const pct = Math.max(22, Math.round((sc / maxScore) * 100));
          return (
            <div key={idx} className="flex flex-col items-center gap-1.5">
              <div className="flex items-center gap-1 text-xs font-black">
                {activeTeam === idx && <Trophy className="h-3.5 w-3.5 text-amber-400" />}
                <span>Đội {idx + 1}</span>
              </div>
              <div className="flex h-20 w-full items-end rounded-xl bg-white/10 p-1">
                <div
                  className="flex w-full items-center justify-center rounded-lg text-xs font-black text-white transition-all duration-500"
                  style={{ height: `${pct}%`, background: podiumColors[idx % 3] }}
                >
                  {sc}đ
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
        <Sparkles className="h-3.5 w-3.5" /> {msg}
      </div>
    </div>
  );
}
