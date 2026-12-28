import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, RotateCcw, Send } from 'lucide-react';
import {
  OXYZ_PRESETS,
  computeOxyzAnalytics,
  exportOxyzToLatexSnippet,
  mountOxyzLabViewport,
  type OxyzPresetId,
  type OxyzSceneConfig,
  type OxyzViewportHandle,
} from '@core/community/oxyzLabEngine';

interface OxyzLab3DPanelProps {
  onSendLatexToAuthoring: (title: string, tex: string) => void;
}

export function OxyzLab3DPanel({ onSendLatexToAuthoring }: OxyzLab3DPanelProps) {
  const [config, setConfig] = useState<OxyzSceneConfig>(() => OXYZ_PRESETS['sphere-plane'].config);
  const [autoRotate, setAutoRotate] = useState(true);
  const [copied, setCopied] = useState(false);

  const hostRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<OxyzViewportHandle | null>(null);

  const stats = useMemo(() => computeOxyzAnalytics(config), [config]);

  useEffect(() => {
    if (!hostRef.current) return;
    const h = mountOxyzLabViewport(hostRef.current, config);
    h.setAutoRotate(autoRotate);
    handleRef.current = h;
    return () => {
      h.dispose();
      handleRef.current = null;
    };
  }, [config]);

  useEffect(() => {
    handleRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  const applyPreset = (id: OxyzPresetId) => {
    setConfig({ ...OXYZ_PRESETS[id].config });
  };

  const latexSnippet = useMemo(() => exportOxyzToLatexSnippet(config, stats), [config, stats]);

  return (
    <div className="space-y-4 text-xs">
      {/* Preset Strip */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {(Object.keys(OXYZ_PRESETS) as OxyzPresetId[]).map((id) => {
          const p = OXYZ_PRESETS[id];
          const active = config.presetId === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => applyPreset(id)}
              className="tbs-card p-3 text-left transition"
              style={{
                borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                background: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
              }}
            >
              <div className="font-bold">{p.label}</div>
              <div className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>{p.desc}</div>
            </button>
          );
        })}
      </div>

      {/* Main 3D Viewport + Analytic Controls */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="tbs-card space-y-3 p-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold">Phòng Lab Không gian 3D Oxyz (Kéo chuột để xoay · Cuộn để Zoom)</span>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1 font-semibold">
                <input type="checkbox" checked={autoRotate} onChange={(e) => setAutoRotate(e.target.checked)} />
                Tự xoay
              </label>
              <button
                type="button"
                onClick={() => handleRef.current?.resetCamera()}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold"
                style={{ background: 'var(--bg-surface-2)' }}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Góc nhìn gốc
              </button>
            </div>
          </div>

          <div ref={hostRef} className="h-[380px] w-full overflow-hidden rounded-xl border border-slate-700/60" />

          {/* Live Analytic Geometry Dashboard */}
          <div className="grid gap-2 sm:grid-cols-3">
            <div className="rounded-xl p-2.5" style={{ background: 'var(--bg-surface-2)' }}>
              <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Khoảng cách d(M, (P))</div>
              <div className="tbs-mono text-base font-extrabold text-rose-500">{stats.distMToPlane.toFixed(3)}</div>
            </div>
            <div className="rounded-xl p-2.5" style={{ background: 'var(--bg-surface-2)' }}>
              <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Độ dài AB &amp; Góc (AB, (P))</div>
              <div className="tbs-mono text-base font-extrabold text-emerald-500">
                {stats.distanceAB.toFixed(2)} · {stats.angleLinePlaneDeg.toFixed(1)}°
              </div>
            </div>
            <div className="rounded-xl p-2.5" style={{ background: 'var(--bg-surface-2)' }}>
              <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Giao Mặt cầu (S) &amp; (P)</div>
              <div className="tbs-mono text-sm font-extrabold text-amber-500">
                {stats.spherePlaneRelation === 'cut'
                  ? `Cắt: r = ${stats.intersectionRadius?.toFixed(2)}`
                  : stats.spherePlaneRelation === 'tangent'
                    ? 'Tiếp xúc (r = 0)'
                    : 'Không cắt nhau'}
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Oxyz Coordinate Controls */}
        <div className="tbs-card space-y-3.5 p-4 lg:col-span-5">
          <h3 className="text-sm font-bold">Tham số Hình học Không gian Oxyz</h3>

          <div className="flex flex-wrap gap-3">
            <label className="flex items-center gap-1.5 font-semibold">
              <input type="checkbox" checked={config.showPlane} onChange={(e) => setConfig({ ...config, showPlane: e.target.checked })} />
              Mặt phẳng (P)
            </label>
            <label className="flex items-center gap-1.5 font-semibold">
              <input type="checkbox" checked={config.showSphere} onChange={(e) => setConfig({ ...config, showSphere: e.target.checked })} />
              Mặt cầu (S)
            </label>
            <label className="flex items-center gap-1.5 font-semibold">
              <input type="checkbox" checked={config.showPyramid} onChange={(e) => setConfig({ ...config, showPyramid: e.target.checked })} />
              Chóp S.ABCD
            </label>
          </div>

          {/* Point M */}
          <div className="space-y-1.5 rounded-xl p-3" style={{ background: 'var(--bg-surface-2)' }}>
            <div className="font-bold text-amber-500">Điểm M(x; y; z)</div>
            <div className="grid grid-cols-3 gap-2">
              {(['x', 'y', 'z'] as const).map((axis) => (
                <label key={axis}>
                  {axis.toUpperCase()}
                  <input
                    type="number"
                    step={0.5}
                    value={config.pointM[axis]}
                    onChange={(e) =>
                      setConfig({ ...config, pointM: { ...config.pointM, [axis]: Number(e.target.value) } })
                    }
                    className="mt-0.5 w-full rounded-lg px-2 py-1"
                    style={{ background: 'var(--bg-surface)' }}
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Plane (P) */}
          <div className="space-y-1.5 rounded-xl p-3" style={{ background: 'var(--bg-surface-2)' }}>
            <div className="font-bold text-sky-500">Mặt phẳng (P): ax + by + cz + d = 0</div>
            <div className="grid grid-cols-4 gap-2">
              {(['a', 'b', 'c', 'd'] as const).map((coef) => (
                <label key={coef}>
                  {coef}
                  <input
                    type="number"
                    step={0.5}
                    value={config.plane[coef]}
                    onChange={(e) =>
                      setConfig({ ...config, plane: { ...config.plane, [coef]: Number(e.target.value) } })
                    }
                    className="mt-0.5 w-full rounded-lg px-2 py-1"
                    style={{ background: 'var(--bg-surface)' }}
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Sphere (S) */}
          <div className="space-y-1.5 rounded-xl p-3" style={{ background: 'var(--bg-surface-2)' }}>
            <div className="font-bold text-purple-400">Mặt cầu (S) — Bán kính R = {config.sphere.radius}</div>
            <input
              type="range"
              min={0.5}
              max={4}
              step={0.25}
              value={config.sphere.radius}
              onChange={(e) =>
                setConfig({ ...config, sphere: { ...config.sphere, radius: Number(e.target.value) } })
              }
              className="w-full"
            />
          </div>

          {/* Export to LaTeX / Zone 1 */}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(latexSnippet);
                setCopied(true);
                setTimeout(() => setCopied(false), 2500);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 font-semibold"
              style={{ background: 'var(--bg-surface-2)' }}
            >
              <Copy className="h-3.5 w-3.5" /> {copied ? 'Đã copy LaTeX!' : 'Copy bài toán LaTeX'}
            </button>
            <button
              type="button"
              onClick={() => onSendLatexToAuthoring('Bai_Toan_Oxyz_Lab3D.tex', latexSnippet)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-bold text-white"
              style={{ background: 'var(--accent-primary)' }}
            >
              <Send className="h-3.5 w-3.5" /> Đưa sang Xưởng Soạn đề
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
