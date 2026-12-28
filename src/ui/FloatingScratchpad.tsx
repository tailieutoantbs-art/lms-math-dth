import { useEffect, useRef, useState } from 'react';
import { Download, Eraser, Grid, PenTool, Trash2, X } from 'lucide-react';

interface FloatingScratchpadProps {
  open: boolean;
  onClose: () => void;
}

const PEN_COLORS = ['#0f172a', '#2563eb', '#dc2626', '#16a34a', '#f59e0b', '#ffffff'];

/**
 * Global Floating Scratchpad Overlay (ported & modernized from EDUMATH v4-unified).
 * Works over ANY zone (including Exam Room without triggering tab-switch violations!).
 */
export function FloatingScratchpad({ open, onClose }: FloatingScratchpadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [color, setColor] = useState('#2563eb');
  const [size, setSize] = useState(3);
  const [eraser, setEraser] = useState(false);
  const [boardMode, setBoardMode] = useState<'grid' | 'blank' | 'chalk'>('grid');
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);

  const paintBg = (ctx: CanvasRenderingContext2D, w: number, h: number, mode: 'grid' | 'blank' | 'chalk') => {
    ctx.fillStyle = mode === 'chalk' ? '#0f2922' : '#ffffff';
    ctx.fillRect(0, 0, w, h);
    if (mode === 'grid') {
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.1)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    }
  };

  useEffect(() => {
    if (!open) return;
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    paintBg(ctx, cv.width, cv.height, boardMode);
  }, [open, boardMode]);

  if (!open) return null;

  const getPt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = e.currentTarget.width / rect.width;
    const scaleY = e.currentTarget.height / rect.height;
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  };

  const handleClear = () => {
    const cv = canvasRef.current;
    const ctx = cv?.getContext('2d');
    if (cv && ctx) paintBg(ctx, cv.width, cv.height, boardMode);
  };

  const handleDownload = () => {
    const cv = canvasRef.current;
    if (!cv) return;
    const a = document.createElement('a');
    a.href = cv.toDataURL('image/png');
    a.download = `Bang_Nhap_TBS_${Date.now()}.png`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs">
      <div className="tbs-card flex w-full max-w-4xl flex-col overflow-hidden">
        <div
          className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
          style={{ background: 'var(--bg-surface-2)', borderBottom: '1px solid var(--border-subtle)' }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="tbs-display font-extrabold text-amber-600 dark:text-amber-400">
              ✏️ Bảng Nháp Vô Cực TBS (Không tính rời tab khi thi)
            </span>
            <div className="flex items-center gap-1">
              {PEN_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setEraser(false);
                    setColor(c);
                  }}
                  aria-label={`Màu bút ${c}`}
                  className="h-5 w-5 rounded-full border-2"
                  style={{
                    background: c,
                    borderColor: !eraser && color === c ? '#f59e0b' : 'rgba(148,163,184,0.6)',
                  }}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setEraser((v) => !v)}
              className={`tbs-pill-btn ${eraser ? 'is-active' : ''}`}
            >
              {eraser ? <Eraser className="h-3.5 w-3.5" /> : <PenTool className="h-3.5 w-3.5" />}
              {eraser ? 'Đang tẩy' : 'Bút vẽ'}
            </button>
            <input
              type="range"
              min={1}
              max={12}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              aria-label="Độ dày nét bút"
              className="w-20"
            />
            <button
              type="button"
              onClick={() => setBoardMode((m) => (m === 'grid' ? 'chalk' : m === 'chalk' ? 'blank' : 'grid'))}
              className="tbs-pill-btn"
            >
              <Grid className="h-3.5 w-3.5" />
              {boardMode === 'grid' ? 'Ô ly' : boardMode === 'chalk' ? 'Bảng xanh' : 'Trắng'}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button type="button" onClick={handleClear} className="tbs-pill-btn">
              <Trash2 className="h-3.5 w-3.5" /> Xóa sạch
            </button>
            <button type="button" onClick={handleDownload} className="tbs-pill-btn">
              <Download className="h-3.5 w-3.5" /> Tải ảnh
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bảng nháp"
              className="rounded-lg bg-rose-500/15 p-1.5 text-rose-500 hover:bg-rose-500 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="bg-slate-900/10 p-2">
          <canvas
            ref={canvasRef}
            width={920}
            height={480}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drawingRef.current = true;
              lastPtRef.current = getPt(e);
            }}
            onPointerMove={(e) => {
              if (!drawingRef.current || !lastPtRef.current) return;
              const cv = canvasRef.current;
              const ctx = cv?.getContext('2d');
              if (!cv || !ctx) return;
              const pt = getPt(e);
              ctx.strokeStyle = eraser ? (boardMode === 'chalk' ? '#0f2922' : '#ffffff') : color;
              ctx.lineWidth = eraser ? size * 4 : size;
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.beginPath();
              ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
              ctx.lineTo(pt.x, pt.y);
              ctx.stroke();
              lastPtRef.current = pt;
            }}
            onPointerUp={() => {
              drawingRef.current = false;
              lastPtRef.current = null;
            }}
            className="w-full cursor-crosshair touch-none rounded-xl border border-slate-300 dark:border-slate-700"
          />
        </div>
      </div>
    </div>
  );
}
