import { useMemo, useState } from 'react';
import { Copy, Download, Shuffle } from 'lucide-react';
import {
  buildAnswerKeysCsv,
  buildSmKeyString,
  mixExTestExam,
  parseExamCodeSpec,
  type MixedExamVariant,
} from '@core/authoring/exTestMixer';
import { parseExTestDocument } from '@core/authoring/exTestParser';
import { exportInteractiveSocraticHtml } from '@core/authoring/exporters';

function buildCv7991MatrixSpecDoc(docTitle: string, tex: string): string {
  const qs = parseExTestDocument(tex);
  const counts = { MC: 0, TF: 0, SA: 0, ES: 0, NB: 0, TH: 0, VD: 0, VDC: 0 };
  for (const q of qs) {
    counts[q.kind]++;
    counts[q.level]++;
  }
  const rows = qs
    .map(
      (q, i) =>
        `<tr><td>${i + 1}</td><td>${q.idCode || `C${i + 1}`}</td><td>${q.kind}</td><td>${q.level}</td><td>${q.stem
          .replace(/</g, '&lt;')
          .slice(0, 110)}</td></tr>`
    )
    .join('');
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Ma trận & Bản đặc tả CV 7991 — ${docTitle}</title>
<style>body{font-family:'Times New Roman',serif;padding:24px;color:#0f172a}table{width:100%;border-collapse:collapse;margin:14px 0}th,td{border:1px solid #334155;padding:6px 8px;font-size:13px}th{background:#eff6ff}</style></head>
<body><h2 style="text-align:center">MA TRẬN &amp; BẢN ĐẶC TẢ ĐỀ KIỂM TRA CHUẨN CÔNG VĂN 7991</h2>
<p style="text-align:center"><strong>Đề:</strong> ${docTitle} · <strong>Tổng số câu:</strong> ${qs.length}</p>
<table><thead><tr><th>Phần I (MC)</th><th>Phần II (TF)</th><th>Phần III (SA)</th><th>Tự luận (ES)</th><th>NB</th><th>TH</th><th>VD</th><th>VDC</th></tr></thead>
<tbody><tr style="text-align:center;font-weight:bold"><td>${counts.MC}</td><td>${counts.TF}</td><td>${counts.SA}</td><td>${counts.ES}</td><td>${counts.NB}</td><td>${counts.TH}</td><td>${counts.VD}</td><td>${counts.VDC}</td></tr></tbody></table>
<h3>Bản đặc tả chi tiết từng câu</h3>
<table><thead><tr><th>STT</th><th>Mã ID</th><th>Dạng</th><th>Mức độ</th><th>Mô tả trích lược câu hỏi</th></tr></thead><tbody>${rows}</tbody></table></body></html>`;
}

interface MixPanelProps {
  docTitle: string;
  tex: string;
}

function downloadFile(name: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function MixPanel({ docTitle, tex }: MixPanelProps) {
  const [seedKeyword, setSeedKeyword] = useState('TBS-GK1-2026');
  const [codeSpec, setCodeSpec] = useState('101-104');
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleMcChoices, setShuffleMcChoices] = useState(true);
  const [balanceAbcd, setBalanceAbcd] = useState(true);
  const [tfShuffleMode, setTfShuffleMode] = useState<'smart' | 'all' | 'keep'>('smart');
  const [groupByCv7991Parts, setGroupByCv7991Parts] = useState(true);
  const [variants, setVariants] = useState<MixedExamVariant[]>([]);
  const [activeCode, setActiveCode] = useState<string>('');
  const [copiedSmKey, setCopiedSmKey] = useState(false);

  const parsedCodes = useMemo(() => parseExamCodeSpec(codeSpec), [codeSpec]);

  const handleMix = () => {
    const out = mixExTestExam(tex, {
      seedKeyword,
      examCodes: parsedCodes,
      shuffleQuestions,
      shuffleMcChoices,
      balanceAbcd,
      tfShuffleMode,
      groupByCv7991Parts,
    });
    setVariants(out);
    setActiveCode(out[0]?.code ?? '');
  };

  const selectedVariant = useMemo(
    () => variants.find((v) => v.code === activeCode) ?? variants[0] ?? null,
    [variants, activeCode]
  );

  return (
    <div className="space-y-4">
      <div className="tbs-card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold">Trộn đề Xác định Mulberry32 (Cân bằng A/B/C/D &amp; Đồng bộ \itemch)</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Giữ nguyên lệnh khóa %[khongtron], %[giuy], %[ghim:a]; tự động hoán vị tương ứng 4 mục \itemch khi đảo câu Đúng/Sai.
            </p>
          </div>
          <button
            type="button"
            onClick={handleMix}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
            style={{ background: 'var(--accent-primary)' }}
          >
            <Shuffle className="h-4 w-4" /> Trộn {parsedCodes.length} mã đề ngay
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-3 text-xs">
          <div>
            <label className="mb-1 block font-semibold">Khóa Seed (tái lập 100%)</label>
            <input
              value={seedKeyword}
              onChange={(e) => setSeedKeyword(e.target.value)}
              className="tbs-mono w-full rounded-xl px-3 py-2"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Dãy Mã đề (vd: 101-106 hoặc 201, 202)</label>
            <input
              value={codeSpec}
              onChange={(e) => setCodeSpec(e.target.value)}
              className="tbs-mono w-full rounded-xl px-3 py-2"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Chế độ đảo ý Đúng/Sai (\choiceTF)</label>
            <select
              value={tfShuffleMode}
              onChange={(e) => setTfShuffleMode(e.target.value as 'smart' | 'all' | 'keep')}
              className="w-full rounded-xl px-3 py-2"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            >
              <option value="smart">Thông minh (Tôn trọng %[ghim:])</option>
              <option value="all">Đảo toàn bộ 4 ý + đồng bộ \itemch</option>
              <option value="keep">Giữ nguyên thứ tự a, b, c, d</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-xs">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={groupByCv7991Parts} onChange={(e) => setGroupByCv7991Parts(e.target.checked)} />
            <span>Phân nhóm 4 phần CV 7991</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={shuffleQuestions} onChange={(e) => setShuffleQuestions(e.target.checked)} />
            <span>Trộn thứ tự câu hỏi</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={shuffleMcChoices} onChange={(e) => setShuffleMcChoices(e.target.checked)} />
            <span>Trộn phương án A/B/C/D</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={balanceAbcd} onChange={(e) => setBalanceAbcd(e.target.checked)} />
            <span>Cân bằng tỷ lệ đáp án A/B/C/D</span>
          </label>
        </div>
      </div>

      {variants.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-5">
          {/* Answer Key Matrix */}
          <div className="tbs-card space-y-3 p-4 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold">Bảng đáp án tổng hợp ({variants.length} mã)</h3>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    downloadFile(
                      `${docTitle.replace(/\.tex$/i, '')}-MaTran-DacTa-CV7991.doc`,
                      buildCv7991MatrixSpecDoc(docTitle, tex),
                      'application/msword;charset=utf-8'
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
                >
                  <Download className="h-3 w-3" /> Ma trận 7991 (.doc)
                </button>
                <button
                  type="button"
                  onClick={() => downloadFile(`${docTitle.replace(/\.tex$/i, '')}-DapAn.csv`, buildAnswerKeysCsv(variants), 'text/csv;charset=utf-8')}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
                >
                  <Download className="h-3 w-3" /> CSV
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(buildSmKeyString(variants));
                    setCopiedSmKey(true);
                    setTimeout(() => setCopiedSmKey(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                  style={{ background: 'var(--bg-surface-2)' }}
                >
                  <Copy className="h-3 w-3" /> {copiedSmKey ? 'Đã copy!' : 'SMKEY'}
                </button>
              </div>
            </div>

            <div className="max-h-96 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                    <th className="py-1.5 pr-2">Câu</th>
                    {variants.map((v) => (
                      <th key={v.code} className="py-1.5 pr-2">MĐ {v.code}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(variants[0]?.keys ?? []).map((_, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td className="py-1.5 pr-2 font-semibold">{idx + 1}</td>
                      {variants.map((v) => (
                        <td key={v.code} className="tbs-mono py-1.5 pr-2 font-semibold">
                          {v.keys[idx]?.answerKey ?? '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Selected Code Tex Preview & Exports */}
          <div className="tbs-card space-y-3 p-4 lg:col-span-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {variants.map((v) => (
                  <button
                    key={v.code}
                    type="button"
                    onClick={() => setActiveCode(v.code)}
                    className="rounded-lg px-3 py-1 text-xs font-bold"
                    style={{
                      background: selectedVariant?.code === v.code ? 'var(--accent-primary)' : 'var(--bg-surface-2)',
                      color: selectedVariant?.code === v.code ? '#ffffff' : 'var(--text-secondary)',
                    }}
                  >
                    Mã {v.code}
                  </button>
                ))}
              </div>

              {selectedVariant && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => downloadFile(`MaDe_${selectedVariant.code}.tex`, selectedVariant.tex)}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-white"
                    style={{ background: 'var(--accent-primary)' }}
                  >
                    <Download className="h-3.5 w-3.5" /> Tải .tex
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadFile(
                        `LuyenTap_MaDe_${selectedVariant.code}.html`,
                        exportInteractiveSocraticHtml(selectedVariant.tex, `${docTitle} — Mã ${selectedVariant.code}`),
                        'text/html;charset=utf-8'
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold"
                    style={{ background: 'var(--bg-surface-2)' }}
                  >
                    HTML5 Socratic
                  </button>
                </div>
              )}
            </div>

            {selectedVariant && (
              <>
                <div className="flex flex-wrap gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                  <span>Phân bố đáp án TN:</span>
                  <span><strong>A:</strong> {selectedVariant.mcDistribution.A}</span>
                  <span><strong>B:</strong> {selectedVariant.mcDistribution.B}</span>
                  <span><strong>C:</strong> {selectedVariant.mcDistribution.C}</span>
                  <span><strong>D:</strong> {selectedVariant.mcDistribution.D}</span>
                </div>
                <pre
                  className="tbs-mono max-h-80 overflow-auto rounded-xl p-3 text-xs leading-relaxed"
                  style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                >
                  {selectedVariant.tex}
                </pre>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
