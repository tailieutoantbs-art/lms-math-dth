import { useEffect, useRef, useState, type PointerEvent } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dices,
  Eraser,
  Eye,
  EyeOff,
  Highlighter,
  Maximize2,
  Pen,
  Radio,
  RotateCcw,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { expandVietnameseMathMacros, type ParsedExQuestion } from '@core/authoring/exTestParser';
import { MathText } from '@ui/MathText';

/**
 * TBS Math Universe — Presentation Pro & 3 Classroom Teaching Modes
 * Unifies `CHAM DIEM WEB` Presentation Pro (3 board themes, normalized HTML5 Canvas Whiteboard,
 * Pen/Highlighter/Eraser/Red Laser, per-question Undo, Web Audio Timer, keyboard shortcuts)
 * + NEW Random Student Picker (Bánh xe gọi tên HS trong lớp).
 */

interface PresentationPanelProps {
  examTitle: string;
  questions: ParsedExQuestion[];
  studentNames: string[];
}

type BoardTheme = 'light' | 'blackboard' | 'greenboard';
type DrawTool = 'none' | 'pen' | 'highlighter' | 'eraser' | 'laser';
type ClassroomMode = 'presentation' | 'lecture' | 'practice';

interface Stroke {
  tool: 'pen' | 'highlighter';
  color: string;
  width: number;
  points: Array<{ x: number; y: number }>; // normalized 0..1
}

const PEN_COLORS = ['#ef4444', '#2563eb', '#10b981', '#f59e0b', '#ffffff', '#0f172a'];

function playTimerChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(523.25, ctx.currentTime + 0.35);
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // ignore audio restrictions
  }
}

export function PresentationPanel({ examTitle, questions, studentNames }: PresentationPanelProps) {
  const [mode, setMode] = useState<ClassroomMode>('presentation');
  const [idx, setIdx] = useState(0);
  const [boardTheme, setBoardTheme] = useState<BoardTheme>('greenboard');
  const [scale, setScale] = useState(1.15);
  const [showSolution, setShowSolution] = useState(false);

  // Whiteboard state per question index
  const [tool, setTool] = useState<DrawTool>('pen');
  const [penColor, setPenColor] = useState('#f59e0b');
  const [penWidth, setPenWidth] = useState(3);
  const [strokesByQ, setStrokesByQ] = useState<Record<number, Stroke[]>>({});
  const [laserPos, setLaserPos] = useState<{ x: number; y: number } | null>(null);
  const drawingRef = useRef<Stroke | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  // Timer state
  const [timerPresetSec, setTimerPresetSec] = useState(90);
  const [timerSec, setTimerSec] = useState(90);
  const [timerRunning, setTimerRunning] = useState(false);

  // Random Student Picker
  const [pickedStudent, setPickedStudent] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);

  // Practice quick-check selection
  const [practiceChoice, setPracticeChoice] = useState<string | null>(null);

  const currentQ = questions[idx] ?? null;

  useEffect(() => {
    setIdx((prev) => (questions.length === 0 ? 0 : Math.min(prev, questions.length - 1)));
  }, [questions.length]);

  useEffect(() => {
    setPracticeChoice(null);
  }, [idx]);

  // Countdown timer
  useEffect(() => {
    if (!timerRunning) return;
    const t = window.setInterval(() => {
      setTimerSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playTimerChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [timerRunning]);

  // Keyboard shortcuts for Presentation Pro
  useEffect(() => {
    if (mode !== 'presentation') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if (e.key === 'ArrowRight') setIdx((p) => Math.min(questions.length - 1, p + 1));
      else if (e.key === 'ArrowLeft') setIdx((p) => Math.max(0, p - 1));
      else if (k === 'p') setTool('pen');
      else if (k === 'h') setTool('highlighter');
      else if (k === 'e') setTool('eraser');
      else if (k === 'l') setTool('laser');
      else if (k === 's') setShowSolution((v) => !v);
      else if (k === ' ') {
        e.preventDefault();
        setTimerRunning((r) => !r);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, questions.length]);

  // Repaint Canvas Whiteboard whenever strokes or question change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      canvas.width = rect.width;
      canvas.height = rect.height;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const strokes = strokesByQ[idx] ?? [];
    for (const s of strokes) {
      if (s.points.length < 2) continue;
      ctx.save();
      ctx.beginPath();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.tool === 'highlighter' ? s.width * 5 : s.width;
      ctx.globalAlpha = s.tool === 'highlighter' ? 0.32 : 1;
      ctx.moveTo(s.points[0]!.x * canvas.width, s.points[0]!.y * canvas.height);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i]!.x * canvas.width, s.points[i]!.y * canvas.height);
      }
      ctx.stroke();
      ctx.restore();
    }
  }, [strokesByQ, idx, boardTheme, scale, showSolution]);

  const getNormPos = (e: PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / Math.max(1, rect.width),
      y: (e.clientY - rect.top) / Math.max(1, rect.height),
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (tool === 'none') return;
    const pt = getNormPos(e);
    if (tool === 'laser') {
      setLaserPos(pt);
      return;
    }
    if (tool === 'eraser') {
      // Erase strokes passing near click point
      setStrokesByQ((prev) => ({
        ...prev,
        [idx]: (prev[idx] ?? []).filter(
          (st) => !st.points.some((p) => Math.hypot(p.x - pt.x, p.y - pt.y) < 0.03)
        ),
      }));
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const stroke: Stroke = {
      tool,
      color: penColor,
      width: penWidth,
      points: [pt],
    };
    drawingRef.current = stroke;
    setStrokesByQ((prev) => ({ ...prev, [idx]: [...(prev[idx] ?? []), stroke] }));
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const pt = getNormPos(e);
    if (tool === 'laser') {
      setLaserPos(pt);
      return;
    }
    if (!drawingRef.current) return;
    drawingRef.current.points.push(pt);
    setStrokesByQ((prev) => {
      const list = prev[idx] ?? [];
      return { ...prev, [idx]: [...list.slice(0, -1), { ...drawingRef.current!, points: [...drawingRef.current!.points] }] };
    });
  };

  const handlePointerUp = () => {
    drawingRef.current = null;
    if (tool === 'laser') setLaserPos(null);
  };

  const handleSpinStudent = () => {
    const pool =
      studentNames.length > 0
        ? studentNames
        : ['Nguyễn Minh Anh', 'Trần Gia Bảo', 'Lê Ngọc Hân', 'Phạm Quốc Huy', 'Võ Khánh Linh', 'Đặng Tuấn Kiệt'];
    setSpinning(true);
    let ticks = 0;
    const iv = window.setInterval(() => {
      setPickedStudent(pool[Math.floor(Math.random() * pool.length)]!);
      ticks++;
      if (ticks >= 14) {
        window.clearInterval(iv);
        setSpinning(false);
        playTimerChime();
      }
    }, 85);
  };

  const boardStyle =
    boardTheme === 'blackboard'
      ? { background: '#0b1120', color: '#f8fafc', borderColor: '#334155' }
      : boardTheme === 'greenboard'
        ? { background: '#0f3d2e', color: '#f8fafc', borderColor: '#1e6b52' }
        : { background: '#ffffff', color: '#0f172a', borderColor: '#cbd5e1' };

  return (
    <div className="space-y-4">
      {/* Mode Switcher & Controls */}
      <div className="tbs-card flex flex-wrap items-center justify-between gap-2 p-3.5 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'presentation', label: 'Trình chiếu Pro (Bảng + Laser)' },
              { id: 'lecture', label: 'Chế độ Bài giảng (Toàn đề)' },
              { id: 'practice', label: 'Luyện tập nhanh tại lớp' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className="rounded-xl px-3 py-1.5 font-semibold"
              style={{
                background: mode === m.id ? 'var(--accent-primary)' : 'var(--bg-surface-2)',
                color: mode === m.id ? '#fff' : 'var(--text-secondary)',
              }}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={spinning}
            onClick={handleSpinStudent}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 font-bold text-slate-950 hover:bg-amber-400"
          >
            <Dices className={`h-3.5 w-3.5 ${spinning ? 'animate-spin' : ''}`} />
            Gọi tên HS ngẫu nhiên
          </button>
          {pickedStudent && (
            <span className="rounded-xl bg-amber-500/15 px-3 py-1.5 font-bold text-amber-600 dark:text-amber-400">
              🎯 Mời bạn: {pickedStudent}
            </span>
          )}
        </div>
      </div>

      {/* MODE 1: PRESENTATION PRO + WHITEBOARD */}
      {mode === 'presentation' && currentQ && (
        <div ref={stageRef} className="space-y-3">
          {/* Toolbar */}
          <div className="tbs-card flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['light', 'blackboard', 'greenboard'] as const).map((bt) => (
                <button
                  key={bt}
                  type="button"
                  onClick={() => setBoardTheme(bt)}
                  className="rounded-lg px-2.5 py-1 font-semibold"
                  style={{
                    background: boardTheme === bt ? 'var(--accent-primary)' : 'var(--bg-surface-2)',
                    color: boardTheme === bt ? '#fff' : 'var(--text-secondary)',
                  }}
                >
                  {bt === 'light' ? '☀️ Sáng' : bt === 'blackboard' ? '🖤 Bảng đen' : '🟩 Bảng xanh'}
                </button>
              ))}

              <span className="mx-1 h-4 w-px" style={{ background: 'var(--border-subtle)' }} />

              {(
                [
                  { id: 'pen', label: 'Bút (P)', Icon: Pen },
                  { id: 'highlighter', label: 'Dạ quang (H)', Icon: Highlighter },
                  { id: 'eraser', label: 'Tẩy (E)', Icon: Eraser },
                  { id: 'laser', label: 'Laser (L)', Icon: Radio },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTool((t) => (t === id ? 'none' : id))}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold"
                  style={{
                    background: tool === id ? 'var(--accent-soft)' : 'var(--bg-surface-2)',
                    color: tool === id ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    border: tool === id ? '1px solid var(--accent-primary)' : '1px solid transparent',
                  }}
                >
                  <Icon className="h-3.5 w-3.5" /> {label}
                </button>
              ))}

              <div className="flex items-center gap-1 pl-1">
                {PEN_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setPenColor(c)}
                    className="h-5 w-5 rounded-full border-2"
                    style={{ background: c, borderColor: penColor === c ? '#38bdf8' : '#64748b' }}
                    aria-label={`Chọn màu ${c}`}
                  />
                ))}
                <select
                  value={penWidth}
                  onChange={(e) => setPenWidth(Number(e.target.value))}
                  className="ml-1 rounded-lg px-1.5 py-0.5 text-[11px]"
                  style={{ background: 'var(--bg-surface-2)' }}
                >
                  <option value={2}>Mảnh</option>
                  <option value={3}>Vừa</option>
                  <option value={6}>Đậm</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setStrokesByQ((prev) => ({ ...prev, [idx]: (prev[idx] ?? []).slice(0, -1) }))
                }
                className="rounded-lg p-1.5"
                style={{ background: 'var(--bg-surface-2)' }}
                title="Hoàn tác nét vẽ"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setStrokesByQ((prev) => ({ ...prev, [idx]: [] }))}
                className="rounded-lg p-1.5 text-rose-500"
                style={{ background: 'var(--bg-surface-2)' }}
                title="Xóa bảng câu này"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => setScale((s) => Math.max(0.85, +(s - 0.1).toFixed(2)))} className="rounded-lg p-1.5" style={{ background: 'var(--bg-surface-2)' }} aria-label="Thu nhỏ"><ZoomOut className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => setScale((s) => Math.min(2.0, +(s + 0.1).toFixed(2)))} className="rounded-lg p-1.5" style={{ background: 'var(--bg-surface-2)' }} aria-label="Phóng to"><ZoomIn className="h-3.5 w-3.5" /></button>

              {/* Countdown Timer */}
              <button
                type="button"
                onClick={() => {
                  if (timerSec === 0) setTimerSec(timerPresetSec);
                  setTimerRunning((r) => !r);
                }}
                className="tbs-mono inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-bold"
                style={{
                  background: timerRunning ? 'rgba(239,68,68,0.18)' : 'var(--accent-soft)',
                  color: timerRunning ? '#ef4444' : 'var(--accent-primary)',
                }}
              >
                <Clock className="h-3.5 w-3.5" />
                {Math.floor(timerSec / 60)}:{String(timerSec % 60).padStart(2, '0')}
              </button>
              <select
                value={timerPresetSec}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setTimerPresetSec(v);
                  setTimerSec(v);
                  setTimerRunning(false);
                }}
                className="rounded-lg px-1.5 py-1 text-[11px]"
                style={{ background: 'var(--bg-surface-2)' }}
              >
                <option value={30}>0:30</option>
                <option value={60}>1:00</option>
                <option value={90}>1:30</option>
                <option value={180}>3:00</option>
                <option value={300}>5:00</option>
              </select>

              <button
                type="button"
                onClick={() => stageRef.current?.requestFullscreen?.().catch(() => {})}
                className="rounded-lg p-1.5"
                style={{ background: 'var(--bg-surface-2)' }}
                title="Toàn màn hình"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive Stage + Canvas Overlay */}
          <div
            className="relative min-h-[460px] overflow-hidden rounded-2xl border-2 p-6 md:p-8 shadow-lg"
            style={boardStyle}
          >
            <div style={{ fontSize: `${scale}rem`, lineHeight: 1.65 }}>
              <div className="mb-3 flex items-center justify-between text-xs opacity-80">
                <span className="font-bold uppercase tracking-wide">
                  {examTitle} · Câu {idx + 1} / {questions.length} ({currentQ.kind})
                </span>
                <span>Phím tắt: ←/→ chuyển câu · P Bút · H Dạ quang · E Tẩy · L Laser · S Lời giải · Space Đồng hồ</span>
              </div>

              <div className="font-medium">
                <MathText text={expandVietnameseMathMacros(currentQ.stem)} />
              </div>

              {currentQ.choices.length > 0 && (
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {currentQ.choices.map((c) => {
                    const reveal = showSolution && c.isTrue;
                    return (
                      <div
                        key={c.label}
                        className="rounded-xl border px-4 py-3"
                        style={{
                          borderColor: reveal ? '#10b981' : 'rgba(148,163,184,0.35)',
                          background: reveal ? 'rgba(16,185,129,0.22)' : 'rgba(255,255,255,0.06)',
                        }}
                      >
                        <strong className="mr-2">{c.label}{currentQ.kind === 'TF' ? ')' : '.'}</strong>
                        <MathText text={expandVietnameseMathMacros(c.text)} />
                      </div>
                    );
                  })}
                </div>
              )}

              {showSolution && (
                <div
                  className="mt-5 rounded-xl border-l-4 p-4 text-sm"
                  style={{ borderColor: '#f59e0b', background: 'rgba(245,158,11,0.14)' }}
                >
                  <div className="mb-1 font-bold">
                    Đáp án &amp; Lời giải {currentQ.kind === 'SA' ? `(${currentQ.shortAns})` : ''}:
                  </div>
                  <MathText
                    text={expandVietnameseMathMacros(
                      (currentQ.solution || 'Đang cập nhật lời giải.').replace(/\\begin\{itemchoice\}|\\end\{itemchoice\}/g, '').replace(/\\itemch/g, '\n• ')
                    )}
                  />
                </div>
              )}
            </div>

            {/* Normalized Canvas Whiteboard Overlay */}
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className="absolute inset-0 h-full w-full touch-none"
              style={{
                pointerEvents: tool === 'none' ? 'none' : 'auto',
                cursor: tool === 'laser' ? 'none' : tool === 'none' ? 'default' : 'crosshair',
              }}
            />

            {/* Red Laser Pointer Dot */}
            {tool === 'laser' && laserPos && (
              <div
                className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-500 shadow-[0_0_18px_6px_rgba(239,68,68,0.85)]"
                style={{ left: `${laserPos.x * 100}%`, top: `${laserPos.y * 100}%` }}
              />
            )}
          </div>

          {/* Bottom Prev/Next Navigation */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => setIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-40"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
            >
              <ChevronLeft className="h-4 w-4" /> Câu trước
            </button>

            <button
              type="button"
              onClick={() => setShowSolution((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
              style={{ background: 'var(--accent-primary)' }}
            >
              {showSolution ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {showSolution ? 'Ẩn lời giải (S)' : 'Hiện đáp án & lời giải (S)'}
            </button>

            <button
              type="button"
              disabled={idx >= questions.length - 1}
              onClick={() => setIdx((i) => Math.min(questions.length - 1, i + 1))}
              className="inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-40"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
            >
              Câu tiếp <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* MODE 2: LECTURE (ALL QUESTIONS) */}
      {mode === 'lecture' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowSolution((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
              style={{ background: 'var(--accent-primary)' }}
            >
              <BookOpen className="h-3.5 w-3.5" />
              {showSolution ? 'Ẩn tất cả lời giải' : 'Mở tất cả lời giải'}
            </button>
          </div>
          {questions.map((q) => (
            <div key={q.index} className="tbs-card p-4 text-sm">
              <div className="font-bold" style={{ color: 'var(--accent-primary)' }}>Câu {q.index}.</div>
              <div className="mt-1"><MathText text={expandVietnameseMathMacros(q.stem)} /></div>
              {q.choices.length > 0 && (
                <div className="mt-2 grid gap-1.5 sm:grid-cols-2 text-xs">
                  {q.choices.map((c) => (
                    <div key={c.label} className="rounded-lg px-3 py-1.5" style={{ background: showSolution && c.isTrue ? 'rgba(16,185,129,0.16)' : 'var(--bg-surface-2)' }}>
                      <strong>{c.label}.</strong> <MathText text={expandVietnameseMathMacros(c.text)} />
                    </div>
                  ))}
                </div>
              )}
              {showSolution && q.solution && (
                <div className="mt-2.5 rounded-lg p-3 text-xs" style={{ background: 'var(--bg-surface-2)', borderLeft: '3px solid var(--accent-primary)' }}>
                  <MathText text={expandVietnameseMathMacros(q.solution)} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* MODE 3: QUICK PRACTICE */}
      {mode === 'practice' && currentQ && (
        <div className="tbs-card mx-auto max-w-2xl space-y-4 p-6">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold" style={{ color: 'var(--accent-primary)' }}>
              Luyện tập nhanh · Câu {idx + 1} / {questions.length}
            </span>
            <div className="flex gap-1.5">
              <button type="button" disabled={idx === 0} onClick={() => setIdx((i) => i - 1)} className="rounded-lg px-2.5 py-1 disabled:opacity-40" style={{ background: 'var(--bg-surface-2)' }}>Trước</button>
              <button type="button" disabled={idx >= questions.length - 1} onClick={() => setIdx((i) => i + 1)} className="rounded-lg px-2.5 py-1 disabled:opacity-40" style={{ background: 'var(--bg-surface-2)' }}>Sau</button>
            </div>
          </div>

          <div className="text-base leading-relaxed">
            <MathText text={expandVietnameseMathMacros(currentQ.stem)} />
          </div>

          {currentQ.kind === 'MC' && (
            <div className="grid gap-2 sm:grid-cols-2">
              {currentQ.choices.map((c) => {
                const picked = practiceChoice === c.label;
                const bg =
                  practiceChoice === null
                    ? 'var(--bg-surface-2)'
                    : c.isTrue
                      ? 'rgba(16,185,129,0.18)'
                      : picked
                        ? 'rgba(239,68,68,0.18)'
                        : 'var(--bg-surface-2)';
                return (
                  <button
                    key={c.label}
                    type="button"
                    onClick={() => setPracticeChoice(c.label)}
                    className="rounded-xl p-3 text-left text-xs font-medium"
                    style={{ background: bg, border: '1px solid var(--border-subtle)' }}
                  >
                    <strong className="mr-1.5">{c.label}.</strong>
                    <MathText text={expandVietnameseMathMacros(c.text)} />
                  </button>
                );
              })}
            </div>
          )}

          {practiceChoice !== null && currentQ.solution && (
            <div className="rounded-xl p-3.5 text-xs" style={{ background: 'var(--bg-surface-2)', borderLeft: '3px solid var(--accent-primary)' }}>
              <MathText text={expandVietnameseMathMacros(currentQ.solution)} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
