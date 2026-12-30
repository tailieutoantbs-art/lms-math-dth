import { useEffect, useState } from 'react';
import {
  Bell,
  Crown,
  Flame,
  QrCode,
  Radio,
  Shield,
  Sparkles,
  Star,
  Swords,
  Tv,
  Users,
} from 'lucide-react';
import { assetUrl, getAppBaseUrl } from '@core/assetUrl';
import { generateRealQrDataUrl } from '@core/exam/examRoomService';
import { isShortAnswerMatch } from '@core/exam/scoringEngine';
import {
  createInitialArenaState,
  subscribeArenaBroadcast,
  syncArenaState,
  type ArenaSessionState,
} from '@core/game/arenaRealtimeService';
import { playGameSfx } from '@core/game/rpgEngine';
import { useAuth } from '@core/auth/AuthContext';
import type { UnifiedQuestion } from '@core/schemas';
import { MathText } from '@ui/MathText';
import { Embedded3DGameFrame } from './Embedded3DGameFrame';

type DeviceRole = 'mc' | 'led' | 'team' | 'audience' | 'boss-raid';

export function GameShowBossRaidPanel() {
  const { firebaseUser, isAuthenticated, isStaff } = useAuth();
  const [arenaEngine, setArenaEngine] = useState<'integrated' | 'original-4dev'>('integrated');
  const [role, setRole] = useState<DeviceRole>(isStaff ? 'mc' : 'boss-raid');
  const [grade, setGrade] = useState(12);

  useEffect(() => {
    if (!isStaff && (role === 'mc' || role === 'led')) {
      setRole('boss-raid');
    }
  }, [isStaff, role]);
  const [myTeamIdx, setMyTeamIdx] = useState(0);
  const [raidStudentName, setRaidStudentName] = useState('Nguyễn Minh Anh');
  const [raidSaInput, setRaidSaInput] = useState('');
  const [raidFeedback, setRaidFeedback] = useState<string | null>(null);
  const [state, setState] = useState<ArenaSessionState>(() => createInitialArenaState('TBS-LIVE-01'));
  const [questions, setQuestions] = useState<UnifiedQuestion[]>([]);
  const [qrUrl, setQrUrl] = useState('');

  useEffect(() => {
    fetch(assetUrl(`data/bankq-k${grade}.json`))
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { questions?: UnifiedQuestion[] } | null) => {
        const list = (d?.questions ?? []).filter((q) => q.type === 'MC' || q.type === 'SA');
        setQuestions(list.slice(0, 30));
      })
      .catch(() => setQuestions([]));
  }, [grade]);

  useEffect(() => {
    const unsub = subscribeArenaBroadcast((incoming) => {
      if (incoming.roomId === state.roomId) setState(incoming);
    });
    return unsub;
  }, [state.roomId]);

  useEffect(() => {
    const target = `${getAppBaseUrl()}?arena=${encodeURIComponent(state.roomId)}&role=audience`;
    generateRealQrDataUrl(target).then(setQrUrl).catch(() => {});
  }, [state.roomId]);

  const commitState = (next: ArenaSessionState) => {
    setState(next);
    if (isAuthenticated) {
      void syncArenaState(next, firebaseUser?.uid);
    }
  };

  const activeQ = questions[state.qIndex % Math.max(1, questions.length)] ?? null;

  const handleTeamScore = (teamIdx: number, delta: number) => {
    const t = state.teams[teamIdx]!;
    const mult = delta > 0 && t.starActive ? 2 : 1;
    const effectiveDelta = delta < 0 && t.shieldActive ? 0 : delta * mult;
    const nextTeams = state.teams.map((tm, i) =>
      i === teamIdx
        ? { ...tm, score: Math.max(0, tm.score + effectiveDelta), starActive: false, shieldActive: false }
        : tm
    );
    playGameSfx(delta > 0 ? 'hit' : 'wrong');
    commitState({ ...state, teams: nextTeams });
  };

  const handleAudienceVote = (optIdx: number) => {
    const nextVotes: [number, number, number, number] = [...state.audienceVotes];
    nextVotes[optIdx] = (nextVotes[optIdx] ?? 0) + 1;
    commitState({ ...state, audienceVotes: nextVotes });
  };

  const applyBossRaidDamage = (isRight: boolean, correctAns: string) => {
    if (!isRight) {
      playGameSfx('wrong');
      setRaidFeedback(`❌ Chưa trúng điểm yếu Boss! (Đáp án chuẩn: ${correctAns})`);
      return;
    }
    const damage = 850 + Math.floor(Math.random() * 450);
    const nextHp = Math.max(0, state.bossHp - damage);
    playGameSfx(nextHp === 0 ? 'victory' : 'ultimate');
    setRaidSaInput('');
    setRaidFeedback(`⚔️ ${raidStudentName.trim() || 'HS TBS'} gây -${damage} HP chí mạng lên Boss!`);
    commitState({
      ...state,
      mode: 'boss-raid',
      bossHp: nextHp,
      qIndex: state.qIndex + 1,
      raidLog: [
        { id: `hit_${Date.now()}`, studentName: raidStudentName.trim() || 'HS TBS', damage, ts: Date.now() },
        ...state.raidLog.slice(0, 14),
      ],
    });
  };

  const handleBossRaidHit = (optIdx: number) => {
    if (!activeQ) return;
    const letter = String.fromCharCode(65 + optIdx);
    const correct = activeQ.answer.trim().toUpperCase();
    applyBossRaidDamage(letter === correct, correct);
  };

  const handleBossRaidSaSubmit = () => {
    if (!activeQ || !raidSaInput.trim()) return;
    applyBossRaidDamage(isShortAnswerMatch(raidSaInput, activeQ.answer), activeQ.answer);
  };

  const totalVotes = Math.max(1, state.audienceVotes.reduce((a, b) => a + b, 0));
  const bossPct = Math.round((state.bossHp / Math.max(1, state.bossMaxHp)) * 100);

  if (arenaEngine === 'original-4dev') {
    return (
      <div className="space-y-3">
        <div className="tbs-card flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setArenaEngine('integrated')} className="tbs-pill-btn">
              ⚡ Boss Raid 40+ HS &amp; Arena Tích hợp
            </button>
            <button type="button" onClick={() => setArenaEngine('original-4dev')} className="tbs-pill-btn is-active">
              🚀 Bản Gốc Game Show Realtime 4 Thiết Bị
            </button>
          </div>
        </div>
        <Embedded3DGameFrame
          enginePath="vui-hoc-toan/VUI_HOC_TOAN_TBS_GAMES/03_Game_Show_Toan_Realtime_4_Thiet_Bi.html"
          title="Game Show Toán Realtime 4 Thiết Bị (Bản Gốc)"
          subtitle="MC Host · Màn LED Hội trường · 4 Thiết bị Đội thi · QR Khán giả Realtime"
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="tbs-card flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setArenaEngine('integrated')} className="tbs-pill-btn is-active">
            ⚡ Boss Raid 40+ HS &amp; Arena Tích hợp
          </button>
          <button type="button" onClick={() => setArenaEngine('original-4dev')} className="tbs-pill-btn">
            🚀 Bản Gốc Game Show Realtime 4 Thiết Bị
          </button>
        </div>
      </div>
      {/* Device Role Switcher */}
      <div className="tbs-card flex flex-wrap items-center justify-between gap-2 p-3.5 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ...(isStaff
                ? [
                    { id: 'mc' as const, label: 'MC Host Điều khiển', Icon: Radio },
                    { id: 'led' as const, label: 'Màn LED Hội trường', Icon: Tv },
                  ]
                : []),
              { id: 'team' as const, label: 'Thiết bị 4 Đội', Icon: Users },
              { id: 'audience' as const, label: 'Khán giả (QR Thật)', Icon: QrCode },
              { id: 'boss-raid' as const, label: 'Boss Raid Cả lớp 40+ HS', Icon: Swords },
            ]
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setRole(id)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-semibold"
              style={{
                background: role === id ? 'var(--accent-primary)' : 'var(--bg-surface-2)',
                color: role === id ? '#fff' : 'var(--text-secondary)',
              }}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={grade}
            onChange={(e) => {
              setGrade(Number(e.target.value));
              setState((s) => ({ ...s, qIndex: 0 }));
            }}
            aria-label="Chọn khối câu hỏi Game Show"
            className="rounded-lg px-2 py-1 font-bold"
            style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
              <option key={g} value={g}>BankQ Khối {g}</option>
            ))}
          </select>
          <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>Mã phòng:</span>
          <input
            value={state.roomId}
            onChange={(e) => setState({ ...state, roomId: e.target.value.toUpperCase() })}
            className="tbs-mono w-28 rounded-lg px-2 py-1 font-bold"
            style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
          />
        </div>
      </div>

      {/* ROLE: MC HOST */}
      {role === 'mc' && (
        <div className="grid gap-4 lg:grid-cols-5 text-xs">
          <div className="tbs-card space-y-3 p-5 lg:col-span-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {([1, 2, 3, 4] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => commitState({ ...state, round: r, buzzerTeam: null, revealed: false })}
                    className="rounded-lg px-2.5 py-1 font-bold"
                    style={{
                      background: state.round === r ? 'var(--accent-primary)' : 'var(--bg-surface-2)',
                      color: state.round === r ? '#fff' : 'var(--text-secondary)',
                    }}
                  >
                    Vòng {r}
                  </button>
                ))}
              </div>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => commitState({ ...state, qIndex: Math.max(0, state.qIndex - 1), revealed: false, buzzerTeam: null })} className="rounded-lg px-2.5 py-1 font-semibold" style={{ background: 'var(--bg-surface-2)' }}>Câu trước</button>
                <button type="button" onClick={() => commitState({ ...state, qIndex: state.qIndex + 1, revealed: false, buzzerTeam: null, audienceVotes: [0, 0, 0, 0] })} className="rounded-lg px-2.5 py-1 font-semibold" style={{ background: 'var(--bg-surface-2)' }}>Câu tiếp</button>
                <button type="button" onClick={() => commitState({ ...state, revealed: !state.revealed })} className="rounded-lg px-3 py-1 font-bold text-white" style={{ background: 'var(--accent-primary)' }}>
                  {state.revealed ? 'Ẩn đáp án' : 'Mở đáp án LED'}
                </button>
              </div>
            </div>

            {activeQ && (
              <div className="rounded-xl p-4 text-sm" style={{ background: 'var(--bg-surface-2)' }}>
                <div className="mb-1 text-xs font-bold" style={{ color: 'var(--accent-primary)' }}>
                  Vòng {state.round} · Câu #{state.qIndex + 1} (Đáp án MC: {activeQ.answer})
                </div>
                <MathText text={activeQ.stem} />
              </div>
            )}

            {state.buzzerTeam !== null && (
              <div className="flex items-center justify-between rounded-xl bg-amber-500/20 px-4 py-2.5 font-bold text-amber-600 dark:text-amber-400">
                <span>🔔 {state.teams[state.buzzerTeam]?.name} đã bấm chuông giành quyền trả lời!</span>
                <button type="button" onClick={() => commitState({ ...state, buzzerTeam: null })} className="rounded-lg bg-amber-500 px-2.5 py-1 text-slate-950">Reset chuông</button>
              </div>
            )}

            {/* 4-Team Live Scoreboard Controls */}
            <div className="grid gap-2.5 sm:grid-cols-2">
              {state.teams.map((t, i) => (
                <div key={t.name} className="flex items-center justify-between rounded-xl p-3" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                  <div>
                    <div className="font-bold">{t.name}</div>
                    <div className="text-lg font-extrabold" style={{ color: 'var(--accent-primary)' }}>{t.score} đ</div>
                  </div>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => handleTeamScore(i, 10)} className="rounded-lg bg-emerald-600 px-2.5 py-1.5 font-bold text-white">+10</button>
                    <button type="button" onClick={() => handleTeamScore(i, 20)} className="rounded-lg bg-sky-600 px-2.5 py-1.5 font-bold text-white">+20</button>
                    <button type="button" onClick={() => handleTeamScore(i, -5)} className="rounded-lg bg-rose-600 px-2 py-1.5 font-bold text-white">-5</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="tbs-card flex flex-col items-center justify-center gap-3 p-5 text-center lg:col-span-2">
            <div className="font-bold">Mã QR Quét Thật cho Khán giả &amp; Thiết bị Đội</div>
            {qrUrl && <img src={qrUrl} alt="QR Game Show" className="h-44 w-44 rounded-xl bg-white p-2 shadow" />}
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Đồng bộ tức thì qua BroadcastChannel (LAN/Máy chiếu) &amp; Firebase RTDB `/arena_rooms/{state.roomId}`.
            </div>
          </div>
        </div>
      )}

      {/* ROLE: LED BIG SCREEN */}
      {role === 'led' && (
        <div className="space-y-4 rounded-2xl bg-slate-950 p-6 text-white shadow-2xl border border-sky-500/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-400 font-extrabold text-lg">
              <Crown className="h-6 w-6" /> ĐẤU TRƯỜNG TOÁN HỌC TBS — VÒNG {state.round}
            </div>
            <span className="tbs-mono rounded-xl bg-sky-500/20 px-3 py-1 text-sm font-bold text-sky-300">
              PHÒNG: {state.roomId}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {state.teams.map((t, idx) => (
              <div key={t.name} className="rounded-xl border border-sky-400/25 bg-slate-900/90 p-3 text-center">
                <div className="text-xs text-sky-300 font-semibold">{t.name}</div>
                <div className="mt-1 text-3xl font-black text-amber-400">{t.score}</div>
                {state.buzzerTeam === idx && <div className="mt-1 text-xs font-bold text-emerald-400">🔔 GIÀNH QUYỀN!</div>}
              </div>
            ))}
          </div>

          {activeQ && (
            <div key={activeQ.id} className="rounded-2xl border border-sky-500/30 bg-slate-900 p-6 text-lg">
              <MathText text={activeQ.stem} />
              {activeQ.type === 'MC' ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-2 text-base">
                  {activeQ.options.slice(0, 4).map((opt, idx) => {
                    const lt = String.fromCharCode(65 + idx);
                    const isAns = state.revealed && lt === activeQ.answer.trim().toUpperCase();
                    return (
                      <div
                        key={lt}
                        className="rounded-xl border p-3.5"
                        style={{
                          borderColor: isAns ? '#10b981' : 'rgba(56,189,248,0.25)',
                          background: isAns ? 'rgba(16,185,129,0.25)' : 'rgba(15,23,42,0.7)',
                        }}
                      >
                        <strong className="mr-2 text-amber-400">{lt}.</strong>
                        <MathText text={opt} />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-emerald-500/30 bg-slate-950/70 p-4 text-base">
                  {state.revealed ? (
                    <span className="font-extrabold text-emerald-400">Đáp án chuẩn: {activeQ.answer}</span>
                  ) : (
                    <span className="text-sky-300">Câu hỏi Trả lời ngắn — Các đội bấm chuông để trả lời!</span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ROLE: TEAM DEVICE (4 TEAMS) */}
      {role === 'team' && (
        <div className="tbs-card mx-auto max-w-xl space-y-4 p-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              value={myTeamIdx}
              onChange={(e) => setMyTeamIdx(Number(e.target.value))}
              className="rounded-xl px-3 py-2 font-bold"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            >
              {state.teams.map((t, i) => (
                <option key={t.name} value={i}>{t.name}</option>
              ))}
            </select>
            <span className="text-base font-extrabold" style={{ color: 'var(--accent-primary)' }}>
              {state.teams[myTeamIdx]?.score ?? 0} điểm
            </span>
          </div>

          <button
            type="button"
            disabled={state.buzzerTeam !== null}
            onClick={() => {
              playGameSfx('ultimate');
              commitState({ ...state, buzzerTeam: myTeamIdx });
            }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-600 py-5 text-base font-extrabold text-white shadow-lg hover:bg-rose-700 disabled:opacity-40"
          >
            <Bell className="h-6 w-6" />
            {state.buzzerTeam === myTeamIdx
              ? 'BẠN ĐÃ GIÀNH QUYỀN TRẢ LỜI!'
              : state.buzzerTeam !== null
                ? `${state.teams[state.buzzerTeam]?.name} đã bấm trước`
                : 'BẤM CHUÔNG GIÀNH QUYỀN!'}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                const next = state.teams.map((t, i) => (i === myTeamIdx ? { ...t, starActive: !t.starActive } : t));
                commitState({ ...state, teams: next });
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 font-bold"
              style={{
                background: state.teams[myTeamIdx]?.starActive ? '#f59e0b' : 'var(--bg-surface-2)',
                color: state.teams[myTeamIdx]?.starActive ? '#0f172a' : 'var(--text-primary)',
              }}
            >
              <Star className="h-4 w-4" /> Ngôi sao hy vọng (x2)
            </button>
            <button
              type="button"
              onClick={() => {
                const next = state.teams.map((t, i) => (i === myTeamIdx ? { ...t, shieldActive: !t.shieldActive } : t));
                commitState({ ...state, teams: next });
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 font-bold"
              style={{
                background: state.teams[myTeamIdx]?.shieldActive ? '#10b981' : 'var(--bg-surface-2)',
                color: state.teams[myTeamIdx]?.shieldActive ? '#fff' : 'var(--text-primary)',
              }}
            >
              <Shield className="h-4 w-4" /> Khiên bảo vệ
            </button>
          </div>
        </div>
      )}

      {/* ROLE: AUDIENCE POLL */}
      {role === 'audience' && (
        <div className="tbs-card mx-auto max-w-xl space-y-4 p-5 text-xs">
          <h3 className="text-base font-bold">Bình chọn Trợ giúp Khán giả (Realtime)</h3>
          <div className="grid grid-cols-2 gap-2.5">
            {(['A', 'B', 'C', 'D'] as const).map((lt, idx) => {
              const pct = Math.round(((state.audienceVotes[idx] ?? 0) / totalVotes) * 100);
              return (
                <button
                  key={lt}
                  type="button"
                  onClick={() => handleAudienceVote(idx)}
                  className="rounded-xl p-3 text-left font-bold transition hover:opacity-90"
                  style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                >
                  <div className="flex justify-between">
                    <span>Chọn phương án {lt}</span>
                    <span style={{ color: 'var(--accent-primary)' }}>{pct}% ({state.audienceVotes[idx]})</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full" style={{ background: 'var(--bg-surface)' }}>
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: 'var(--accent-primary)' }} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ROLE: CLASS-WIDE BOSS RAID CO-OP (40+ STUDENTS) */}
      {role === 'boss-raid' && (
        <div className="grid gap-4 lg:grid-cols-5">
          <div className="tbs-card space-y-4 p-5 lg:col-span-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-500">
                  <Flame className="h-4 w-4" /> CHẾ ĐỘ MỚI · BOSS RAID CO-OP CẢ LỚP (40+ HS)
                </div>
                <h3 className="text-lg font-extrabold">{state.bossName}</h3>
              </div>
              <button
                type="button"
                onClick={() => commitState({ ...state, bossHp: state.bossMaxHp, raidLog: [] })}
                className="rounded-xl px-3 py-1.5 text-xs font-semibold"
                style={{ background: 'var(--bg-surface-2)' }}
              >
                Hồi sinh Boss
              </button>
            </div>

            {/* Boss Health Bar */}
            <div>
              <div className="flex justify-between text-xs font-bold">
                <span>HP Boss Toàn Lớp</span>
                <span className="tbs-mono text-rose-500">{state.bossHp.toLocaleString('vi-VN')} / {state.bossMaxHp.toLocaleString('vi-VN')} ({bossPct}%)</span>
              </div>
              <div className="mt-1.5 h-4 overflow-hidden rounded-full" style={{ background: 'var(--bg-surface-2)' }}>
                <div className="h-full rounded-full bg-gradient-to-r from-rose-600 to-amber-500 transition-all" style={{ width: `${bossPct}%` }} />
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold">Tên học sinh tham chiến:</span>
              <input
                value={raidStudentName}
                onChange={(e) => setRaidStudentName(e.target.value)}
                className="rounded-xl px-3 py-1.5 font-semibold"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              />
            </div>

            {state.bossHp <= 0 ? (
              <div className="rounded-2xl bg-emerald-500/15 p-5 text-center text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                🏆 CẢ LỚP ĐÃ HẠ GỤC {state.bossName.toUpperCase()}!
              </div>
            ) : activeQ ? (
              <div key={activeQ.id} className="space-y-3 rounded-2xl p-4" style={{ background: 'var(--bg-surface-2)' }}>
                <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  <span className="tbs-mono font-bold">{activeQ.id}</span>
                  <span>Khối {grade} · {activeQ.type === 'MC' ? 'Trắc nghiệm 4 chọn 1' : 'Trả lời ngắn'}</span>
                </div>
                <div className="text-sm font-medium"><MathText text={activeQ.stem} /></div>
                {activeQ.type === 'MC' ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {activeQ.options.slice(0, 4).map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleBossRaidHit(idx)}
                        className="rounded-xl p-2.5 text-left text-xs font-semibold transition hover:-translate-y-0.5"
                        style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
                      >
                        <strong className="mr-1.5" style={{ color: 'var(--accent-primary)' }}>{String.fromCharCode(65 + idx)}.</strong>
                        <MathText text={opt} />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      value={raidSaInput}
                      onChange={(e) => setRaidSaInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleBossRaidSaSubmit()}
                      placeholder="Nhập đáp số để tung đòn đánh Boss..."
                      className="tbs-mono flex-1 rounded-xl px-3 py-2 text-xs font-bold outline-none"
                      style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-strong)' }}
                    />
                    <button
                      type="button"
                      onClick={handleBossRaidSaSubmit}
                      className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
                    >
                      Tung đòn đánh!
                    </button>
                  </div>
                )}
                {raidFeedback && (
                  <div className="rounded-lg px-3 py-1.5 text-xs font-semibold" style={{ background: 'var(--bg-surface)', color: 'var(--accent-primary)' }}>
                    {raidFeedback}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl p-5 text-center text-xs" style={{ background: 'var(--bg-surface-2)', color: 'var(--text-muted)' }}>
                Đang nạp bộ câu hỏi Boss Raid Khối {grade}...
              </div>
            )}
          </div>

          <div className="tbs-card space-y-3 p-5 text-xs lg:col-span-2">
            <h4 className="flex items-center gap-1.5 text-sm font-bold">
              <Sparkles className="h-4 w-4 text-amber-500" /> Bảng Sát thương Trực tiếp (Live Feed)
            </h4>
            <div className="max-h-72 space-y-1.5 overflow-y-auto">
              {state.raidLog.length === 0 ? (
                <div className="py-8 text-center" style={{ color: 'var(--text-muted)' }}>
                  Trả lời đúng câu hỏi bên trái để tung đòn sát thương đầu tiên lên Boss!
                </div>
              ) : (
                state.raidLog.map((h) => (
                  <div key={h.id} className="flex items-center justify-between rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)' }}>
                    <span className="font-bold">⚔️ {h.studentName}</span>
                    <span className="tbs-mono font-extrabold text-rose-500">-{h.damage} HP</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
