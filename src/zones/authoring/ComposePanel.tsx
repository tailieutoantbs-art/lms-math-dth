import { useMemo, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  ImagePlus,
  Printer,
  Save,
  Wrench,
} from 'lucide-react';
import { uploadMathImageOrLocal } from '@core/storage/imageTools';
import { verifyQuestionWithCas } from '@core/authoring/casVerifier';
import { autoFixExTestDocument, lintExTestDocument } from '@core/authoring/exTestLinter';
import { expandVietnameseMathMacros, parseExTestDocument } from '@core/authoring/exTestParser';
import {
  exportExTestToMoodleXml,
  exportExTestToTbsJson,
  exportExTestToTypst,
  exportExTestToWordDocHtml,
  exportInteractiveSocraticHtml,
} from '@core/authoring/exporters';
import { MathText } from '@ui/MathText';

interface ComposePanelProps {
  docTitle: string;
  onChangeTitle: (title: string) => void;
  tex: string;
  onChangeTex: (tex: string) => void;
}

type PreviewTab = 'quick' | 'a4' | 'lint' | 'export';

const QUICK_SNIPPETS = [
  {
    label: '+ Câu TN',
    code: `\n\\begin{ex}%[T12C01B01-NB-MC-001]\nCho hàm số $y = x^3 - 3x + 2$. Số điểm cực trị của hàm số là\n\\choice\n{\\True $2$}\n{$1$}\n{$0$}\n{$3$}\n\\loigiai{\n$y' = 3x^2 - 3 = 0 \\Leftrightarrow x = \\pm 1$. Vậy hàm số có $2$ điểm cực trị.\n}\n\\end{ex}\n`,
  },
  {
    label: '+ Câu Đ/S',
    code: `\n\\begin{ex}%[T12C01B01-TH-TF-001]\nCho hàm số $y = \\dfrac{2x-1}{x+1}$. Xét tính đúng sai của các mệnh đề sau:\n\\choiceTF\n{\\True Tập xác định là $\\R \\setminus \\{-1\\}$}\n{\\True Đồ thị có tiệm cận ngang $y=2$}\n{Hàm số nghịch biến trên từng khoảng xác định}\n{\\True Đồ thị đi qua điểm $(0;-1)$}\n\\loigiai{\n\\begin{itemchoice}\n\\itemch Đúng vì mẫu $x+1 \\neq 0$.\n\\itemch Đúng vì $\\lim_{x\\to\\pm\\infty} y = 2$.\n\\itemch Sai vì $y' = \\dfrac{3}{(x+1)^2} > 0$.\n\\itemch Đúng vì $y(0) = -1$.\n\\end{itemchoice}\n}\n\\end{ex}\n`,
  },
  {
    label: '+ Câu TLN',
    code: `\n\\begin{ex}%[T12C02B01-VD-SA-001]\nTính giá trị tích phân $I = \\int_0^2 3x^2\\dx$.\n\\shortans{8}\n\\loigiai{\nTa có $I = \\left. x^3 \\right|_0^2 = 8$.\n}\n\\end{ex}\n`,
  },
  { label: '\\heva', code: '$\\heva{x+y=2 \\\\ x-y=0}$' },
  { label: '\\vect', code: '$\\vect{AB}$' },
];

function triggerDownload(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ComposePanel({ docTitle, onChangeTitle, tex, onChangeTex }: ComposePanelProps) {
  const [rightTab, setRightTab] = useState<PreviewTab>('quick');
  const [exMode, setExMode] = useState<'student' | 'solution'>('solution');
  const [twoCols, setTwoCols] = useState(false);
  const [snapshots, setSnapshots] = useState<Array<{ id: string; label: string; tex: string; ts: number }>>([]);
  const [toast, setToast] = useState<string | null>(null);

  const parsed = useMemo(() => parseExTestDocument(tex), [tex]);
  const lintIssues = useMemo(() => lintExTestDocument(tex), [tex]);
  const casAudits = useMemo(() => parsed.map((q) => verifyQuestionWithCas(q)), [parsed]);

  const stats = useMemo(() => {
    const mc = parsed.filter((q) => q.kind === 'MC').length;
    const tf = parsed.filter((q) => q.kind === 'TF').length;
    const sa = parsed.filter((q) => q.kind === 'SA').length;
    const es = parsed.filter((q) => q.kind === 'ES').length;
    const estScore = mc * 0.25 + tf * 1.0 + sa * 0.5;
    return { mc, tf, sa, es, estScore };
  }, [parsed]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleAutoFix = () => {
    const fixed = autoFixExTestDocument(tex, 12);
    onChangeTex(fixed);
    showToast('Đã tự động gắn mã ID, sửa dấu phẩy thập phân OMR & chuẩn hóa khối lời giải!');
  };

  const handleSaveSnapshot = () => {
    setSnapshots((prev) => [
      { id: `snap_${Date.now()}`, label: `Bản lưu #${prev.length + 1} (${parsed.length} câu)`, tex, ts: Date.now() },
      ...prev.slice(0, 14),
    ]);
    showToast('Đã chụp Snapshot bất biến của tài liệu!');
  };

  const handleInsertImageInEditor = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await uploadMathImageOrLocal(file, file.name);
      onChangeTex(`${tex.trimEnd()}\n[Hình: ${res.ref}]\n`);
      showToast(`Đã chèn ảnh vào trình soạn thảo! ${res.note}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xử lý ảnh.');
    } finally {
      e.target.value = '';
    }
  };

  const handlePrintA4 = () => {
    const html = exportExTestToWordDocHtml(tex, {
      title: docTitle.replace(/\.tex$/i, ''),
      showSolutions: exMode === 'solution',
    });
    const w = window.open('', '_blank', 'width=900,height=900');
    if (!w) return;
    w.document.write(html);
    w.document.close();
    setTimeout(() => w.print(), 300);
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div className="rounded-xl bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          {toast}
        </div>
      )}

      {/* Top Toolbar */}
      <div className="tbs-card flex flex-wrap items-center justify-between gap-2 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={docTitle}
            onChange={(e) => onChangeTitle(e.target.value)}
            className="tbs-mono rounded-xl px-3 py-1.5 text-xs font-bold outline-none"
            style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
          />
          <button
            type="button"
            onClick={handleSaveSnapshot}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
            style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
          >
            <Save className="h-3.5 w-3.5" /> Chụp Snapshot ({snapshots.length})
          </button>
          <button
            type="button"
            onClick={handleAutoFix}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
          >
            <Wrench className="h-3.5 w-3.5" /> Dọn &amp; Vá lỗi OMR
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setExMode((m) => (m === 'solution' ? 'student' : 'solution'))}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
            style={{
              background: exMode === 'student' ? 'rgba(245,158,11,0.16)' : 'rgba(16,185,129,0.16)',
              color: exMode === 'student' ? '#d97706' : '#059669',
            }}
          >
            {exMode === 'student' ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {exMode === 'student' ? 'Chế độ Đề HS (Ẩn đáp án)' : 'Chế độ Giáo viên (Hiện lời giải)'}
          </button>
          <button
            type="button"
            onClick={handlePrintA4}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
            style={{ background: 'var(--accent-primary)' }}
          >
            <Printer className="h-3.5 w-3.5" /> In PDF A4
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Left: Code Editor + Quick Math Bar */}
        <div className="tbs-card flex flex-col overflow-hidden">
          <div
            className="flex flex-wrap items-center justify-between gap-1.5 px-3.5 py-2.5"
            style={{ borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-surface-2)' }}
          >
            <span className="flex items-center gap-1.5 text-xs font-bold">
              <FileCode2 className="h-3.5 w-3.5 text-sky-500" /> Trình soạn thảo ex_test 3.3.4
            </span>
            <div className="flex flex-wrap gap-1">
              <label
                className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold"
                style={{ background: 'rgba(16,185,129,0.16)', color: '#059669' }}
                title="Chọn ảnh từ máy để chèn trực tiếp vào đề"
              >
                <ImagePlus className="h-3 w-3" /> + Ảnh
                <input type="file" accept="image/*" onChange={(e) => void handleInsertImageInEditor(e)} className="hidden" />
              </label>
              {QUICK_SNIPPETS.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => onChangeTex(`${tex}${s.code}`)}
                  className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
                  style={{ background: 'var(--bg-surface)', color: 'var(--accent-primary)', border: '1px solid var(--border-subtle)' }}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            value={tex}
            onChange={(e) => onChangeTex(e.target.value)}
            spellCheck={false}
            rows={24}
            className="tbs-mono w-full flex-1 resize-y bg-transparent p-4 text-xs leading-relaxed outline-none"
            style={{ color: 'var(--text-primary)' }}
          />

          {snapshots.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto px-3.5 py-2 text-[11px]" style={{ borderTop: '1px solid var(--border-subtle)', background: 'var(--bg-surface-2)' }}>
              <span className="shrink-0 font-semibold" style={{ color: 'var(--text-muted)' }}>Snapshots:</span>
              {snapshots.map((sn) => (
                <button
                  key={sn.id}
                  type="button"
                  onClick={() => onChangeTex(sn.tex)}
                  className="shrink-0 rounded-md px-2 py-0.5 font-medium"
                  style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
                >
                  {sn.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: 4 Preview & Export Tabs */}
        <div className="tbs-card flex flex-col overflow-hidden">
          <div
            className="flex flex-wrap items-center gap-1 px-3 py-2"
            style={{ borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-surface-2)' }}
          >
            {(
              [
                { id: 'quick', label: `Xem nhanh + CAS (${parsed.length})` },
                { id: 'a4', label: 'Trang in A4' },
                { id: 'lint', label: `Soát lỗi (${lintIssues.length})` },
                { id: 'export', label: 'Xuất đa định dạng' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setRightTab(t.id)}
                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold transition"
                style={{
                  background: rightTab === t.id ? 'var(--accent-primary)' : 'transparent',
                  color: rightTab === t.id ? '#ffffff' : 'var(--text-secondary)',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="max-h-[620px] flex-1 overflow-y-auto p-4">
            {/* TAB 1: Quick KaTeX + CAS Badges */}
            {rightTab === 'quick' && (
              <div className="space-y-3">
                {parsed.length === 0 ? (
                  <div className="py-12 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    Chưa có câu hỏi <code className="tbs-mono">\begin{'{ex}'}...\end{'{ex}'}</code> nào.
                  </div>
                ) : (
                  parsed.map((q, idx) => {
                    const cas = casAudits[idx]!;
                    return (
                      <div
                        key={q.index}
                        className="rounded-xl p-3.5 text-sm"
                        style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold" style={{ color: 'var(--accent-primary)' }}>
                              Câu {q.index}
                            </span>
                            <span className="rounded px-1.5 py-0.5 font-semibold" style={{ background: 'var(--bg-surface)' }}>
                              {q.kind} · {q.level}
                            </span>
                            {q.idCode && <span className="tbs-mono" style={{ color: 'var(--text-muted)' }}>{q.idCode}</span>}
                          </div>
                          <span
                            className="rounded-full px-2 py-0.5 font-semibold"
                            style={{
                              background:
                                cas.status === 'verified'
                                  ? 'rgba(16,185,129,0.16)'
                                  : cas.status === 'error'
                                    ? 'rgba(239,68,68,0.16)'
                                    : 'rgba(245,158,11,0.16)',
                              color:
                                cas.status === 'verified'
                                  ? '#059669'
                                  : cas.status === 'error'
                                    ? '#dc2626'
                                    : '#d97706',
                            }}
                          >
                            {cas.summary}
                          </span>
                        </div>

                        <div className="mt-2 leading-relaxed">
                          <MathText text={expandVietnameseMathMacros(q.stem)} />
                        </div>

                        {q.choices.length > 0 && (
                          <div className="mt-2 grid gap-1.5 sm:grid-cols-2 text-xs">
                            {q.choices.map((c, cIdx) => {
                              const highlightTrue = exMode === 'solution' && c.isTrue;
                              return (
                                <div
                                  key={cIdx}
                                  className="rounded-lg px-2.5 py-1.5"
                                  style={{
                                    background: highlightTrue ? 'rgba(16,185,129,0.14)' : 'var(--bg-surface)',
                                    border: highlightTrue ? '1px solid #10b981' : '1px solid var(--border-subtle)',
                                  }}
                                >
                                  <strong className="mr-1">{c.label}{q.kind === 'TF' ? ')' : '.'}</strong>
                                  <MathText text={expandVietnameseMathMacros(c.text)} />
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {q.kind === 'SA' && exMode === 'solution' && (
                          <div className="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            Đáp số ngắn: {q.shortAns}
                          </div>
                        )}

                        {exMode === 'solution' && q.solution && (
                          <div
                            className="mt-2.5 rounded-lg p-2.5 text-xs leading-relaxed"
                            style={{ background: 'var(--bg-surface)', borderLeft: '3px solid var(--accent-primary)' }}
                          >
                            <div className="mb-1 font-bold" style={{ color: 'var(--accent-primary)' }}>Lời giải:</div>
                            <MathText text={expandVietnameseMathMacros(q.solution.replace(/\\begin\{itemchoice\}|\\end\{itemchoice\}/g, '').replace(/\\itemch/g, '\n• '))} />
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* TAB 2: WYSIWYG A4 Sheet */}
            {rightTab === 'a4' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={twoCols} onChange={(e) => setTwoCols(e.target.checked)} />
                    <span>Bố cục 2 cột chuẩn đề thi A4</span>
                  </label>
                  <span style={{ color: 'var(--text-muted)' }}>
                    {exMode === 'student' ? 'Đã ẩn hoàn toàn Bảng đáp án' : 'Đang hiển thị bản Giáo viên'}
                  </span>
                </div>

                <div className="rounded-xl bg-white p-6 text-slate-900 shadow-md border border-slate-200">
                  <div className="border-b border-slate-300 pb-3 text-center">
                    <div className="text-xs font-bold uppercase tracking-wide">TRƯỜNG TH–THCS–THPT THANH BÌNH (TBS)</div>
                    <div className="mt-1 text-base font-extrabold">{docTitle.replace(/\.tex$/i, '')}</div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      Môn Toán · Chuẩn GDPT 2018 &amp; CV 7991 · Điểm khách quan dự kiến: {stats.estScore.toFixed(2)}đ
                    </div>
                  </div>

                  <div className={`mt-4 gap-4 text-xs leading-relaxed ${twoCols ? 'columns-2' : 'space-y-3'}`}>
                    {parsed.map((q) => (
                      <div key={q.index} className="break-inside-avoid pb-2">
                        <p>
                          <strong>Câu {q.index}. </strong>
                          <MathText text={expandVietnameseMathMacros(q.stem)} />
                        </p>
                        {q.choices.length > 0 && (
                          <div className="mt-1 grid grid-cols-2 gap-1 pl-3">
                            {q.choices.map((c, idx) => (
                              <div key={idx}>
                                <strong>{c.label}{q.kind === 'TF' ? ')' : '.'}</strong>{' '}
                                <MathText text={expandVietnameseMathMacros(c.text)} />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {exMode === 'solution' && parsed.length > 0 && (
                    <div className="mt-4 border-t border-slate-300 pt-3">
                      <div className="text-xs font-bold uppercase">Bảng đáp án tóm tắt (Chỉ hiện bản Giáo viên)</div>
                      <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                        {parsed.map((q) => {
                          const key =
                            q.kind === 'MC'
                              ? q.choices.find((c) => c.isTrue)?.label ?? '?'
                              : q.kind === 'TF'
                                ? q.choices.map((c) => (c.isTrue ? 'Đ' : 'S')).join('')
                                : q.shortAns || 'TL';
                          return (
                            <span key={q.index} className="rounded border border-slate-300 px-2 py-0.5 font-semibold">
                              {q.index}: {key}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: Linter */}
            {rightTab === 'lint' && (
              <div className="space-y-2.5">
                {lintIssues.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 py-10 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-8 w-8" />
                    <div className="text-sm font-bold">Tuyệt vời! 0 lỗi cú pháp ex_test &amp; OMR THPT 2025.</div>
                  </div>
                ) : (
                  lintIssues.map((iss) => (
                    <div
                      key={iss.id}
                      className="flex items-start gap-2.5 rounded-xl p-3 text-xs"
                      style={{
                        background:
                          iss.severity === 'error'
                            ? 'rgba(239,68,68,0.12)'
                            : iss.severity === 'warning'
                              ? 'rgba(245,158,11,0.12)'
                              : 'var(--bg-surface-2)',
                      }}
                    >
                      <AlertCircle
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{
                          color:
                            iss.severity === 'error'
                              ? '#ef4444'
                              : iss.severity === 'warning'
                                ? '#f59e0b'
                                : 'var(--accent-primary)',
                        }}
                      />
                      <div className="flex-1">
                        <div className="font-semibold">
                          Dòng {iss.line} · <span className="tbs-mono">{iss.code}</span>
                        </div>
                        <div className="mt-0.5">{iss.message}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 4: Multi-Format Exporters */}
            {rightTab === 'export' && (
              <div className="space-y-4 text-xs">
                <div className="rounded-xl p-3.5" style={{ background: 'var(--bg-surface-2)' }}>
                  <div className="font-bold">Thống kê Cấu trúc GDPT 2018 / CV 7991</div>
                  <div className="mt-2 grid grid-cols-4 gap-2 text-center">
                    <div className="rounded-lg p-2" style={{ background: 'var(--bg-surface)' }}>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Phần I (TN)</div>
                      <div className="text-base font-bold">{stats.mc}</div>
                    </div>
                    <div className="rounded-lg p-2" style={{ background: 'var(--bg-surface)' }}>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Phần II (Đ/S)</div>
                      <div className="text-base font-bold">{stats.tf}</div>
                    </div>
                    <div className="rounded-lg p-2" style={{ background: 'var(--bg-surface)' }}>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Phần III (TLN)</div>
                      <div className="text-base font-bold">{stats.sa}</div>
                    </div>
                    <div className="rounded-lg p-2" style={{ background: 'var(--bg-surface)' }}>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Điểm KQ</div>
                      <div className="text-base font-bold text-emerald-500">{stats.estScore.toFixed(2)}</div>
                    </div>
                  </div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {[
                    {
                      label: 'Tải mã LaTeX (.tex)',
                      desc: 'Chuẩn ex_test 3.3.4 dùng ngay với TeX Live / Overleaf',
                      run: () => triggerDownload(docTitle.endsWith('.tex') ? docTitle : `${docTitle}.tex`, tex),
                    },
                    {
                      label: 'Xuất Word có MathML (.doc)',
                      desc: 'Công thức Toán chỉnh sửa được trực tiếp trong MS Word',
                      run: () =>
                        triggerDownload(
                          `${docTitle.replace(/\.tex$/i, '')}.doc`,
                          exportExTestToWordDocHtml(tex, { title: docTitle, showSolutions: exMode === 'solution' }),
                          'application/msword;charset=utf-8'
                        ),
                    },
                    {
                      label: 'Xuất Typst 0.12+ (.typ)',
                      desc: 'Biên dịch PDF siêu tốc không cần cài TeX Live nặng',
                      run: () =>
                        triggerDownload(
                          `${docTitle.replace(/\.tex$/i, '')}.typ`,
                          exportExTestToTypst(tex, docTitle.replace(/\.tex$/i, ''))
                        ),
                    },
                    {
                      label: 'Xuất Moodle XML (.xml)',
                      desc: 'Hỗ trợ đầy đủ TN, Đ/S nhiều lựa chọn, TLN & Tự luận',
                      run: () =>
                        triggerDownload(
                          `${docTitle.replace(/\.tex$/i, '')}.moodle.xml`,
                          exportExTestToMoodleXml(tex, docTitle),
                          'application/xml;charset=utf-8'
                        ),
                    },
                    {
                      label: 'Xuất gói TBS LMS (.tbs.json)',
                      desc: 'Dùng cho Phòng thi Online, Game Show & Vũ trụ 3D',
                      run: () =>
                        triggerDownload(
                          `${docTitle.replace(/\.tex$/i, '')}.tbs.json`,
                          exportExTestToTbsJson(tex, docTitle),
                          'application/json;charset=utf-8'
                        ),
                    },
                    {
                      label: 'Xuất Luyện tập HTML5 Socratic (.html)',
                      desc: 'Trang web 1 file duy nhất chạy offline có gợi ý từng bước',
                      run: () =>
                        triggerDownload(
                          `${docTitle.replace(/\.tex$/i, '')}.practice.html`,
                          exportInteractiveSocraticHtml(tex, docTitle.replace(/\.tex$/i, '')),
                          'text/html;charset=utf-8'
                        ),
                    },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.run}
                      className="flex flex-col items-start rounded-xl p-3 text-left transition hover:opacity-95"
                      style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                    >
                      <span className="flex items-center gap-1.5 font-bold" style={{ color: 'var(--accent-primary)' }}>
                        <Download className="h-3.5 w-3.5" /> {item.label}
                      </span>
                      <span className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {item.desc}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
