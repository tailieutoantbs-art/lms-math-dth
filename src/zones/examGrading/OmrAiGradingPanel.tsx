import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent } from 'react';
import {
  AlertTriangle,
  Bot,
  Camera,
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  Plus,
  Printer,
  ScanLine,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  buildAiGradingPrompt,
  gradeImageWithGeminiVision,
  loadGeminiVisionKey,
  parseAiGradedJsonResponse,
  saveGeminiVisionKey,
} from '@core/exam/aiVisionGrader';
import {
  DEFAULT_OMR_CORNERS,
  OMR_SHEET_TEMPLATES,
  buildPrintableAnswerSheetHtml,
  renderSyntheticTestOmrCanvas,
  scanOmrCanvasGrid,
  type OmrCorners,
  type OmrScanResult,
  type OmrTemplateId,
} from '@core/exam/omrStudio';
import type {
  ExamCodeAnswerKey,
  GradedStudentRecord,
  ScoringConfig,
} from '@core/exam/scoringEngine';
import type { EssayStrictness, TfScoringMode } from '@core/schemas';
import { compressImageFileToDataUrl } from '@core/storage/imageTools';

interface OmrAiGradingPanelProps {
  examTitle: string;
  codeKeys: Record<string, ExamCodeAnswerKey>;
  activeCode: string;
  onChangeActiveCode: (code: string) => void;
  scoringConfig: ScoringConfig;
  onChangeScoringConfig: (cfg: ScoringConfig) => void;
  onAddSubmissions: (records: GradedStudentRecord[]) => void;
}

type SubView = 'sheets' | 'omr-cv' | 'ai-vision' | 'rubric-prompt';

export function OmrAiGradingPanel({
  examTitle,
  codeKeys,
  activeCode,
  onChangeActiveCode,
  scoringConfig,
  onChangeScoringConfig,
  onAddSubmissions,
}: OmrAiGradingPanelProps) {
  const [subView, setSubView] = useState<SubView>('sheets');
  const activeKey = codeKeys[activeCode] ?? Object.values(codeKeys)[0]!;

  // Sub-view 1: Printable Sheet Studio
  const [templateId, setTemplateId] = useState<OmrTemplateId>('cv7991_a4_1page');
  const [teacherKeyMode, setTeacherKeyMode] = useState(false);
  const [includeFiducials, setIncludeFiducials] = useState(true);
  const [durationMin, setDurationMin] = useState(45);

  // Sub-view 2: Canvas CV OMR Scanner
  const [corners, setCorners] = useState<OmrCorners>(DEFAULT_OMR_CORNERS);
  const [draggingCorner, setDraggingCorner] = useState<keyof OmrCorners | null>(null);
  const [threshold, setThreshold] = useState(105);
  const [scanStudentName, setScanStudentName] = useState('Học sinh Quét OMR');
  const [scanStudentSbd, setScanStudentSbd] = useState('021');
  const [scanResult, setScanResult] = useState<OmrScanResult | null>(null);
  const [hasLoadedOmrImage, setHasLoadedOmrImage] = useState(false);
  const omrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const omrSourceImgRef = useRef<HTMLCanvasElement | HTMLImageElement | null>(null);

  // Sub-view 3: Real Gemini AI Vision Grader (Single + Batch)
  const [geminiKey, setGeminiKey] = useState(() => loadGeminiVisionKey());
  const [aiQueue, setAiQueue] = useState<
    Array<{ id: string; fileName: string; base64: string; mimeType: string; dataUrl: string; status: 'pending' | 'grading' | 'done' | 'error'; error?: string; result?: GradedStudentRecord }>
  >([]);
  const [aiBusy, setAiBusy] = useState(false);

  // Sub-view 4: Dynamic Essay Rubric + @Skill Prompt + JSON Import
  const [promptMode, setPromptMode] = useState<'at-skill' | 'full-inline'>('at-skill');
  const [aiJsonPaste, setAiJsonPaste] = useState('');
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const selectedTemplate =
    OMR_SHEET_TEMPLATES.find((t) => t.id === templateId) ?? OMR_SHEET_TEMPLATES[0]!;

  const sheetHtml = buildPrintableAnswerSheetHtml({
    template: selectedTemplate,
    schoolName: 'TRƯỜNG TH–THCS–THPT THANH BÌNH (TBS)',
    examTitle,
    examCode: activeKey.code,
    durationMinutes: durationMin,
    teacherKeyMode,
    includeFiducials,
    answerKey: activeKey,
  });

  // Paint OMR Canvas + 4 Draggable Corner Handles
  const repaintOmrCanvas = () => {
    const canvas = omrCanvasRef.current;
    const src = omrSourceImgRef.current;
    if (!canvas || !src) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = 640;
    canvas.height = 880;
    ctx.drawImage(src, 0, 0, canvas.width, canvas.height);

    // Draw calibration quad
    const pts = [corners.tl, corners.tr, corners.br, corners.bl];
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const px = p.x * canvas.width;
      const py = p.y * canvas.height;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.stroke();

    // Draw corner handles
    (['tl', 'tr', 'br', 'bl'] as const).forEach((k) => {
      const p = corners[k];
      ctx.fillStyle = draggingCorner === k ? '#f59e0b' : '#ef4444';
      ctx.beginPath();
      ctx.arc(p.x * canvas.width, p.y * canvas.height, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  };

  useEffect(() => {
    if (subView === 'omr-cv' && hasLoadedOmrImage) {
      repaintOmrCanvas();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [corners, draggingCorner, subView, hasLoadedOmrImage]);

  const handleLoadSyntheticOmr = () => {
    const synth = renderSyntheticTestOmrCanvas(activeKey);
    omrSourceImgRef.current = synth;
    setCorners(DEFAULT_OMR_CORNERS);
    setHasLoadedOmrImage(true);
    setScanResult(null);
    setTimeout(() => repaintOmrCanvas(), 30);
  };

  const handleUploadOmrPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      omrSourceImgRef.current = img;
      setHasLoadedOmrImage(true);
      setScanResult(null);
      setTimeout(() => repaintOmrCanvas(), 30);
      URL.revokeObjectURL(url);
    };
    img.src = url;
    e.target.value = '';
  };

  const handleRunOmrScan = () => {
    const src = omrSourceImgRef.current;
    if (!src) return;
    const off = document.createElement('canvas');
    off.width = 800;
    off.height = 1100;
    const ctx = off.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(src, 0, 0, off.width, off.height);
    const imgData = ctx.getImageData(0, 0, off.width, off.height);
    const res = scanOmrCanvasGrid({
      imageData: imgData,
      corners,
      key: activeKey,
      config: scoringConfig,
      darknessThreshold: threshold,
    });
    setScanResult(res);
  };

  const handleSaveScanToBoard = () => {
    if (!scanResult) return;
    onAddSubmissions([
      {
        id: `omr_${Date.now()}`,
        sbd: scanStudentSbd.trim() || '000',
        name: scanStudentName.trim() || 'Học sinh OMR',
        className: '12A1',
        examCode: activeKey.code,
        status: 'graded',
        source: 'omr-cv',
        p1: scanResult.p1,
        p2: 0,
        p3: 0,
        p4: 0,
        total: scanResult.p1,
        maxPoints: Math.max(activeKey.p1Mc.length * scoringConfig.mcPoints, 0.25),
        confidence: scanResult.confidence,
        flags: scanResult.flags,
        wrongP1: scanResult.wrongP1,
        wrongP2: [],
        wrongP3: [],
        essayVerdicts: [],
        tabSwitchCount: 0,
        note: `Quét OMR CV mã ${activeKey.code} (độ tin cậy ${Math.round(scanResult.confidence * 100)}%)`,
        submittedAt: Date.now(),
      },
    ]);
    setNotice({ kind: 'ok', text: `Đã lưu kết quả quét OMR của ${scanStudentName} vào Sổ điểm!` });
  };

  const handleOmrPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    let nearest: keyof OmrCorners | null = null;
    let bestDist = 0.06;
    (['tl', 'tr', 'br', 'bl'] as const).forEach((k) => {
      const d = Math.hypot(corners[k].x - nx, corners[k].y - ny);
      if (d < bestDist) {
        bestDist = d;
        nearest = k;
      }
    });
    if (nearest) {
      setDraggingCorner(nearest);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handleOmrPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!draggingCorner) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.min(0.99, Math.max(0.01, (e.clientX - rect.left) / rect.width));
    const ny = Math.min(0.99, Math.max(0.01, (e.clientY - rect.top) / rect.height));
    setCorners((prev) => ({ ...prev, [draggingCorner]: { x: nx, y: ny } }));
  };

  const handleAddAiImages = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 15);
    const items: Array<{
      id: string;
      fileName: string;
      base64: string;
      mimeType: string;
      dataUrl: string;
      status: 'pending';
    }> = [];
    for (const f of files) {
      const comp = await compressImageFileToDataUrl(f, 1400, 0.85);
      items.push({
        id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        fileName: f.name,
        base64: comp.base64,
        mimeType: comp.mimeType,
        dataUrl: comp.dataUrl,
        status: 'pending' as const,
      });
    }
    setAiQueue((prev) => [...prev, ...items]);
    e.target.value = '';
  };

  const handleRunRealBatchAiGrading = async () => {
    saveGeminiVisionKey(geminiKey);
    if (!geminiKey.trim()) {
      setNotice({
        kind: 'err',
        text: 'Chưa nhập Gemini API Key! Hệ thống TUYỆT ĐỐI không sinh điểm giả như bản cũ — vui lòng nhập Key hoặc dùng tab "Rubric & Prompt @Skill".',
      });
      return;
    }
    setAiBusy(true);
    setNotice(null);
    const gradedBatch: GradedStudentRecord[] = [];

    for (const item of aiQueue) {
      if (item.status === 'done') continue;
      setAiQueue((prev) => prev.map((x) => (x.id === item.id ? { ...x, status: 'grading', error: undefined } : x)));
      try {
        const rec = await gradeImageWithGeminiVision({
          apiKey: geminiKey,
          base64Image: item.base64,
          mimeType: item.mimeType,
          examTitle,
          key: activeKey,
          config: scoringConfig,
          className: '12A1',
        });
        rec.imageRef = item.dataUrl;
        gradedBatch.push(rec);
        setAiQueue((prev) => prev.map((x) => (x.id === item.id ? { ...x, status: 'done', result: rec } : x)));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Lỗi API Gemini Vision.';
        setAiQueue((prev) => prev.map((x) => (x.id === item.id ? { ...x, status: 'error', error: msg } : x)));
      }
    }

    if (gradedBatch.length > 0) {
      onAddSubmissions(gradedBatch);
      setNotice({ kind: 'ok', text: `Gemini Vision đã chấm thật xong ${gradedBatch.length} bài làm và ghi vào Sổ điểm!` });
    }
    setAiBusy(false);
  };

  const handleImportAiJson = () => {
    try {
      const records = parseAiGradedJsonResponse(aiJsonPaste, scoringConfig, '12A1', activeKey.code);
      onAddSubmissions(records);
      setAiJsonPaste('');
      setNotice({ kind: 'ok', text: `Đã nhập ${records.length} bài chấm từ phản hồi JSON AI vào Sổ điểm!` });
    } catch (err) {
      setNotice({ kind: 'err', text: err instanceof Error ? err.message : 'JSON không hợp lệ.' });
    }
  };

  const generatedPrompt = buildAiGradingPrompt({
    examTitle,
    key: activeKey,
    config: scoringConfig,
    mode: promptMode,
  });

  return (
    <div className="space-y-4">
      {notice && (
        <div
          className={`flex items-start gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold ${
            notice.kind === 'ok'
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
          }`}
        >
          {notice.kind === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Sub-navigation + Multi-Exam-Code Selector */}
      <div className="tbs-card flex flex-wrap items-center justify-between gap-2 p-3.5 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'sheets', label: 'Studio Phiếu A4 / OMR (6 mẫu)', Icon: FileSpreadsheet },
              { id: 'omr-cv', label: 'Quét OMR Canvas CV (4 góc)', Icon: ScanLine },
              { id: 'ai-vision', label: 'Chấm ảnh AI Vision (Gemini)', Icon: Bot },
              { id: 'rubric-prompt', label: 'Rubric Tự luận & Prompt @Skill', Icon: Sparkles },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubView(id)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-semibold"
              style={{
                background: subView === id ? 'var(--accent-primary)' : 'var(--bg-surface-2)',
                color: subView === id ? '#fff' : 'var(--text-secondary)',
              }}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>Khóa Mã đề:</span>
          <select
            value={activeCode}
            onChange={(e) => onChangeActiveCode(e.target.value)}
            className="tbs-mono rounded-lg px-2.5 py-1 font-bold"
            style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
          >
            {Object.keys(codeKeys).map((c) => (
              <option key={c} value={c}>MĐ {c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* SUB-VIEW 1: PRINTABLE A4 & OMR VECTOR SHEET STUDIO */}
      {subView === 'sheets' && (
        <div className="grid gap-4 lg:grid-cols-5">
          <div className="tbs-card space-y-3 p-4 text-xs lg:col-span-2">
            <h3 className="text-sm font-bold">Chọn mẫu phiếu chuẩn CV 7991 &amp; THPT 2025</h3>
            <div className="space-y-1.5">
              {OMR_SHEET_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setTemplateId(tpl.id)}
                  className="w-full rounded-xl p-3 text-left transition"
                  style={{
                    background: templateId === tpl.id ? 'var(--accent-soft)' : 'var(--bg-surface-2)',
                    border: templateId === tpl.id ? '1.5px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="font-bold">{tpl.name}</div>
                  <div className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>{tpl.description}</div>
                </button>
              ))}
            </div>

            <div className="space-y-2 pt-2" style={{ borderTop: '1px solid var(--border-subtle)' }}>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={teacherKeyMode} onChange={(e) => setTeacherKeyMode(e.target.checked)} />
                <span>In phiếu đáp án Giáo viên (tô đỏ ô đúng MĐ {activeKey.code})</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={includeFiducials} onChange={(e) => setIncludeFiducials(e.target.checked)} />
                <span>In 4 chốt đen định vị góc (cho quét OMR CV &amp; AI Vision)</span>
              </label>
              <div className="flex items-center justify-between">
                <span>Thời lượng trên phiếu:</span>
                <select value={durationMin} onChange={(e) => setDurationMin(Number(e.target.value))} className="rounded-lg px-2 py-1" style={{ background: 'var(--bg-surface-2)' }}>
                  <option value={15}>15 phút</option>
                  <option value={45}>45 phút</option>
                  <option value={60}>60 phút</option>
                  <option value={90}>90 phút</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => {
                  const w = window.open('', '_blank', 'width=860,height=960');
                  if (!w) return;
                  w.document.write(sheetHtml);
                  w.document.close();
                  setTimeout(() => w.print(), 300);
                }}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 font-bold text-white"
                style={{ background: 'var(--accent-primary)' }}
              >
                <Printer className="h-4 w-4" /> In / Lưu PDF Phiếu A4
              </button>
            </div>
          </div>

          <div className="tbs-card overflow-hidden p-3 lg:col-span-3">
            <iframe
              title="Xem trước phiếu A4"
              srcDoc={sheetHtml}
              className="h-[620px] w-full rounded-xl border bg-white"
              style={{ borderColor: 'var(--border-subtle)' }}
            />
          </div>
        </div>
      )}

      {/* SUB-VIEW 2: CLIENT-SIDE CANVAS CV OMR SCANNER */}
      {subView === 'omr-cv' && (
        <div className="grid gap-4 lg:grid-cols-5">
          <div className="tbs-card space-y-3 p-4 lg:col-span-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="font-bold">Kéo 4 chấm đỏ căn khớp 4 chốt đen trên phiếu rồi bấm Quét OMR</div>
              <div className="flex gap-1.5">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 font-semibold text-white" style={{ background: 'var(--accent-primary)' }}>
                  <Camera className="h-3.5 w-3.5" /> Chọn ảnh phiếu chụp
                  <input type="file" accept="image/*" onChange={handleUploadOmrPhoto} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={handleLoadSyntheticOmr}
                  className="rounded-xl px-3 py-1.5 font-semibold"
                  style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                >
                  Nạp phiếu mẫu kiểm thử
                </button>
              </div>
            </div>

            {hasLoadedOmrImage ? (
              <canvas
                ref={omrCanvasRef}
                onPointerDown={handleOmrPointerDown}
                onPointerMove={handleOmrPointerMove}
                onPointerUp={() => setDraggingCorner(null)}
                className="mx-auto max-h-[540px] w-auto cursor-crosshair rounded-xl border touch-none"
                style={{ borderColor: 'var(--border-subtle)' }}
              />
            ) : (
              <div className="flex h-80 flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-xs" style={{ borderColor: 'var(--border-strong)', color: 'var(--text-muted)' }}>
                <ScanLine className="h-10 w-10 opacity-40" />
                <span>Tải ảnh phiếu tô OMR hoặc bấm "Nạp phiếu mẫu kiểm thử" để thử bộ quét Computer Vision.</span>
              </div>
            )}
          </div>

          <div className="tbs-card space-y-4 p-4 text-xs lg:col-span-2">
            <h3 className="text-sm font-bold">Thông số Quét OMR Canvas CV</h3>
            <div className="space-y-2.5">
              <div>
                <label className="mb-1 flex justify-between font-semibold">
                  <span>Ngưỡng nhận mực tô (Ánh sáng thích nghi)</span>
                  <span className="tbs-mono">{threshold}</span>
                </label>
                <input type="range" min={45} max={190} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} className="w-full" />
              </div>
              <input value={scanStudentName} onChange={(e) => setScanStudentName(e.target.value)} placeholder="Họ tên học sinh" className="w-full rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
              <input value={scanStudentSbd} onChange={(e) => setScanStudentSbd(e.target.value)} placeholder="Số báo danh" className="tbs-mono w-full rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
              <button
                type="button"
                disabled={!hasLoadedOmrImage}
                onClick={handleRunOmrScan}
                className="w-full rounded-xl bg-emerald-600 py-2.5 font-bold text-white hover:bg-emerald-700 disabled:opacity-40"
              >
                Quét &amp; Chấm điểm theo MĐ {activeKey.code}
              </button>
            </div>

            {scanResult && (
              <div className="space-y-3 rounded-xl p-3.5" style={{ background: 'var(--bg-surface-2)' }}>
                <div className="flex items-center justify-between">
                  <span className="font-bold">Điểm Phần I (TN):</span>
                  <span className="text-lg font-extrabold text-emerald-500">{scanResult.p1} đ</span>
                </div>
                <div>Độ tin cậy nhận diện: <strong>{Math.round(scanResult.confidence * 100)}%</strong></div>
                <div className="tbs-mono flex flex-wrap gap-1.5 text-[11px]">
                  {Object.entries(scanResult.detectedMc).map(([q, ans]) => (
                    <span key={q} className="rounded px-2 py-0.5 font-bold" style={{ background: 'var(--bg-surface)' }}>
                      {q}:{ans}
                    </span>
                  ))}
                </div>
                {scanResult.flags.length > 0 && (
                  <div className="text-amber-600 dark:text-amber-400">
                    Cảnh báo: {scanResult.flags.slice(0, 3).join(' · ')}
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleSaveScanToBoard}
                  className="w-full rounded-xl py-2 font-bold text-white"
                  style={{ background: 'var(--accent-primary)' }}
                >
                  Lưu vào Sổ điểm lớp
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-VIEW 3: REAL GEMINI 2.5 FLASH VISION GRADER */}
      {subView === 'ai-vision' && (
        <div className="tbs-card space-y-4 p-5 text-xs">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="text-base font-bold">Chấm ảnh Tự luận &amp; Phiếu CV 7991 bằng Gemini 2.5 Flash Vision (Thật 100%)</h3>
              <p style={{ color: 'var(--text-muted)' }}>
                Xử lý hàng đợi tối đa 15 ảnh thật mỗi đợt. Không bao giờ tự sinh điểm giả khi thiếu Key hoặc lỗi API.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                <Upload className="h-4 w-4" /> Thêm ảnh bài làm (tối đa 15)
                <input type="file" multiple accept="image/*" onChange={(e) => void handleAddAiImages(e)} className="hidden" />
              </label>
              <button
                type="button"
                disabled={aiBusy || aiQueue.length === 0}
                onClick={() => void handleRunRealBatchAiGrading()}
                className="rounded-xl px-4 py-2 font-bold text-white disabled:opacity-50"
                style={{ background: 'var(--accent-primary)' }}
              >
                {aiBusy ? 'Đang chấm bằng Gemini...' : `Chấm thật ${aiQueue.length} ảnh (MĐ ${activeKey.code})`}
              </button>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block font-semibold">Gemini API Key (BYOK — chỉ lưu trên trình duyệt)</label>
              <input
                type="password"
                value={geminiKey}
                onChange={(e) => {
                  setGeminiKey(e.target.value);
                  saveGeminiVisionKey(e.target.value);
                }}
                placeholder="AIzaSy..."
                className="tbs-mono w-full rounded-xl px-3 py-2"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Chế độ chấm Tự luận</label>
              <select
                value={scoringConfig.essayStrictness}
                onChange={(e) => onChangeScoringConfig({ ...scoringConfig, essayStrictness: e.target.value as EssayStrictness })}
                className="w-full rounded-xl px-3 py-2"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              >
                <option value="lenient">Nới (Thiếu trình bày 85% · Sai tính 50%)</option>
                <option value="standard">Bình thường (Chuẩn CV 7991 — 50% / 50%)</option>
                <option value="strict">Gắt (Thiếu trình bày 25% · Sai tính 0%)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Thang điểm Phần II (Đúng/Sai)</label>
              <select
                value={scoringConfig.tfMode}
                onChange={(e) => onChangeScoringConfig({ ...scoringConfig, tfMode: e.target.value as TfScoringMode })}
                className="w-full rounded-xl px-3 py-2"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              >
                <option value="cv7991_progressive">Lũy tiến BGDĐT (0,1 – 0,25 – 0,5 – 1,0đ)</option>
                <option value="linear">Tuyến tính (0,25đ mỗi ý đúng)</option>
              </select>
            </div>
          </div>

          {aiQueue.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {aiQueue.map((item) => (
                <div key={item.id} className="rounded-xl p-3" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                  <img src={item.dataUrl} alt={item.fileName} className="h-36 w-full rounded-lg bg-white object-contain" />
                  <div className="mt-2 truncate font-bold">{item.fileName}</div>
                  <div className="mt-1">
                    {item.status === 'pending' && <span style={{ color: 'var(--text-muted)' }}>Chờ chấm</span>}
                    {item.status === 'grading' && <span className="text-sky-500">Đang gọi Gemini Vision...</span>}
                    {item.status === 'done' && item.result && (
                      <span className="font-bold text-emerald-500">
                        ✓ {item.result.name}: {item.result.total}đ
                      </span>
                    )}
                    {item.status === 'error' && <span className="text-rose-500">✗ {item.error}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-VIEW 4: DYNAMIC ESSAY RUBRIC EDITOR + @SKILL PROMPT + JSON IMPORT */}
      {subView === 'rubric-prompt' && (
        <div className="grid gap-4 lg:grid-cols-2 text-xs">
          {/* Dynamic Editable Essay Rubric (Fixes legacy static read-only bug!) */}
          <div className="tbs-card space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Biên tập Rubric Tự luận Động (Phần IV)</h3>
              <button
                type="button"
                onClick={() =>
                  onChangeScoringConfig({
                    ...scoringConfig,
                    essayRubric: [
                      ...scoringConfig.essayRubric,
                      {
                        id: `tl_${Date.now()}`,
                        questionLabel: `Ý ${scoringConfig.essayRubric.length + 1}`,
                        description: 'Mô tả bước giải đạt điểm...',
                        maxPoints: 0.5,
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold text-white"
                style={{ background: 'var(--accent-primary)' }}
              >
                <Plus className="h-3.5 w-3.5" /> Thêm ý Rubric
              </button>
            </div>

            <div className="space-y-2">
              {scoringConfig.essayRubric.map((step, idx) => (
                <div key={step.id} className="grid grid-cols-12 gap-1.5 rounded-xl p-2" style={{ background: 'var(--bg-surface-2)' }}>
                  <input
                    value={step.questionLabel}
                    onChange={(e) =>
                      onChangeScoringConfig({
                        ...scoringConfig,
                        essayRubric: scoringConfig.essayRubric.map((r, i) =>
                          i === idx ? { ...r, questionLabel: e.target.value } : r
                        ),
                      })
                    }
                    className="col-span-3 rounded-lg px-2 py-1 font-semibold"
                    style={{ background: 'var(--bg-surface)' }}
                  />
                  <input
                    value={step.description}
                    onChange={(e) =>
                      onChangeScoringConfig({
                        ...scoringConfig,
                        essayRubric: scoringConfig.essayRubric.map((r, i) =>
                          i === idx ? { ...r, description: e.target.value } : r
                        ),
                      })
                    }
                    className="col-span-6 rounded-lg px-2 py-1"
                    style={{ background: 'var(--bg-surface)' }}
                  />
                  <input
                    type="number"
                    step={0.25}
                    min={0}
                    max={5}
                    value={step.maxPoints}
                    onChange={(e) =>
                      onChangeScoringConfig({
                        ...scoringConfig,
                        essayRubric: scoringConfig.essayRubric.map((r, i) =>
                          i === idx ? { ...r, maxPoints: Number(e.target.value) || 0 } : r
                        ),
                      })
                    }
                    className="col-span-2 rounded-lg px-2 py-1 text-center font-bold"
                    style={{ background: 'var(--bg-surface)' }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChangeScoringConfig({
                        ...scoringConfig,
                        essayRubric: scoringConfig.essayRubric.filter((_, i) => i !== idx),
                      })
                    }
                    className="col-span-1 flex items-center justify-center text-rose-500"
                    aria-label="Xóa bước Rubric"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-1 font-bold">
              Tổng điểm Phần IV Tự luận:{' '}
              <span style={{ color: 'var(--accent-primary)' }}>
                {scoringConfig.essayRubric.reduce((s, r) => s + r.maxPoints, 0).toFixed(2)} đ
              </span>
            </div>
          </div>

          {/* @Skill Prompt Generator + JSON Response Importer */}
          <div className="tbs-card space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Prompt gọi AI ngoài &amp; Dán JSON kết quả chấm</h3>
              <div className="flex gap-1">
                <button type="button" onClick={() => setPromptMode('at-skill')} className="rounded-lg px-2 py-1 font-semibold" style={{ background: promptMode === 'at-skill' ? 'var(--accent-primary)' : 'var(--bg-surface-2)', color: promptMode === 'at-skill' ? '#fff' : 'var(--text-secondary)' }}>@Skill</button>
                <button type="button" onClick={() => setPromptMode('full-inline')} className="rounded-lg px-2 py-1 font-semibold" style={{ background: promptMode === 'full-inline' ? 'var(--accent-primary)' : 'var(--bg-surface-2)', color: promptMode === 'full-inline' ? '#fff' : 'var(--text-secondary)' }}>Đầy đủ</button>
              </div>
            </div>

            <pre className="tbs-mono max-h-40 overflow-auto rounded-xl p-3 text-[11px]" style={{ background: 'var(--bg-surface-2)' }}>
              {generatedPrompt}
            </pre>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(generatedPrompt);
                setNotice({ kind: 'ok', text: 'Đã sao chép Prompt chấm bài CV 7991 (kèm Rubric động mới nhất)!' });
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-semibold"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
            >
              <Copy className="h-3.5 w-3.5" /> Sao chép Prompt cho Gemini / ChatGPT
            </button>

            <div className="space-y-2 pt-2" style={{ borderTop: '1px solid var(--border-subtle)' }}>
              <label className="block font-bold">Dán mảng JSON kết quả chấm từ AI vào đây:</label>
              <textarea
                rows={4}
                value={aiJsonPaste}
                onChange={(e) => setAiJsonPaste(e.target.value)}
                placeholder='[ { "sbd": "001", "name": "Nguyễn Văn A", "examCode": "101", "p1": 2.75, "p2": 1.5, "p3": 1.5, "essayVerdicts": ["dung","dung","thieu_trinh_bay","sai"] } ]'
                className="tbs-mono w-full rounded-xl p-2.5 outline-none"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              />
              <button
                type="button"
                disabled={!aiJsonPaste.trim()}
                onClick={handleImportAiJson}
                className="rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white disabled:opacity-40"
              >
                Nạp JSON vào Sổ điểm lớp
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
