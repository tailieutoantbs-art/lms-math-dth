import { useMemo, useState } from 'react';
import { BarChart3, Box, Copy, LineChart, PlusCircle } from 'lucide-react';
import {
  analyzeFunctionForBbt,
  computeGroupedStats,
  render3DGeometryFigure,
  type GroupedStatClass,
  type Solid3DPreset,
} from '@core/authoring/figuresEngine';

interface FiguresPanelProps {
  onInsertLatex: (code: string) => void;
}

type FigTab = 'bbt' | 'solid3d' | 'stats';

const BBT_PRESETS = [
  { label: 'Bậc 3 chuẩn', expr: 'x^3 - 3*x' },
  { label: 'Trùng phương', expr: 'x^4 - 2*x^2' },
  { label: 'Phân thức (2x-1)/(x+1)', expr: '(2*x - 1)/(x + 1)' },
  { label: 'Tiệm cận xiên', expr: '(x^2 - 2*x + 2)/(x - 1)' },
  { label: 'Parabol', expr: 'x^2 - 2*x - 3' },
  { label: 'Lượng giác sin(x)', expr: '2*sin(x)' },
];

const SOLID_PRESETS: Array<{ id: Solid3DPreset; label: string }> = [
  { id: 'pyramid-quad', label: 'Chóp S.ABCD' },
  { id: 'pyramid-tri', label: 'Chóp S.ABC' },
  { id: 'prism-tri', label: "Lăng trụ ABC.A'B'C'" },
  { id: 'cube', label: 'Lập phương' },
  { id: 'cone', label: 'Hình nón' },
  { id: 'cylinder', label: 'Hình trụ' },
  { id: 'oxyz', label: 'Hệ trục Oxyz' },
];

export function FiguresPanel({ onInsertLatex }: FiguresPanelProps) {
  const [tab, setTab] = useState<FigTab>('bbt');

  // BBT state
  const [expr, setExpr] = useState('x^3 - 3*x');
  const [xMin, setXMin] = useState(-4);
  const [xMax, setXMax] = useState(4);

  // 3D state
  const [solid, setSolid] = useState<Solid3DPreset>('pyramid-quad');
  const [yaw, setYaw] = useState(28);
  const [pitch, setPitch] = useState(20);

  // Grouped stats state
  const [statRows, setStatRows] = useState<GroupedStatClass[]>([
    { left: 0, right: 2, freq: 3 },
    { left: 2, right: 4, freq: 8 },
    { left: 4, right: 6, freq: 15 },
    { left: 6, right: 8, freq: 10 },
    { left: 8, right: 10, freq: 4 },
  ]);

  const bbt = useMemo(() => analyzeFunctionForBbt(expr, xMin, xMax), [expr, xMin, xMax]);
  const solid3d = useMemo(() => render3DGeometryFigure(solid, yaw, pitch), [solid, yaw, pitch]);
  const stats = useMemo(() => computeGroupedStats(statRows), [statRows]);

  return (
    <div className="space-y-4">
      <div className="tbs-card flex flex-wrap items-center gap-2 p-3.5">
        {(
          [
            { id: 'bbt', label: 'Bảng biến thiên & Đồ thị f(x)', Icon: LineChart },
            { id: 'solid3d', label: 'Dựng hình 3D tham số & Oxyz', Icon: Box },
            { id: 'stats', label: 'Thống kê Mẫu ghép nhóm (GDPT 2018)', Icon: BarChart3 },
          ] as const
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition"
            style={{
              background: tab === id ? 'var(--accent-primary)' : 'var(--bg-surface-2)',
              color: tab === id ? '#ffffff' : 'var(--text-secondary)',
            }}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* SUB-TAB 1: BBT & Graph */}
      {tab === 'bbt' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="tbs-card space-y-4 p-5">
            <div className="flex flex-wrap gap-1.5">
              {BBT_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setExpr(p.expr)}
                  className="rounded-lg px-2.5 py-1 text-xs font-semibold"
                  style={{
                    background: expr === p.expr ? 'var(--accent-soft)' : 'var(--bg-surface-2)',
                    color: expr === p.expr ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="grid gap-2 sm:grid-cols-4 text-xs">
              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold">Biểu thức y = f(x)</label>
                <input
                  value={expr}
                  onChange={(e) => setExpr(e.target.value)}
                  className="tbs-mono w-full rounded-xl px-3 py-2"
                  style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">xMin</label>
                <input
                  type="number"
                  value={xMin}
                  onChange={(e) => setXMin(Number(e.target.value) || -4)}
                  className="w-full rounded-xl px-3 py-2"
                  style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">xMax</label>
                <input
                  type="number"
                  value={xMax}
                  onChange={(e) => setXMax(Number(e.target.value) || 4)}
                  className="w-full rounded-xl px-3 py-2"
                  style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-xs font-bold">Bảng biến thiên chuẩn sách giáo khoa (SVG)</div>
              <div dangerouslySetInnerHTML={{ __html: bbt.svgTable }} />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onInsertLatex(`\n${bbt.tkzTabLatex}\n`)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
                style={{ background: 'var(--accent-primary)' }}
              >
                <PlusCircle className="h-3.5 w-3.5" /> Chèn tkz-tab vào Soạn đề
              </button>
              <button
                type="button"
                onClick={() => void navigator.clipboard.writeText(bbt.tkzTabLatex)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
                style={{ background: 'var(--bg-surface-2)' }}
              >
                <Copy className="h-3.5 w-3.5" /> Copy mã tkz-tab
              </button>
            </div>
          </div>

          <div className="tbs-card space-y-4 p-5">
            <div className="text-xs font-bold">Đồ thị hàm số y = {expr}</div>
            <div dangerouslySetInnerHTML={{ __html: bbt.svgGraph }} />
            <pre
              className="tbs-mono max-h-48 overflow-auto rounded-xl p-3 text-[11px]"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            >
              {bbt.tkzTabLatex}
            </pre>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: 3D Solids */}
      {tab === 'solid3d' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="tbs-card space-y-4 p-5">
            <div className="flex flex-wrap gap-1.5">
              {SOLID_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSolid(p.id)}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                  style={{
                    background: solid === p.id ? 'var(--accent-primary)' : 'var(--bg-surface-2)',
                    color: solid === p.id ? '#fff' : 'var(--text-secondary)',
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div>
                <label className="mb-1 flex justify-between font-semibold">
                  <span>Góc xoay ngang (Yaw)</span>
                  <span className="tbs-mono">{yaw}°</span>
                </label>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={yaw}
                  onChange={(e) => setYaw(Number(e.target.value))}
                  className="w-full"
                />
              </div>
              <div>
                <label className="mb-1 flex justify-between font-semibold">
                  <span>Góc nghiêng (Pitch)</span>
                  <span className="tbs-mono">{pitch}°</span>
                </label>
                <input
                  type="range"
                  min={-60}
                  max={75}
                  value={pitch}
                  onChange={(e) => setPitch(Number(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>

            <div className="text-sm font-bold">{solid3d.title}</div>
            <div dangerouslySetInnerHTML={{ __html: solid3d.svg }} />
          </div>

          <div className="tbs-card space-y-3 p-5">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold">Mã TikZ tự động (khớp đúng góc xoay 3D hiện tại)</div>
              <button
                type="button"
                onClick={() => onInsertLatex(`\n${solid3d.tikz}\n`)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
                style={{ background: 'var(--accent-primary)' }}
              >
                <PlusCircle className="h-3.5 w-3.5" /> Chèn vào Soạn đề
              </button>
            </div>
            <pre
              className="tbs-mono max-h-96 overflow-auto rounded-xl p-3.5 text-xs leading-relaxed"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            >
              {solid3d.tikz}
            </pre>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: Grouped Statistics */}
      {tab === 'stats' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="tbs-card space-y-3 p-5 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Nhập bảng tần số mẫu số liệu ghép nhóm</h3>
              <button
                type="button"
                onClick={() => {
                  const last = statRows[statRows.length - 1];
                  const step = last ? last.right - last.left : 2;
                  const nextLeft = last ? last.right : 0;
                  setStatRows([...statRows, { left: nextLeft, right: nextLeft + step, freq: 5 }]);
                }}
                className="rounded-lg px-2.5 py-1 font-semibold"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
              >
                + Thêm nhóm
              </button>
            </div>

            <div className="space-y-2">
              {statRows.map((r, idx) => (
                <div key={idx} className="grid grid-cols-3 gap-2 rounded-xl p-2" style={{ background: 'var(--bg-surface-2)' }}>
                  <input
                    type="number"
                    value={r.left}
                    onChange={(e) =>
                      setStatRows((prev) => prev.map((x, i) => (i === idx ? { ...x, left: Number(e.target.value) } : x)))
                    }
                    className="rounded-lg px-2 py-1"
                    style={{ background: 'var(--bg-surface)' }}
                  />
                  <input
                    type="number"
                    value={r.right}
                    onChange={(e) =>
                      setStatRows((prev) => prev.map((x, i) => (i === idx ? { ...x, right: Number(e.target.value) } : x)))
                    }
                    className="rounded-lg px-2 py-1"
                    style={{ background: 'var(--bg-surface)' }}
                  />
                  <input
                    type="number"
                    min={0}
                    value={r.freq}
                    onChange={(e) =>
                      setStatRows((prev) => prev.map((x, i) => (i === idx ? { ...x, freq: Math.max(0, Number(e.target.value)) } : x)))
                    }
                    className="rounded-lg px-2 py-1 font-bold"
                    style={{ background: 'var(--bg-surface)' }}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="tbs-card space-y-4 p-5 text-xs">
            <h3 className="text-sm font-bold">Các số đặc trưng chuẩn GDPT 2018</h3>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {[
                { label: 'Cỡ mẫu n', val: stats.n },
                { label: 'Trung bình x̄', val: stats.mean.toFixed(3) },
                { label: 'Phương sai s²', val: stats.variance.toFixed(3) },
                { label: 'Độ lệch chuẩn s', val: stats.stdDev.toFixed(3) },
                { label: 'Tứ phân vị Q1', val: stats.q1.toFixed(3) },
                { label: 'Trung vị Q2 (Me)', val: stats.median.toFixed(3) },
                { label: 'Tứ phân vị Q3', val: stats.q3.toFixed(3) },
                { label: 'Khoảng tứ phân vị ΔQ', val: stats.iqr.toFixed(3) },
                { label: 'Mốt M0', val: stats.mode.toFixed(3) },
              ].map((m) => (
                <div key={m.label} className="rounded-xl p-2.5" style={{ background: 'var(--bg-surface-2)' }}>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{m.label}</div>
                  <div className="tbs-mono mt-0.5 text-sm font-bold">{m.val}</div>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onInsertLatex(`\n${stats.latexTable}\n`)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold text-white"
                style={{ background: 'var(--accent-primary)' }}
              >
                <PlusCircle className="h-3.5 w-3.5" /> Chèn bảng LaTeX vào Soạn đề
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
