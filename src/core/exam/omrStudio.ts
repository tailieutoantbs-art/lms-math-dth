import {
  gradeObjectiveAnswers,
  type ExamCodeAnswerKey,
  type ScoringConfig,
} from './scoringEngine';

/**
 * TBS Math Universe — Unified OMR Vector Sheet Studio & Canvas CV Scanner (Phase 3)
 *
 * Unifies:
 *  - 3 printable A4 CV 7991 templates from `CHAM DIEM WEB` (1-page compact, 2-page 90p essay, 3-part OMR)
 *  - Vector OMR templates from `tbs-stex-studio-v2` (12-4-6, 18-4-6, 20-4-6, 40 MCQ)
 *  - Client-side Canvas CV bubble reader with 4-corner bilinear homography & adaptive threshold
 */

export type OmrTemplateId =
  | 'cv7991_a4_1page'
  | 'cv7991_a4_2pages'
  | 'thpt2025_12_4_6'
  | 'thpt2025_18_4_6'
  | 'thpt2025_20_4_6'
  | 'classic_40_mc';

export interface OmrTemplateSpec {
  id: OmrTemplateId;
  name: string;
  description: string;
  mcCap: number;
  tfCap: number;
  saCap: number;
  hasEssayLines: boolean;
  essayLinesCount: number;
}

export const OMR_SHEET_TEMPLATES: OmrTemplateSpec[] = [
  {
    id: 'cv7991_a4_1page',
    name: 'Mẫu CV 7991 • A4 Gọn 1 Mặt (45p)',
    description: '12 TN · 2 Đ/S · 4 TLN + 12 dòng Tự luận gọn trong 1 trang A4 (tối ưu chụp 1 ảnh chấm AI).',
    mcCap: 12,
    tfCap: 2,
    saCap: 4,
    hasEssayLines: true,
    essayLinesCount: 12,
  },
  {
    id: 'cv7991_a4_2pages',
    name: 'Mẫu CV 7991 • A4 2 Mặt Chuẩn (90p)',
    description: 'Mặt 1: 12 TN · 4 Đ/S · 6 TLN + nhận xét GV. Mặt 2: Giấy Tự luận 24 dòng kẻ.',
    mcCap: 12,
    tfCap: 4,
    saCap: 6,
    hasEssayLines: true,
    essayLinesCount: 24,
  },
  {
    id: 'thpt2025_12_4_6',
    name: 'Phiếu OMR THPT 2025 • 12 TN · 4 Đ/S · 6 TLN',
    description: 'Chuẩn đề minh họa Toán THPT 2025 của Bộ GD&ĐT kèm 4 chốt định vị góc.',
    mcCap: 12,
    tfCap: 4,
    saCap: 6,
    hasEssayLines: false,
    essayLinesCount: 0,
  },
  {
    id: 'thpt2025_18_4_6',
    name: 'Phiếu OMR 3 Phần • 18 TN · 4 Đ/S · 6 TLN',
    description: 'Phù hợp kiểm tra giữa kỳ / cuối kỳ Toán & KHTN khối 10–12.',
    mcCap: 18,
    tfCap: 4,
    saCap: 6,
    hasEssayLines: false,
    essayLinesCount: 0,
  },
  {
    id: 'thpt2025_20_4_6',
    name: 'Phiếu OMR Mở rộng • 20 TN · 4 Đ/S · 6 TLN',
    description: 'Bố cục 2 cột thoáng dễ tô, tối ưu quét Camera CV.',
    mcCap: 20,
    tfCap: 4,
    saCap: 6,
    hasEssayLines: false,
    essayLinesCount: 0,
  },
  {
    id: 'classic_40_mc',
    name: 'Phiếu OMR Cổ điển • 40 Câu Trắc nghiệm',
    description: 'Dùng cho khảo sát nhanh, đánh giá năng lực hoặc kiểm tra 100% trắc nghiệm.',
    mcCap: 40,
    tfCap: 0,
    saCap: 0,
    hasEssayLines: false,
    essayLinesCount: 0,
  },
];

export interface CornerPoint {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
}

export interface OmrCorners {
  tl: CornerPoint;
  tr: CornerPoint;
  br: CornerPoint;
  bl: CornerPoint;
}

export const DEFAULT_OMR_CORNERS: OmrCorners = {
  tl: { x: 0.05, y: 0.05 },
  tr: { x: 0.95, y: 0.05 },
  br: { x: 0.95, y: 0.95 },
  bl: { x: 0.05, y: 0.95 },
};

/**
 * Generates printable HTML A4 Answer Sheet (Student blank OR Teacher Key with red filled bubbles).
 */
export function buildPrintableAnswerSheetHtml(params: {
  template: OmrTemplateSpec;
  schoolName: string;
  examTitle: string;
  examCode: string;
  durationMinutes: number;
  teacherKeyMode: boolean;
  includeFiducials: boolean;
  answerKey?: ExamCodeAnswerKey;
}): string {
  const { template, schoolName, examTitle, examCode, durationMinutes, teacherKeyMode, includeFiducials, answerKey } = params;

  const bubble = (label: string, filled: boolean) =>
    `<span style="display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:999px;border:1.3px solid ${filled ? '#dc2626' : '#0f172a'};background:${filled ? '#dc2626' : '#fff'};color:${filled ? '#fff' : '#0f172a'};font-size:10px;font-weight:700;margin:0 2px">${label}</span>`;

  const mcRows = Array.from({ length: template.mcCap }, (_, i) => {
    const qNum = i + 1;
    const ans = answerKey?.p1Mc[i]?.toUpperCase();
    return `<div style="display:flex;align-items:center;gap:6px;padding:3px 0;font-size:11px">
      <strong style="width:24px">${qNum}.</strong>
      ${['A', 'B', 'C', 'D'].map((lt) => bubble(lt, teacherKeyMode && ans === lt)).join('')}
    </div>`;
  }).join('');

  const tfRows =
    template.tfCap > 0
      ? Array.from({ length: template.tfCap }, (_, i) => {
          const qNum = i + 1;
          const ans = (answerKey?.p2Tf[i] ?? '').toUpperCase().replace(/[^ĐSDTF]/g, '');
          return `<div style="border:1px solid #cbd5e1;border-radius:6px;padding:6px;font-size:11px">
            <div style="font-weight:700;margin-bottom:4px">Câu ${qNum}</div>
            ${['a', 'b', 'c', 'd']
              .map((lt, j) => {
                const isTrue = ans[j] === 'Đ' || ans[j] === 'D' || ans[j] === 'T';
                const isFalse = ans[j] === 'S' || ans[j] === 'F';
                return `<div style="display:flex;align-items:center;gap:6px;margin:2px 0">
                  <strong style="width:16px">${lt})</strong>
                  ${bubble('Đ', teacherKeyMode && isTrue)}
                  ${bubble('S', teacherKeyMode && isFalse)}
                </div>`;
              })
              .join('')}
          </div>`;
        }).join('')
      : '';

  const saRows =
    template.saCap > 0
      ? Array.from({ length: template.saCap }, (_, i) => {
          const qNum = i + 1;
          const val = teacherKeyMode ? (answerKey?.p3Sa[i] ?? '') : '';
          const chars = val.padEnd(4, ' ').slice(0, 4).split('');
          return `<div style="border:1px solid #cbd5e1;border-radius:6px;padding:6px;font-size:11px">
            <div style="font-weight:700;margin-bottom:4px">Câu ${qNum}</div>
            <div style="display:flex;gap:3px">
              ${chars
                .map(
                  (c) =>
                    `<span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:24px;border:1.3px solid #0f172a;font-weight:700;color:${teacherKeyMode ? '#dc2626' : '#0f172a'}">${c.trim()}</span>`
                )
                .join('')}
            </div>
          </div>`;
        }).join('')
      : '';

  const essaySection = template.hasEssayLines
    ? `<div style="${template.id === 'cv7991_a4_2pages' ? 'page-break-before:always;padding-top:8px;' : 'margin-top:10px;'}">
        <div style="font-size:12px;font-weight:700;margin-bottom:6px">PHẦN IV. TỰ LUẬN (Trình bày rõ từng bước giải)</div>
        ${Array.from({ length: template.essayLinesCount })
          .map(() => `<div style="height:22px;border-bottom:1px dotted #94a3b8"></div>`)
          .join('')}
      </div>`
    : '';

  const fiducials = includeFiducials
    ? `<div style="position:absolute;top:10px;left:10px;width:16px;height:16px;background:#000"></div>
       <div style="position:absolute;top:10px;right:10px;width:16px;height:16px;background:#000"></div>
       <div style="position:absolute;bottom:10px;left:10px;width:16px;height:16px;background:#000"></div>
       <div style="position:absolute;bottom:10px;right:10px;width:16px;height:16px;background:#000"></div>`
    : '';

  return `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><title>${examTitle} — ${template.name}</title>
<style>
  @page { size: A4 portrait; margin: 10mm; }
  body { font-family: 'Times New Roman', serif; margin: 0; color: #0f172a; background: #fff; }
  .sheet { position: relative; max-width: 794px; margin: 0 auto; padding: 28px 32px; border: 1px solid #cbd5e1; }
  @media print { .sheet { border: none; padding: 24px 28px; } }
</style></head><body>
<div class="sheet">
  ${fiducials}
  <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:10px">
    <div>
      <div style="font-size:12px;font-weight:700">${schoolName}</div>
      <div style="font-size:15px;font-weight:800;margin-top:2px">${examTitle}</div>
      <div style="font-size:11px;color:#475569">${template.name} · Thời gian: ${durationMinutes} phút</div>
    </div>
    <div style="text-align:right;font-size:12px">
      <div style="border:1.5px solid #0f172a;padding:4px 10px;font-weight:800">MÃ ĐỀ: ${examCode}</div>
      <div style="margin-top:4px;font-size:11px">${teacherKeyMode ? '<b style="color:#dc2626">PHIẾU ĐÁP ÁN GIÁO VIÊN</b>' : 'Điểm: .......... / 10'}</div>
    </div>
  </div>
  <div style="display:grid;grid-template-columns:2fr 1fr 1fr;gap:8px;font-size:12px;margin-bottom:10px">
    <div>Họ và tên: ..................................................</div>
    <div>Lớp: ......................</div>
    <div>SBD: ......................</div>
  </div>
  <div style="font-size:12px;font-weight:700;margin-bottom:4px">PHẦN I. TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN (${template.mcCap} câu)</div>
  <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px 10px;margin-bottom:10px">${mcRows}</div>
  ${template.tfCap > 0 ? `<div style="font-size:12px;font-weight:700;margin-bottom:4px">PHẦN II. TRẮC NGHIỆM ĐÚNG / SAI (${template.tfCap} câu)</div><div style="display:grid;grid-template-columns:repeat(${Math.min(4, template.tfCap)},1fr);gap:8px;margin-bottom:10px">${tfRows}</div>` : ''}
  ${template.saCap > 0 ? `<div style="font-size:12px;font-weight:700;margin-bottom:4px">PHẦN III. TRẢ LỜI NGẮN (${template.saCap} câu — tối đa 4 ký tự)</div><div style="display:grid;grid-template-columns:repeat(${Math.min(6, template.saCap)},1fr);gap:8px;margin-bottom:10px">${saRows}</div>` : ''}
  ${essaySection}
</div></body></html>`;
}

export interface OmrScanResult {
  detectedMc: Record<number, string>;
  confidence: number;
  p1: number;
  wrongP1: number[];
  maxObjectivePoints: number;
  flags: string[];
}

/**
 * Bilinearly maps normalized sheet coordinates `(u, v)` into pixel coordinates using 4 corner handles.
 */
export function bilinearMapPoint(
  corners: OmrCorners,
  u: number,
  v: number,
  width: number,
  height: number
): { x: number; y: number } {
  const topX = corners.tl.x + (corners.tr.x - corners.tl.x) * u;
  const topY = corners.tl.y + (corners.tr.y - corners.tl.y) * u;
  const botX = corners.bl.x + (corners.br.x - corners.bl.x) * u;
  const botY = corners.bl.y + (corners.br.y - corners.bl.y) * u;
  return {
    x: (topX + (botX - topX) * v) * width,
    y: (topY + (botY - topY) * v) * height,
  };
}

/**
 * Samples pixel darkness (0..255, higher = darker ink) in a circular patch on ImageData.
 */
function sampleBubbleDarkness(data: ImageData, cx: number, cy: number, radiusPx: number): number {
  const { width, height, data: px } = data;
  const x0 = Math.max(0, Math.floor(cx - radiusPx));
  const x1 = Math.min(width - 1, Math.ceil(cx + radiusPx));
  const y0 = Math.max(0, Math.floor(cy - radiusPx));
  const y1 = Math.min(height - 1, Math.ceil(cy + radiusPx));

  let sum = 0;
  let count = 0;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy > radiusPx * radiusPx) continue;
      const idx = (y * width + x) * 4;
      const lum = 0.299 * px[idx]! + 0.587 * px[idx + 1]! + 0.114 * px[idx + 2]!;
      sum += 255 - lum;
      count++;
    }
  }
  return count > 0 ? sum / count : 0;
}

/**
 * Performs real local Canvas Computer Vision OMR scanning for Part I MCQ bubbles
 * using 4 user-calibrated corners & adaptive darkness threshold.
 */
export function scanOmrCanvasGrid(params: {
  imageData: ImageData;
  corners: OmrCorners;
  key: ExamCodeAnswerKey;
  config: ScoringConfig;
  darknessThreshold: number; // 40..200, default ~105
}): OmrScanResult {
  const { imageData, corners, key, config, darknessThreshold } = params;
  const mcCount = Math.max(1, key.p1Mc.length);
  const cols = 4;
  const rowsPerCol = Math.ceil(mcCount / cols);
  const detectedMc: Record<number, string> = {};
  const flags: string[] = [];
  let confidentItems = 0;

  for (let i = 0; i < mcCount; i++) {
    const qNum = i + 1;
    const col = Math.floor(i / rowsPerCol);
    const row = i % rowsPerCol;

    // Standardized Part I grid region inside fiducial box: u in [0.06..0.94], v in [0.24..0.52]
    const colBaseU = 0.08 + col * 0.225;
    const v = 0.26 + (row / Math.max(1, rowsPerCol)) * 0.24;

    const scores = ['A', 'B', 'C', 'D'].map((letter, optIdx) => {
      const u = colBaseU + 0.045 + optIdx * 0.038;
      const pt = bilinearMapPoint(corners, u, v, imageData.width, imageData.height);
      const dark = sampleBubbleDarkness(imageData, pt.x, pt.y, Math.max(3, Math.round(imageData.width * 0.008)));
      return { letter, dark };
    });

    scores.sort((a, b) => b.dark - a.dark);
    const top = scores[0]!;
    const second = scores[1]!;

    if (top.dark >= darknessThreshold && top.dark - second.dark >= 18) {
      detectedMc[qNum] = top.letter;
      confidentItems++;
    } else if (top.dark >= darknessThreshold) {
      detectedMc[qNum] = top.letter;
      flags.push(`Câu ${qNum} tô mờ hoặc chọn >1 ô (${top.letter}/${second.letter})`);
    } else {
      flags.push(`Câu ${qNum} chưa phát hiện ô tô rõ`);
    }
  }

  const graded = gradeObjectiveAnswers({
    mcAnswers: detectedMc,
    tfAnswers: {},
    saAnswers: {},
    key,
    config,
  });

  return {
    detectedMc,
    confidence: Math.round((confidentItems / mcCount) * 100) / 100,
    p1: graded.p1,
    wrongP1: graded.wrongP1,
    maxObjectivePoints: graded.maxObjectivePoints,
    flags,
  };
}

/**
 * Generates a synthetic filled OMR canvas for testing & verifying the CV scanner end-to-end.
 */
export function renderSyntheticTestOmrCanvas(
  key: ExamCodeAnswerKey,
  overrideAnswers?: Record<number, string>
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 1100;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 4 black corner fiducial markers matching DEFAULT_OMR_CORNERS
  ctx.fillStyle = '#000000';
  for (const pt of Object.values(DEFAULT_OMR_CORNERS)) {
    ctx.fillRect(pt.x * canvas.width - 10, pt.y * canvas.height - 10, 20, 20);
  }

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`PHIẾU OMR MẪU KIỂM THỬ — MÃ ĐỀ ${key.code}`, 150, 110);

  const mcCount = Math.max(1, key.p1Mc.length);
  const rowsPerCol = Math.ceil(mcCount / 4);
  const letters = ['A', 'B', 'C', 'D'];

  for (let i = 0; i < mcCount; i++) {
    const qNum = i + 1;
    const col = Math.floor(i / rowsPerCol);
    const row = i % rowsPerCol;
    const colBaseU = 0.08 + col * 0.225;
    const v = 0.26 + (row / Math.max(1, rowsPerCol)) * 0.24;
    const chosen = (overrideAnswers?.[qNum] ?? key.p1Mc[i] ?? 'A').toUpperCase();

    letters.forEach((lt, optIdx) => {
      const u = colBaseU + 0.045 + optIdx * 0.038;
      const pt = bilinearMapPoint(DEFAULT_OMR_CORNERS, u, v, canvas.width, canvas.height);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 9, 0, Math.PI * 2);
      if (lt === chosen) {
        ctx.fillStyle = '#111827';
        ctx.fill();
      } else {
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    });
  }

  return canvas;
}
