import { useRef, useState } from 'react';
import {
  BookOpen,
  Code2,
  Compass,
  FileCode2,
  Mic,
  PenTool,
  Play,
  Plus,
  Sigma,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  EDIT_CODE_TEMPLATES,
  SAMPLE_LMS_MARKDOWN,
  analyzeMathLines,
  applyDthCutPatchToProject,
  buildProjectFromLmsSlides,
  compileDthCutEditToProject,
  exportProjectToDthCutContext,
  findApproximateRoots,
  findFunctionIntersections,
  parseLmsContent,
  parseVietnameseGeometry,
  validateEditCode,
} from '@core/video/stemSubEngines';
import {
  DEFAULT_TRANSFORM,
  saveMediaBlob,
  type Board10ClipData,
  type TimelineClip,
  type VideoProject,
  type VoiceProfileId,
  type WhiteboardStroke,
} from '@core/video/videoTypes';
import {
  VOICE_PROFILE_LIST,
  generateWaveformPeaks,
  mathTextToVietnameseSpeech,
  previewVietnameseVoice,
} from '@core/video/voiceAndExportEngine';
import { MathText } from '@ui/MathText';

type SubStudioTab =
  | 'math-diff'
  | 'geometry-graph'
  | 'whiteboard'
  | 'board10'
  | 'edit-code'
  | 'lms-import'
  | 'voice-mientay';

interface StemSubStudiosPanelProps {
  project: VideoProject;
  currentTimeSec: number;
  onAddClip: (clip: TimelineClip) => void;
  onReplaceProject: (next: VideoProject) => void;
  onUpdateProjectMeta: (patch: Partial<VideoProject>) => void;
}

const BOARD10_PRESETS: Array<{ label: string; data: Board10ClipData }> = [
  {
    label: 'Tam giác trượt động + Trung điểm & Đường cao',
    data: {
      grid: true,
      unit: 60,
      nodes: [
        { id: 'A', type: 'point', path: [[0, 320, 110], [2.5, 560, 110], [5, 420, 110]], color: '#fbbf24', text: 'A(t)' },
        { id: 'B', type: 'point', p: [220, 410], color: '#38bdf8', text: 'B' },
        { id: 'C', type: 'point', p: [720, 410], color: '#38bdf8', text: 'C' },
        { id: 'M', type: 'mid', refs: ['B', 'C'], color: '#10b981', text: 'M' },
        { id: 'H', type: 'foot', refs: ['A', 'B', 'C'], color: '#f43f5e', text: 'H' },
        { id: 's1', type: 'segment', refs: ['A', 'B'], color: '#38bdf8' },
        { id: 's2', type: 'segment', refs: ['B', 'C'], color: '#38bdf8' },
        { id: 's3', type: 'segment', refs: ['C', 'A'], color: '#38bdf8' },
        { id: 's4', type: 'segment', refs: ['A', 'M'], color: '#10b981' },
        { id: 's5', type: 'segment', refs: ['A', 'H'], color: '#f43f5e' },
      ],
    },
  },
  {
    label: 'Board10 Graph Node: Parabol y = a·x² - 2',
    data: {
      grid: true,
      unit: 60,
      nodes: [
        { id: 'G1', type: 'graph', expr: 'a*x^2 - 2', aFrom: -1.2, aTo: 1.8, color: '#38bdf8' },
        { id: 'L1', type: 'label', p: [480, 68], text: 'Board10 Graph Node · Quét tham số a', color: '#fbbf24' },
      ],
    },
  },
];

export function StemSubStudiosPanel({
  project,
  currentTimeSec,
  onAddClip,
  onReplaceProject,
  onUpdateProjectMeta,
}: StemSubStudiosPanelProps) {
  const [subTab, setSubTab] = useState<SubStudioTab>('math-diff');
  const [notice, setNotice] = useState<string | null>(null);

  // 1. Math Diff state
  const [mathLinesRaw, setMathLinesRaw] = useState(
    'y = x^2 - 4x + 3\ny = [[(x - 2)^2]] - 1\ny_{min} = -1 \\Leftrightarrow [[x = 2]]'
  );
  const [autoDiff, setAutoDiff] = useState(true);
  const [mathTheme, setMathTheme] = useState<'chalkboard' | 'obsidian' | 'academic'>('chalkboard');

  // 2. Geometry & Parametric Graph state
  const [geoMode, setGeoMode] = useState<'graph' | 'geometry'>('graph');
  const [geoPrompt, setGeoPrompt] = useState(
    'Cho tam giác ABC, M là trung điểm BC, AH vuông góc BC. Nối A với M. Vẽ đường tròn tâm A bán kính AB.'
  );
  const [graphExpr, setGraphExpr] = useState('a*x^2 - 2');
  const [graphExpr2, setGraphExpr2] = useState('x + 1');
  const [paramAFrom, setParamAFrom] = useState(-1.5);
  const [paramATo, setParamATo] = useState(2.0);
  const [sampleA, setSampleA] = useState(1);

  // 3. Whiteboard state
  const wbCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [wbStrokes, setWbStrokes] = useState<WhiteboardStroke[]>([]);
  const [wbDrawing, setWbDrawing] = useState(false);
  const [wbColor, setWbColor] = useState('#fef08a');
  const [wbWidth, setWbWidth] = useState(3.5);

  // 4. Board10 state
  const [board10Json, setBoard10Json] = useState(() => JSON.stringify(BOARD10_PRESETS[0]!.data, null, 2));

  // 5. Edit Code & Patch state
  const [editCodeRaw, setEditCodeRaw] = useState(() => JSON.stringify(EDIT_CODE_TEMPLATES[0]!.spec, null, 2));
  const [patchRaw, setPatchRaw] = useState(
    JSON.stringify(
      {
        schema: 'DTHCut.Patch/1',
        ops: [{ op: 'set_title', title: `${project.name} (Đã tinh chỉnh Patch)` }],
      },
      null,
      2
    )
  );

  // 6. LMS Importer state
  const [lmsRaw, setLmsRaw] = useState(SAMPLE_LMS_MARKDOWN);

  // 7. Voice Studio Miền Tây state
  const [voiceScript, setVoiceScript] = useState(
    'Chào các em, ta có pt $y = x^3 - 3x + 2$ nên $y\' = 3x^2 - 3$. Giải $y\' = 0$ đc $x = \\pm 1$.'
  );
  const [recording, setRecording] = useState(false);
  const [lastBlobKey, setLastBlobKey] = useState<string | null>(null);
  const [lastWaveform, setLastWaveform] = useState<number[]>([0.3, 0.65, 0.8, 0.45, 0.9, 0.55, 0.72, 0.4]);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const recChunksRef = useRef<Blob[]>([]);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  // Whiteboard drawing helpers
  const redrawWb = (strokes: WhiteboardStroke[]) => {
    const cv = wbCanvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0f2922';
    ctx.fillRect(0, 0, cv.width, cv.height);
    for (const st of strokes) {
      ctx.strokeStyle = st.color;
      ctx.lineWidth = st.width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      st.points.forEach(([nx, ny], idx) => {
        if (idx === 0) ctx.moveTo(nx * cv.width, ny * cv.height);
        else ctx.lineTo(nx * cv.width, ny * cv.height);
      });
      ctx.stroke();
    }
  };

  const getWbNormPt = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const rect = e.currentTarget.getBoundingClientRect();
    return [(e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height];
  };

  const handleToggleMicRecord = async () => {
    if (recording && mediaRecRef.current) {
      mediaRecRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      recChunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) recChunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recChunksRef.current, { type: 'audio/webm' });
        const key = `voice_${Date.now()}`;
        await saveMediaBlob(key, blob);
        setLastBlobKey(key);
        try {
          const AudioCtor =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          const actx = new AudioCtor();
          const buf = await actx.decodeAudioData(await blob.arrayBuffer());
          setLastWaveform(generateWaveformPeaks(buf.getChannelData(0), 24));
          await actx.close();
        } catch {
          // keep fallback peaks
        }
        flash(`Đã thu âm Mic thật và lưu Blob (${Math.round(blob.size / 1024)} KB) vào IndexedDB!`);
      };
      mediaRecRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      flash('Không truy cập được Microphone — Thầy vẫn có thể dùng giọng đọc TTS Miền Tây trực tiếp.');
    }
  };

  const roots = findApproximateRoots(graphExpr, sampleA, -5, 5);
  const hits = graphExpr2.trim() ? findFunctionIntersections(graphExpr, graphExpr2, sampleA, -5, 5) : [];
  const analyzedMath = analyzeMathLines(
    mathLinesRaw.split('\n').map((s) => s.trim()).filter(Boolean),
    autoDiff
  );
  const parsedGeo = parseVietnameseGeometry(geoPrompt);
  const parsedLms = parseLmsContent(lmsRaw);

  return (
    <div className="tbs-card space-y-4 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'math-diff', label: '1. Toán KaTeX Diff', Icon: Sigma },
              { id: 'geometry-graph', label: '2. Hình & Đồ thị a', Icon: Compass },
              { id: 'whiteboard', label: '3. Bảng viết', Icon: PenTool },
              { id: 'board10', label: '4. Board10 Động', Icon: FileCode2 },
              { id: 'edit-code', label: '5. Edit Code & Patch', Icon: Code2 },
              { id: 'lms-import', label: '6. Nhập Slide LMS', Icon: BookOpen },
              { id: 'voice-mientay', label: '7. Voice Miền Tây', Icon: Volume2 },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-semibold transition"
              style={{
                background: subTab === id ? 'var(--accent-primary)' : 'var(--bg-surface-2)',
                color: subTab === id ? '#fff' : 'var(--text-secondary)',
              }}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>
        {notice && (
          <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-600 dark:text-emerald-400">
            {notice}
          </span>
        )}
      </div>

      {/* 1. MATH KATEX DIFF */}
      {subTab === 'math-diff' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold">Biến đổi Từng bước (Dùng `[[...]]` để tô sáng thủ công)</span>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={autoDiff} onChange={(e) => setAutoDiff(e.target.checked)} />
                Auto-Diff giữa các dòng
              </label>
            </div>
            <textarea
              value={mathLinesRaw}
              onChange={(e) => setMathLinesRaw(e.target.value)}
              rows={5}
              className="tbs-mono w-full rounded-xl p-3 outline-none"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={mathTheme}
                onChange={(e) => setMathTheme(e.target.value as 'chalkboard' | 'obsidian' | 'academic')}
                className="rounded-lg px-2.5 py-1.5 font-semibold"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              >
                <option value="chalkboard">Bảng Xanh Phấn</option>
                <option value="obsidian">Bảng Đen Studio</option>
                <option value="academic">Giấy Sáng Học thuật</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  const lines = mathLinesRaw.split('\n').map((s) => s.trim()).filter(Boolean);
                  onAddClip({
                    id: `math_${Date.now()}`,
                    trackId: 'track-stem',
                    kind: 'math',
                    name: `Toán Diff (${lines.length} dòng)`,
                    startSec: Math.round(currentTimeSec * 10) / 10,
                    durationSec: 5,
                    transition: 'slide-left',
                    transform: { ...DEFAULT_TRANSFORM },
                    volume: 1,
                    fadeInSec: 0,
                    fadeOutSec: 0,
                    mathData: { lines, autoDiff, theme: mathTheme },
                  });
                  flash('Đã chèn clip Toán KaTeX Diff vào Track 2 (STEM)!');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-bold text-white"
                style={{ background: 'var(--accent-primary)' }}
              >
                <Plus className="h-3.5 w-3.5" /> Chèn vào Timeline
              </button>
            </div>
          </div>

          <div className="rounded-xl p-4 space-y-2" style={{ background: '#0f2922', color: '#f8fafc' }}>
            <div className="text-[11px] font-bold text-emerald-300">Xem trước KaTeX + Highlight vùng biến đổi:</div>
            {analyzedMath.map((ln, idx) => (
              <div key={idx} className="text-sm">
                <MathText text={`$${ln.cleanLatex}$`} />
                {ln.hasHighlight && (
                  <span className="ml-2 rounded bg-amber-400/25 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                    Highlight
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. GEOMETRY & PARAMETRIC GRAPH */}
      {subTab === 'geometry-graph' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2.5">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setGeoMode('graph')}
                className="rounded-lg px-3 py-1.5 font-bold"
                style={{
                  background: geoMode === 'graph' ? 'var(--accent-primary)' : 'var(--bg-surface-2)',
                  color: geoMode === 'graph' ? '#fff' : 'var(--text-secondary)',
                }}
              >
                Đồ thị Động tham số a
              </button>
              <button
                type="button"
                onClick={() => setGeoMode('geometry')}
                className="rounded-lg px-3 py-1.5 font-bold"
                style={{
                  background: geoMode === 'geometry' ? 'var(--accent-primary)' : 'var(--bg-surface-2)',
                  color: geoMode === 'geometry' ? '#fff' : 'var(--text-secondary)',
                }}
              >
                Dựng Hình tiếng Việt
              </button>
            </div>

            {geoMode === 'graph' ? (
              <div className="space-y-2">
                <div className="grid gap-2 sm:grid-cols-2">
                  <input value={graphExpr} onChange={(e) => setGraphExpr(e.target.value)} placeholder="Hàm f(x, a) vd: a*x^2 - 2" className="tbs-mono rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
                  <input value={graphExpr2} onChange={(e) => setGraphExpr2(e.target.value)} placeholder="Hàm g(x) (tùy chọn) vd: x + 1" className="tbs-mono rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <label>a từ: <input type="number" step="0.2" value={paramAFrom} onChange={(e) => setParamAFrom(Number(e.target.value))} className="mt-0.5 w-full rounded-lg px-2 py-1" style={{ background: 'var(--bg-surface-2)' }} /></label>
                  <label>a đến: <input type="number" step="0.2" value={paramATo} onChange={(e) => setParamATo(Number(e.target.value))} className="mt-0.5 w-full rounded-lg px-2 py-1" style={{ background: 'var(--bg-surface-2)' }} /></label>
                  <label>Thử a = {sampleA}: <input type="range" min={-2} max={3} step={0.25} value={sampleA} onChange={(e) => setSampleA(Number(e.target.value))} className="mt-1.5 w-full" /></label>
                </div>
              </div>
            ) : (
              <textarea
                value={geoPrompt}
                onChange={(e) => setGeoPrompt(e.target.value)}
                rows={4}
                className="w-full rounded-xl p-3"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              />
            )}

            <button
              type="button"
              onClick={() => {
                onAddClip({
                  id: `geo_${Date.now()}`,
                  trackId: 'track-stem',
                  kind: 'geometry',
                  name: geoMode === 'graph' ? `Đồ thị ${graphExpr}` : 'Hình học tiếng Việt',
                  startSec: Math.round(currentTimeSec * 10) / 10,
                  durationSec: 5,
                  transition: 'fade',
                  transform: { ...DEFAULT_TRANSFORM },
                  volume: 1,
                  fadeInSec: 0,
                  fadeOutSec: 0,
                  geometryData:
                    geoMode === 'graph'
                      ? { prompt: graphExpr, elements: [], stepNotes: [], graphExpr, graphExpr2: graphExpr2.trim() || undefined, paramAFrom, paramATo }
                      : { prompt: geoPrompt, elements: parsedGeo.elements, stepNotes: parsedGeo.stepNotes },
                });
                flash('Đã chèn clip Hình học / Đồ thị tham số a vào Track 2 (STEM)!');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-bold text-white"
              style={{ background: 'var(--accent-primary)' }}
            >
              <Plus className="h-3.5 w-3.5" /> Chèn vào Timeline
            </button>
          </div>

          <div className="rounded-xl p-3.5 space-y-1.5" style={{ background: 'var(--bg-surface-2)' }}>
            {geoMode === 'graph' ? (
              <>
                <div className="font-bold">Phân tích Nghiệm &amp; Giao điểm tại a = {sampleA}:</div>
                <div>• Nghiệm gần đúng của <code>f(x)=0</code>: <strong>{roots.length ? roots.join(', ') : 'Vô nghiệm trên [-5; 5]'}</strong></div>
                <div>• Giao điểm <code>f(x)=g(x)</code>: <strong>{hits.length ? hits.map((p) => `(${p.x}; ${p.y})`).join(', ') : 'Không giao nhau'}</strong></div>
                <div style={{ color: 'var(--text-muted)' }}>Bộ tính toán Recursive-Descent an toàn 100% (chặn mọi mã JS độc hại).</div>
              </>
            ) : (
              <>
                <div className="font-bold">Các bước dựng hình phân tích tự động ({parsedGeo.elements.length} phần tử):</div>
                {parsedGeo.stepNotes.map((n, i) => (
                  <div key={i}>• {n}</div>
                ))}
              </>
            )}
          </div>
        </div>
      )}

      {/* 3. WHITEBOARD STROKE REPLAY */}
      {subTab === 'whiteboard' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {['#fef08a', '#38bdf8', '#f472b6', '#ffffff', '#4ade80'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setWbColor(c)}
                className="h-6 w-6 rounded-full border-2"
                style={{ background: c, borderColor: wbColor === c ? '#fff' : 'transparent' }}
                aria-label={`Chọn màu ${c}`}
              />
            ))}
            <input type="range" min={2} max={8} step={0.5} value={wbWidth} onChange={(e) => setWbWidth(Number(e.target.value))} />
            <button
              type="button"
              onClick={() => {
                setWbStrokes([]);
                redrawWb([]);
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold"
              style={{ background: 'var(--bg-surface-2)' }}
            >
              <Trash2 className="h-3.5 w-3.5" /> Xóa bảng
            </button>
            <button
              type="button"
              onClick={() => {
                const strokesToSave: WhiteboardStroke[] =
                  wbStrokes.length > 0
                    ? wbStrokes
                    : [
                        { color: '#fef08a', width: 4, points: [[0.18, 0.35], [0.35, 0.25], [0.55, 0.45], [0.78, 0.3]] },
                      ];
                onAddClip({
                  id: `wb_${Date.now()}`,
                  trackId: 'track-stem',
                  kind: 'whiteboard',
                  name: `Bảng viết (${strokesToSave.length} nét)`,
                  startSec: Math.round(currentTimeSec * 10) / 10,
                  durationSec: 4.5,
                  transition: 'fade',
                  transform: { ...DEFAULT_TRANSFORM },
                  volume: 1,
                  fadeInSec: 0,
                  fadeOutSec: 0,
                  whiteboardData: { strokes: strokesToSave, boardBg: '#0f2922' },
                });
                flash('Đã lưu nét viết Bảng viết Replay vào Track 2 (STEM)!');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-bold text-white"
              style={{ background: 'var(--accent-primary)' }}
            >
              <Plus className="h-3.5 w-3.5" /> Chèn Replay Bảng viết
            </button>
          </div>

          <canvas
            ref={wbCanvasRef}
            width={640}
            height={210}
            onPointerDown={(e) => {
              const pt = getWbNormPt(e);
              const next = [...wbStrokes, { color: wbColor, width: wbWidth, points: [pt] }];
              setWbStrokes(next);
              setWbDrawing(true);
              redrawWb(next);
            }}
            onPointerMove={(e) => {
              if (!wbDrawing) return;
              const pt = getWbNormPt(e);
              const next = wbStrokes.map((s, i) =>
                i === wbStrokes.length - 1 ? { ...s, points: [...s.points, pt] } : s
              );
              setWbStrokes(next);
              redrawWb(next);
            }}
            onPointerUp={() => setWbDrawing(false)}
            onPointerLeave={() => setWbDrawing(false)}
            className="w-full max-w-2xl cursor-crosshair rounded-xl border border-emerald-500/30 bg-[#0f2922]"
          />
        </div>
      )}

      {/* 4. BOARD10 DYNAMIC (WITH GRAPH NODE SUPPORT) */}
      {subTab === 'board10' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {BOARD10_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setBoard10Json(JSON.stringify(p.data, null, 2))}
                className="rounded-lg px-3 py-1.5 font-semibold"
                style={{ background: 'var(--bg-surface-2)' }}
              >
                Mẫu: {p.label}
              </button>
            ))}
          </div>
          <textarea
            value={board10Json}
            onChange={(e) => setBoard10Json(e.target.value)}
            rows={6}
            className="tbs-mono w-full rounded-xl p-3 text-[11px]"
            style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
          />
          <button
            type="button"
            onClick={() => {
              try {
                const parsed = JSON.parse(board10Json) as Board10ClipData;
                onAddClip({
                  id: `b10_${Date.now()}`,
                  trackId: 'track-stem',
                  kind: 'board10',
                  name: `Board10 (${parsed.nodes?.length ?? 0} nút)`,
                  startSec: Math.round(currentTimeSec * 10) / 10,
                  durationSec: 5,
                  transition: 'fade',
                  transform: { ...DEFAULT_TRANSFORM },
                  volume: 1,
                  fadeInSec: 0,
                  fadeOutSec: 0,
                  board10Data: parsed,
                });
                flash('Đã chèn Board10 Động (hỗ trợ cả nút graph!) vào Track 2!');
              } catch {
                flash('JSON Board10 chưa hợp lệ!');
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-bold text-white"
            style={{ background: 'var(--accent-primary)' }}
          >
            <Plus className="h-3.5 w-3.5" /> Chèn Board10 vào Timeline
          </button>
        </div>
      )}

      {/* 5. EDIT CODE (`DTHCut.Edit/1` + `Context/Patch`) */}
      {subTab === 'edit-code' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold">Kịch bản `DTHCut.Edit/1` (Tạo Video bằng JSON)</span>
              <div className="flex gap-1">
                {EDIT_CODE_TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setEditCodeRaw(JSON.stringify(t.spec, null, 2))}
                    className="rounded-lg px-2 py-1 font-semibold"
                    style={{ background: 'var(--bg-surface-2)' }}
                  >
                    {t.id}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              value={editCodeRaw}
              onChange={(e) => setEditCodeRaw(e.target.value)}
              rows={7}
              className="tbs-mono w-full rounded-xl p-2.5 text-[11px]"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />
            <button
              type="button"
              onClick={() => {
                const v = validateEditCode(editCodeRaw);
                if (!v.valid || !v.parsed) {
                  flash(`Lỗi JSON: ${v.error}`);
                  return;
                }
                onReplaceProject(compileDthCutEditToProject(v.parsed));
                flash(`Đã biên dịch kịch bản "${v.parsed.title}" thành Timeline 5 Track!`);
              }}
              className="rounded-xl px-3.5 py-1.5 font-bold text-white"
              style={{ background: 'var(--accent-primary)' }}
            >
              Biên dịch DTHCut.Edit/1 → Timeline
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold">Chế độ Context / Patch (`DTHCut.Patch/1`)</span>
              <button
                type="button"
                onClick={() => {
                  const ctxJson = exportProjectToDthCutContext(project);
                  void navigator.clipboard?.writeText(ctxJson);
                  flash('Đã copy DTHCut.Context/1 vào Clipboard để gửi AI tinh chỉnh!');
                }}
                className="rounded-lg px-2.5 py-1 font-semibold"
                style={{ background: 'var(--bg-surface-2)' }}
              >
                Copy Context/1
              </button>
            </div>
            <textarea
              value={patchRaw}
              onChange={(e) => setPatchRaw(e.target.value)}
              rows={7}
              className="tbs-mono w-full rounded-xl p-2.5 text-[11px]"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />
            <button
              type="button"
              onClick={() => {
                try {
                  const patched = applyDthCutPatchToProject(project, patchRaw);
                  onReplaceProject(patched);
                  flash('Đã áp dụng DTHCut.Patch/1 thành công (giữ nguyên Undo Stack)!');
                } catch (err) {
                  flash(err instanceof Error ? err.message : 'Lỗi Patch JSON.');
                }
              }}
              className="rounded-xl bg-emerald-600 px-3.5 py-1.5 font-bold text-white"
            >
              Áp dụng Patch/1
            </button>
          </div>
        </div>
      )}

      {/* 6. LMS SLIDE IMPORTER */}
      {subTab === 'lms-import' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-bold">Nhập Slide Bài giảng LMS (Markdown `---` hoặc HTML `&lt;section&gt;`)</span>
            <span className="font-semibold" style={{ color: 'var(--accent-primary)' }}>
              Nhận diện: {parsedLms.length} slides
            </span>
          </div>
          <textarea
            value={lmsRaw}
            onChange={(e) => setLmsRaw(e.target.value)}
            rows={6}
            className="tbs-mono w-full rounded-xl p-3 text-[11px]"
            style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
          />
          <button
            type="button"
            disabled={parsedLms.length === 0}
            onClick={() => {
              onReplaceProject(buildProjectFromLmsSlides(parsedLms, 'Video Bài giảng từ LMS', 5));
              flash(`Đã dựng Timeline 5 Track từ ${parsedLms.length} slide LMS (kèm phụ đề & kịch bản Voice)!`);
            }}
            className="rounded-xl px-4 py-1.5 font-bold text-white disabled:opacity-40"
            style={{ background: 'var(--accent-primary)' }}
          >
            Dựng Video từ {parsedLms.length} Slide LMS
          </button>
        </div>
      )}

      {/* 7. VOICE STUDIO MIỀN TÂY */}
      {subTab === 'voice-mientay' && (
        <div className="grid gap-4 lg:grid-cols-5">
          <div className="space-y-2.5 lg:col-span-3">
            <div className="grid gap-2 sm:grid-cols-2">
              {VOICE_PROFILE_LIST.map((vp) => {
                const active = project.voiceProfileId === vp.id;
                return (
                  <button
                    key={vp.id}
                    type="button"
                    onClick={() => onUpdateProjectMeta({ voiceProfileId: vp.id as VoiceProfileId })}
                    className="rounded-xl p-2.5 text-left"
                    style={{
                      background: active ? 'var(--accent-soft)' : 'var(--bg-surface-2)',
                      border: active ? '1.5px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="font-bold">{vp.shortLabel}</div>
                    <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{vp.badge}</div>
                  </button>
                );
              })}
            </div>

            <textarea
              value={voiceScript}
              onChange={(e) => setVoiceScript(e.target.value)}
              rows={3}
              placeholder="Nhập lời giảng (hỗ trợ LaTeX $...$ và tự chuẩn hóa chính tả)..."
              className="w-full rounded-xl p-2.5"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />

            <div className="rounded-lg p-2 text-[11px]" style={{ background: 'var(--bg-surface-2)', color: 'var(--text-secondary)' }}>
              <strong>Văn bản đọc chuẩn hóa:</strong> {mathTextToVietnameseSpeech(voiceScript, project.orthographyFix)}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => previewVietnameseVoice(voiceScript, project.voiceProfileId, project.orthographyFix)}
                className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-bold"
                style={{ background: 'var(--bg-surface-2)' }}
              >
                <Play className="h-3.5 w-3.5" /> Nghe thử TTS
              </button>
              <button
                type="button"
                onClick={() => void handleToggleMicRecord()}
                className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-bold text-white"
                style={{ background: recording ? '#e11d48' : '#059669' }}
              >
                {recording ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                {recording ? 'Dừng thu âm Mic' : 'Thu âm Mic thật (Blob IDB)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddClip({
                    id: `voice_${Date.now()}`,
                    trackId: 'track-voice',
                    kind: 'voice',
                    name: lastBlobKey ? 'Giọng thu Mic (Blob)' : `Voice ${project.voiceProfileId}`,
                    startSec: Math.round(currentTimeSec * 10) / 10,
                    durationSec: 5.5,
                    transition: 'none',
                    transform: { ...DEFAULT_TRANSFORM },
                    volume: 1,
                    fadeInSec: 0.2,
                    fadeOutSec: 0.25,
                    blobKey: lastBlobKey ?? undefined,
                    waveform: lastWaveform,
                    voiceData: { script: voiceScript, profileId: project.voiceProfileId },
                  });
                  flash('Đã chèn Voice Clip vào Track 4 (tự động kích hoạt Auto-Ducking nhạc nền)!');
                }}
                className="inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 font-bold text-white"
                style={{ background: 'var(--accent-primary)' }}
              >
                <Plus className="h-3.5 w-3.5" /> Chèn vào Track Voice
              </button>
            </div>
          </div>

          <div className="space-y-3 rounded-xl p-3.5 lg:col-span-2" style={{ background: 'var(--bg-surface-2)' }}>
            <div className="font-bold">Bộ xử lý Âm thanh Phòng thu</div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={project.orthographyFix}
                onChange={(e) => onUpdateProjectMeta({ orthographyFix: e.target.checked })}
              />
              Chuẩn hóa chính tả &amp; viết tắt Toán học (pt, bpt, đc...)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={project.voiceWarmthEq}
                onChange={(e) => onUpdateProjectMeta({ voiceWarmthEq: e.target.checked })}
              />
              Studio Warmth EQ (Low-shelf 260Hz +3.5dB)
            </label>
            <div>
              <div className="flex justify-between font-semibold">
                <span>Auto-Ducking nhạc nền khi có giọng nói</span>
                <span>{Math.round(project.duckMusicLevel * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.8}
                step={0.02}
                value={project.duckMusicLevel}
                onChange={(e) => onUpdateProjectMeta({ duckMusicLevel: Number(e.target.value) })}
                className="mt-1 w-full"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
