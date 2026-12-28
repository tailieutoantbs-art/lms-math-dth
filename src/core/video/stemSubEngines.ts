import { safeEvaluateMath } from '@core/authoring/casVerifier';
import { parseExTestDocument } from '@core/authoring/exTestParser';
import type { UnifiedQuestion } from '@core/schemas';
import {
  DEFAULT_TRANSFORM,
  createDefaultTracks,
  type Board10ClipData,
  type Board10Node,
  type GeometryElement,
  type TimelineClip,
  type VideoProject,
} from './videoTypes';

/**
 * TBS Math Universe — DTHCut Studio v3 STEM Sub-Engines
 *
 * Includes:
 *  1. Math Diff & LaTeX Canvas Display (`[[...]]` highlights + auto consecutive diff)
 *  2. Vietnamese Geometry Parser & Safe Parametric Graph Evaluator (with parameter `a`)
 *  3. Board10 Dynamic Geometry + `graph` Node Resolver
 *  4. Edit Code JSON Director (`DTHCut.Edit/1` + `Context/Patch`)
 *  5. LMS Slide Importer (Markdown / HTML `<section>`)
 *  6. 1-Click BankQ / Exam-to-Video Bridge!
 */

// ── 1. Math Diff & LaTeX Engine ──────────────────────────────────────────────

export interface MathLineSegment {
  text: string;
  highlighted: boolean;
}

export interface AnalyzedMathLine {
  raw: string;
  cleanLatex: string;
  hasHighlight: boolean;
  segments: MathLineSegment[];
}

export function analyzeMathLines(lines: string[], autoDiff: boolean): AnalyzedMathLine[] {
  const results: AnalyzedMathLine[] = [];
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i] ?? '';
    const manualRe = /\[\[([\s\S]*?)\]\]/g;
    if (manualRe.test(raw)) {
      const segments: MathLineSegment[] = [];
      let last = 0;
      let clean = '';
      manualRe.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = manualRe.exec(raw)) !== null) {
        if (m.index > last) {
          const plain = raw.slice(last, m.index);
          segments.push({ text: plain, highlighted: false });
          clean += plain;
        }
        segments.push({ text: m[1]!, highlighted: true });
        clean += m[1]!;
        last = m.index + m[0].length;
      }
      if (last < raw.length) {
        const tail = raw.slice(last);
        segments.push({ text: tail, highlighted: false });
        clean += tail;
      }
      results.push({ raw, cleanLatex: clean, hasHighlight: true, segments });
      continue;
    }

    if (autoDiff && i > 0) {
      const prevClean = results[i - 1]!.cleanLatex;
      if (raw !== prevClean) {
        // Highlight differing suffix/infix relative to previous line
        let prefixLen = 0;
        while (prefixLen < prevClean.length && prefixLen < raw.length && prevClean[prefixLen] === raw[prefixLen]) {
          prefixLen++;
        }
        const segments: MathLineSegment[] = [];
        if (prefixLen > 0) segments.push({ text: raw.slice(0, prefixLen), highlighted: false });
        if (prefixLen < raw.length) segments.push({ text: raw.slice(prefixLen), highlighted: true });
        results.push({ raw, cleanLatex: raw, hasHighlight: prefixLen < raw.length, segments });
        continue;
      }
    }

    results.push({
      raw,
      cleanLatex: raw,
      hasHighlight: false,
      segments: [{ text: raw, highlighted: false }],
    });
  }
  return results;
}

export function latexToCanvasDisplay(latex: string): string {
  return latex
    .replace(/\$/g, '')
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\(?:d|t)?frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)')
    .replace(/\\sqrt\{([^}]*)\}/g, '√($1)')
    .replace(/\\Leftrightarrow/g, '⇔')
    .replace(/\\Rightarrow/g, '⇒')
    .replace(/\\to|\\rightarrow/g, '→')
    .replace(/\\pm/g, '±')
    .replace(/\\neq|\\ne/g, '≠')
    .replace(/\\leq|\\le/g, '≤')
    .replace(/\\geq|\\ge/g, '≥')
    .replace(/\\infty/g, '∞')
    .replace(/\\pi/g, 'π')
    .replace(/\\Delta/g, 'Δ')
    .replace(/\\alpha/g, 'α')
    .replace(/\\beta/g, 'β')
    .replace(/\\cdot/g, '·')
    .replace(/\\times/g, '×')
    .replace(/\^2\b/g, '²')
    .replace(/\^3\b/g, '³')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// ── 2. Vietnamese Geometry Parser & Safe Parametric Graph Evaluator ─────────

export function evaluateMathExpr(expr: string, x: number, a = 1): number {
  const cleaned = expr.trim();
  if (!cleaned) return Number.NaN;
  // Reject unsafe identifiers/code injection immediately
  if (/(window|document|eval|function|import|fetch|alert|=>|;)/i.test(cleaned)) {
    return Number.NaN;
  }
  const val = safeEvaluateMath(cleaned, { x, a });
  return val === null || !Number.isFinite(val) ? Number.NaN : val;
}

export function findApproximateRoots(
  expr: string,
  a = 1,
  xMin = -6,
  xMax = 6,
  steps = 240
): number[] {
  const roots: number[] = [];
  const dx = (xMax - xMin) / steps;
  let prevX = xMin;
  let prevY = evaluateMathExpr(expr, prevX, a);
  for (let i = 1; i <= steps; i++) {
    const cx = xMin + i * dx;
    const cy = evaluateMathExpr(expr, cx, a);
    if (Number.isFinite(prevY) && Number.isFinite(cy)) {
      if (Math.abs(cy) < 1e-4) {
        if (!roots.some((r) => Math.abs(r - cx) < 0.08)) roots.push(Number(cx.toFixed(2)));
      } else if (prevY * cy < 0) {
        const root = prevX - (prevY * (cx - prevX)) / (cy - prevY);
        if (!roots.some((r) => Math.abs(r - root) < 0.08)) roots.push(Number(root.toFixed(2)));
      }
    }
    prevX = cx;
    prevY = cy;
  }
  return roots;
}

export function findFunctionIntersections(
  expr1: string,
  expr2: string,
  a = 1,
  xMin = -6,
  xMax = 6
): Array<{ x: number; y: number }> {
  const diffExpr = `(${expr1}) - (${expr2})`;
  const xs = findApproximateRoots(diffExpr, a, xMin, xMax, 260);
  return xs
    .map((x) => ({ x, y: Number(evaluateMathExpr(expr1, x, a).toFixed(2)) }))
    .filter((pt) => Number.isFinite(pt.y));
}

export function parseVietnameseGeometry(prompt: string): {
  elements: GeometryElement[];
  stepNotes: string[];
} {
  const elements: GeometryElement[] = [];
  const stepNotes: string[] = [];
  const low = prompt.toLowerCase();

  // Base triangle ABC coordinates in 960x540 space
  const A: [number, number] = [420, 110];
  const B: [number, number] = [240, 410];
  const C: [number, number] = [700, 410];

  if (/tam giác|triangle|abc/i.test(prompt)) {
    elements.push({ kind: 'polygon', id: 'poly_ABC', points: [A, B, C], color: '#38bdf8' });
    elements.push({ kind: 'point', id: 'pt_A', x: A[0], y: A[1], label: 'A', color: '#fbbf24' });
    elements.push({ kind: 'point', id: 'pt_B', x: B[0], y: B[1], label: 'B', color: '#fbbf24' });
    elements.push({ kind: 'point', id: 'pt_C', x: C[0], y: C[1], label: 'C', color: '#fbbf24' });
    stepNotes.push('Bước 1: Dựng tam giác ABC với các đỉnh A, B, C.');
  }

  if (/trung điểm/i.test(low)) {
    const M: [number, number] = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2];
    elements.push({ kind: 'point', id: 'pt_M', x: M[0], y: M[1], label: 'M', color: '#10b981' });
    stepNotes.push('Bước 2: Xác định trung điểm M của cạnh BC.');
    if (/nối\s*a\s*(với|và)?\s*m|trung tuyến\s*am/i.test(low)) {
      elements.push({ kind: 'segment', id: 'seg_AM', x: A[0], y: A[1], x2: M[0], y2: M[1], color: '#10b981' });
      stepNotes.push('Bước 3: Nối đường trung tuyến AM.');
    }
  }

  if (/vuông góc|đường cao|ah/i.test(low)) {
    const H: [number, number] = [A[0], B[1]];
    elements.push({ kind: 'point', id: 'pt_H', x: H[0], y: H[1], label: 'H', color: '#f43f5e' });
    elements.push({ kind: 'segment', id: 'seg_AH', x: A[0], y: A[1], x2: H[0], y2: H[1], color: '#f43f5e' });
    elements.push({ kind: 'right-angle', id: 'ra_H', x: H[0], y: H[1], color: '#f43f5e' });
    stepNotes.push('Bước 4: Hạ đường cao AH vuông góc với cạnh BC tại H (kí hiệu góc vuông).');
  }

  if (/đường tròn|vòng tròn/i.test(low)) {
    const r = Math.hypot(B[0] - A[0], B[1] - A[1]) * 0.55;
    elements.push({ kind: 'circle', id: 'cir_A', x: A[0], y: A[1], r: Math.round(r), color: '#a855f7' });
    stepNotes.push('Bước 5: Vẽ đường tròn tâm A theo bán kính yêu cầu.');
  }

  if (elements.length === 0) {
    elements.push({ kind: 'polygon', id: 'poly_def', points: [A, B, C], color: '#38bdf8' });
    elements.push({ kind: 'point', id: 'pt_A', x: A[0], y: A[1], label: 'A', color: '#fbbf24' });
    stepNotes.push('Dựng hình minh họa cơ bản từ đề bài.');
  }

  return { elements, stepNotes };
}

// ── 3. Board10 Point Resolver (supports path, mid, foot & graph nodes) ──────

export function resolveBoard10Points(
  nodes: Board10Node[],
  timeSec: number
): Map<string, { x: number; y: number }> {
  const coords = new Map<string, { x: number; y: number }>();

  for (const node of nodes) {
    if (node.path && node.path.length > 0) {
      const first = node.path[0]!;
      const last = node.path[node.path.length - 1]!;
      if (timeSec <= first[0]) {
        coords.set(node.id, { x: first[1], y: first[2] });
      } else if (timeSec >= last[0]) {
        coords.set(node.id, { x: last[1], y: last[2] });
      } else {
        for (let i = 0; i < node.path.length - 1; i++) {
          const [t0, x0, y0] = node.path[i]!;
          const [t1, x1, y1] = node.path[i + 1]!;
          if (timeSec >= t0 && timeSec <= t1) {
            const uRaw = (timeSec - t0) / Math.max(0.0001, t1 - t0);
            const u = uRaw * uRaw * (3 - 2 * uRaw);
            coords.set(node.id, { x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u });
            break;
          }
        }
      }
    } else if (node.p) {
      coords.set(node.id, { x: node.p[0], y: node.p[1] });
    }
  }

  for (let pass = 0; pass < 2; pass++) {
    for (const node of nodes) {
      if (node.type === 'mid' && node.refs && node.refs.length >= 2) {
        const a = coords.get(node.refs[0]!);
        const b = coords.get(node.refs[1]!);
        if (a && b) coords.set(node.id, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      } else if (node.type === 'foot' && node.refs && node.refs.length >= 3) {
        const p = coords.get(node.refs[0]!);
        const a = coords.get(node.refs[1]!);
        const b = coords.get(node.refs[2]!);
        if (p && a && b) {
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const lenSq = dx * dx + dy * dy || 1;
          const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
          coords.set(node.id, { x: a.x + t * dx, y: a.y + t * dy });
        }
      }
    }
  }

  return coords;
}

// ── 4. Edit Code (`DTHCut.Edit/1` + `Context/Patch`) ────────────────────────

export interface DthCutEditScene {
  id?: string;
  kind: 'slide' | 'math' | 'geometry' | 'board10';
  durationSec: number;
  title?: string;
  body?: string;
  mathLines?: string[];
  geometryPrompt?: string;
  graphExpr?: string;
  board10?: Board10ClipData;
  subtitle?: string;
  voiceScript?: string;
}

export interface DthCutEditSpec {
  schema: 'DTHCut.Edit/1';
  title: string;
  aspectRatio?: '16:9' | '9:16' | '1:1';
  scenes: DthCutEditScene[];
}

export interface DthCutPatchSpec {
  schema: 'DTHCut.Patch/1';
  ops: Array<
    | { op: 'set_title'; title: string }
    | { op: 'update_clip_duration'; clipId: string; durationSec: number }
    | { op: 'update_subtitle'; clipId: string; text: string }
    | { op: 'append_scene'; scene: DthCutEditScene }
  >;
}

export const EDIT_CODE_TEMPLATES: Array<{ id: string; label: string; spec: DthCutEditSpec }> = [
  {
    id: 'parabola-param',
    label: 'Hàm số Parabol y = a·x² - 2 (Đồ thị tham số a)',
    spec: {
      schema: 'DTHCut.Edit/1',
      title: 'Khảo sát Parabol biến thiên theo tham số a',
      aspectRatio: '16:9',
      scenes: [
        {
          kind: 'slide',
          durationSec: 3.5,
          title: 'Parabol y = a·x² − 2',
          body: 'Quan sát sự thay đổi bề lõm đồ thị khi tham số a quét từ -1.5 đến 2.0.',
          subtitle: 'Hôm nay chúng ta quan sát ảnh hưởng của hệ số a lên đồ thị Parabol.',
          voiceScript: 'Chào các em, hôm nay ta cùng quan sát sự biến thiên của đồ thị Parabol y bằng a nhân x bình trừ 2.',
        },
        {
          kind: 'math',
          durationSec: 4.5,
          mathLines: [
            'y = a x^2 - 2',
            '\\Delta = 0^2 - 4a(-2) = [[8a]]',
            'a > 0 \\Rightarrow \\text{Đồ thị cắt trục hoành tại } [[2 \\text{ điểm phân biệt}]]',
          ],
          subtitle: 'Khi a dương, biệt thức Delta bằng 8a lớn hơn 0 nên đồ thị cắt trục Ox tại hai điểm.',
        },
        {
          kind: 'geometry',
          durationSec: 5,
          geometryPrompt: 'Đồ thị parabol tham số a',
          graphExpr: 'a*x^2 - 2',
          subtitle: 'Quan sát trực quan đường cong đổi chiều khi tham số a vượt qua 0!',
        },
      ],
    },
  },
  {
    id: 'triangle-altitude',
    label: 'Hình học phẳng: Đường cao & Trung tuyến Tam giác',
    spec: {
      schema: 'DTHCut.Edit/1',
      title: 'Trực quan Tam giác ABC — Trung điểm & Đường cao',
      aspectRatio: '16:9',
      scenes: [
        {
          kind: 'geometry',
          durationSec: 6,
          geometryPrompt: 'Cho tam giác ABC, M là trung điểm BC, AH vuông góc BC. Nối A với M. Vẽ đường tròn tâm A bán kính AB.',
          subtitle: 'Ta dựng tam giác ABC, xác định trung điểm M của BC và hạ đường cao AH.',
          voiceScript: 'Ta dựng tam giác A B C, lấy M là trung điểm B C rồi hạ đường cao A H vuông góc với B C.',
        },
      ],
    },
  },
];

export function validateEditCode(rawJson: string): { valid: boolean; error?: string; parsed?: DthCutEditSpec } {
  try {
    const obj = JSON.parse(rawJson) as Partial<DthCutEditSpec>;
    if (!obj || typeof obj !== 'object') return { valid: false, error: 'JSON phải là object hợp lệ.' };
    if (!Array.isArray(obj.scenes) || obj.scenes.length === 0) {
      return { valid: false, error: 'Cần ít nhất 1 cảnh (scenes) trong kịch bản DTHCut.Edit/1.' };
    }
    return {
      valid: true,
      parsed: {
        schema: 'DTHCut.Edit/1',
        title: String(obj.title || 'Dự án DTHCut Edit Code'),
        aspectRatio: obj.aspectRatio === '9:16' || obj.aspectRatio === '1:1' ? obj.aspectRatio : '16:9',
        scenes: obj.scenes,
      },
    };
  } catch (err) {
    return { valid: false, error: err instanceof Error ? err.message : 'Lỗi cú pháp JSON.' };
  }
}

export function compileDthCutEditToProject(spec: DthCutEditSpec): VideoProject {
  const tracks = createDefaultTracks();
  const clips: TimelineClip[] = [];
  let cursor = 0;

  spec.scenes.forEach((sc, idx) => {
    const dur = Math.max(1.5, Number(sc.durationSec) || 4);
    const idBase = sc.id || `sc_${idx + 1}`;
    if (sc.kind === 'slide') {
      clips.push({
        id: `${idBase}_slide`,
        trackId: 'track-media',
        kind: 'slide',
        name: sc.title || `Slide ${idx + 1}`,
        startSec: cursor,
        durationSec: dur,
        transition: 'fade',
        transform: { ...DEFAULT_TRANSFORM },
        volume: 1,
        fadeInSec: 0,
        fadeOutSec: 0,
        slideData: {
          title: sc.title || `Cảnh ${idx + 1}`,
          body: sc.body || '',
          badge: 'DTHCUT.EDIT/1',
          theme: 'midnight',
        },
      });
    } else if (sc.kind === 'math') {
      clips.push({
        id: `${idBase}_math`,
        trackId: 'track-stem',
        kind: 'math',
        name: sc.title || `Toán KaTeX ${idx + 1}`,
        startSec: cursor,
        durationSec: dur,
        transition: 'slide-left',
        transform: { ...DEFAULT_TRANSFORM },
        volume: 1,
        fadeInSec: 0,
        fadeOutSec: 0,
        mathData: {
          lines: sc.mathLines && sc.mathLines.length > 0 ? sc.mathLines : ['a^2 + b^2 = c^2'],
          autoDiff: true,
          theme: 'chalkboard',
        },
      });
    } else if (sc.kind === 'geometry') {
      const parsed = parseVietnameseGeometry(sc.geometryPrompt || '');
      clips.push({
        id: `${idBase}_geo`,
        trackId: 'track-stem',
        kind: 'geometry',
        name: sc.title || `Hình & Đồ thị ${idx + 1}`,
        startSec: cursor,
        durationSec: dur,
        transition: 'fade',
        transform: { ...DEFAULT_TRANSFORM },
        volume: 1,
        fadeInSec: 0,
        fadeOutSec: 0,
        geometryData: {
          prompt: sc.geometryPrompt || '',
          elements: parsed.elements,
          stepNotes: parsed.stepNotes,
          graphExpr: sc.graphExpr,
          paramAFrom: -1.5,
          paramATo: 2.0,
        },
      });
    } else if (sc.kind === 'board10') {
      clips.push({
        id: `${idBase}_board10`,
        trackId: 'track-stem',
        kind: 'board10',
        name: sc.title || `Board10 ${idx + 1}`,
        startSec: cursor,
        durationSec: dur,
        transition: 'fade',
        transform: { ...DEFAULT_TRANSFORM },
        volume: 1,
        fadeInSec: 0,
        fadeOutSec: 0,
        board10Data: sc.board10 ?? { grid: true, unit: 60, nodes: [] },
      });
    }

    if (sc.subtitle) {
      clips.push({
        id: `${idBase}_sub`,
        trackId: 'track-overlay',
        kind: 'subtitle',
        name: `Phụ đề #${idx + 1}`,
        startSec: cursor,
        durationSec: dur,
        transition: 'none',
        transform: { ...DEFAULT_TRANSFORM },
        volume: 1,
        fadeInSec: 0,
        fadeOutSec: 0,
        subtitleText: sc.subtitle,
      });
    }

    if (sc.voiceScript) {
      clips.push({
        id: `${idBase}_voice`,
        trackId: 'track-voice',
        kind: 'voice',
        name: `Giọng đọc #${idx + 1}`,
        startSec: cursor + 0.15,
        durationSec: Math.max(1, dur - 0.3),
        transition: 'none',
        transform: { ...DEFAULT_TRANSFORM },
        volume: 1,
        fadeInSec: 0.15,
        fadeOutSec: 0.2,
        waveform: [0.3, 0.7, 0.55, 0.85, 0.45, 0.68, 0.76, 0.42],
        voiceData: { script: sc.voiceScript, profileId: 'male-mientay-warm' },
      });
    }

    cursor += dur;
  });

  return {
    id: `edit_${Date.now()}`,
    schemaVersion: 'dthcut-project/v3',
    name: spec.title,
    aspectRatio: spec.aspectRatio ?? '16:9',
    fps: 30,
    tracks,
    clips,
    duckMusicLevel: 0.24,
    voiceProfileId: 'male-mientay-warm',
    orthographyFix: true,
    voiceWarmthEq: true,
    updatedAt: Date.now(),
  };
}

export function exportProjectToDthCutContext(project: VideoProject): string {
  return JSON.stringify(
    {
      schema: 'DTHCut.Context/1',
      name: project.name,
      aspectRatio: project.aspectRatio,
      clips: project.clips.map((c) => ({
        id: c.id,
        kind: c.kind,
        name: c.name,
        startSec: c.startSec,
        durationSec: c.durationSec,
        subtitleText: c.subtitleText,
      })),
    },
    null,
    2
  );
}

export function applyDthCutPatchToProject(project: VideoProject, rawPatchJson: string): VideoProject {
  const patch = JSON.parse(rawPatchJson) as DthCutPatchSpec;
  if (patch.schema !== 'DTHCut.Patch/1' || !Array.isArray(patch.ops)) {
    throw new Error('Patch JSON phải có schema "DTHCut.Patch/1" và mảng ops.');
  }
  let next: VideoProject = { ...project, clips: [...project.clips] };
  for (const op of patch.ops) {
    if (op.op === 'set_title') {
      next.name = op.title;
    } else if (op.op === 'update_clip_duration') {
      next.clips = next.clips.map((c) =>
        c.id === op.clipId ? { ...c, durationSec: Math.max(0.5, op.durationSec) } : c
      );
    } else if (op.op === 'update_subtitle') {
      next.clips = next.clips.map((c) => (c.id === op.clipId ? { ...c, subtitleText: op.text } : c));
    } else if (op.op === 'append_scene') {
      const subProj = compileDthCutEditToProject({
        schema: 'DTHCut.Edit/1',
        title: next.name,
        scenes: [op.scene],
      });
      const offset = next.clips.reduce((m, c) => Math.max(m, c.startSec + c.durationSec), 0);
      next.clips = [
        ...next.clips,
        ...subProj.clips.map((c) => ({ ...c, id: `${c.id}_p${Date.now()}`, startSec: c.startSec + offset })),
      ];
    }
  }
  next.updatedAt = Date.now();
  return next;
}

// ── 5. LMS Slide Importer (Markdown / HTML) ──────────────────────────────────

export interface ParsedLmsSlide {
  title: string;
  body: string;
  latexLines: string[];
  notes: string;
}

export const SAMPLE_LMS_MARKDOWN = `# Bài 1: Phương trình bậc hai
Giải phương trình $$ax^2 + bx + c = 0$$ với biệt thức $$\\Delta = b^2 - 4ac$$.
> Ghi chú giảng: Nhấn mạnh điều kiện hệ số a khác 0 trước khi tính Delta.
---
# Bước 2: Công thức nghiệm
Khi $$\\Delta > 0$$ ta có hai nghiệm phân biệt:
$$x_{1,2} = \\frac{-b \\pm \\sqrt{\\Delta}}{2a}$$
> Ghi chú giảng: Chú ý dấu trừ trước hệ số b để học sinh không nhầm lẫn.
---
# Bước 3: Luyện tập nhanh
Áp dụng cho phương trình $$x^2 - 5x + 6 = 0$$ thu được $$x = 2$$ hoặc $$x = 3$$.
> Ghi chú giảng: Kiểm tra lại bằng định lý Vi-ét tổng bằng 5 và tích bằng 6.`;

export function parseLmsContent(raw: string): ParsedLmsSlide[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  // HTML <section> mode
  if (/<section[\s>]/i.test(trimmed)) {
    const sections = [...trimmed.matchAll(/<section[^>]*>([\s\S]*?)<\/section>/gi)];
    return sections.map((m, idx) => {
      const html = m[1]!;
      const titleMatch = html.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i);
      const asideMatch = html.match(/<aside[^>]*>([\s\S]*?)<\/aside>/i);
      const latexLines = [...html.matchAll(/\$\$([\s\S]*?)\$\$/g)].map((x) => x[1]!.trim());
      const body = html
        .replace(/<aside[\s\S]*?<\/aside>/gi, '')
        .replace(/<h[1-3][\s\S]*?<\/h[1-3]>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      return {
        title: titleMatch ? titleMatch[1]!.replace(/<[^>]+>/g, '').trim() : `Slide ${idx + 1}`,
        body,
        latexLines,
        notes: asideMatch ? asideMatch[1]!.replace(/<[^>]+>/g, '').trim() : '',
      };
    });
  }

  // Markdown slides separated by ---
  return trimmed.split(/\n---+\n/).map((chunk, idx) => {
    const lines = chunk.trim().split('\n');
    let title = `Slide ${idx + 1}`;
    const bodyLines: string[] = [];
    const noteLines: string[] = [];
    for (const ln of lines) {
      if (ln.startsWith('#')) title = ln.replace(/^#+\s*/, '').trim();
      else if (ln.trim().startsWith('>')) noteLines.push(ln.replace(/^>\s*(?:Ghi chú giảng:\s*)?/i, '').trim());
      else if (ln.trim()) bodyLines.push(ln.trim());
    }
    const bodyText = bodyLines.join(' ');
    const latexLines = [...bodyText.matchAll(/\$\$([\s\S]*?)\$\$/g)].map((x) => x[1]!.trim());
    return { title, body: bodyText, latexLines, notes: noteLines.join(' ') };
  });
}

export function buildProjectFromLmsSlides(
  slides: ParsedLmsSlide[],
  projectName = 'Bài giảng từ Slide LMS',
  slideDuration = 5
): VideoProject {
  const scenes: DthCutEditScene[] = slides.map((s) => ({
    kind: s.latexLines.length >= 2 ? 'math' : 'slide',
    durationSec: slideDuration,
    title: s.title,
    body: s.body,
    mathLines: s.latexLines.length > 0 ? s.latexLines : [s.title],
    subtitle: s.notes || s.title,
    voiceScript: s.notes || `${s.title}. ${s.body.replace(/\$\$/g, '')}`,
  }));
  return compileDthCutEditToProject({
    schema: 'DTHCut.Edit/1',
    title: projectName,
    aspectRatio: '16:9',
    scenes,
  });
}

// ── 6. 1-Click Cross-Zone Bridge: BankQ Question / Active Exam -> Video ─────

export function buildVideoProjectFromQuestion(q: UnifiedQuestion): VideoProject {
  const stemClean = q.stem.replace(/\[(?:Hình|SVG|Video|YouTube):[^\]]+\]/gi, '').trim();
  const explainClean = (q.explain || `Đáp án chuẩn là ${q.answer}.`).trim();
  const explainSentences = explainClean
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const mathLines = [
    ...explainSentences.slice(0, 4).map((s) => s.replace(/^\$|\$$/g, '')),
    `\\Rightarrow \\text{Đáp án chính xác: } [[${q.answer}]]`,
  ];

  const scenes: DthCutEditScene[] = [
    {
      kind: 'slide',
      durationSec: 4.5,
      title: `Chữa câu ${q.id} (Toán ${q.grade} · ${q.level})`,
      body: stemClean.slice(0, 260),
      subtitle: `Đề bài: ${stemClean.replace(/\$/g, '').slice(0, 140)}`,
      voiceScript: `Chào các em, thầy sẽ hướng dẫn giải nhanh câu ${q.id} môn Toán lớp ${q.grade}. ${stemClean.replace(/\$/g, '')}`,
    },
    {
      kind: 'math',
      durationSec: 6.5,
      title: 'Lời giải chi tiết từng bước',
      mathLines,
      subtitle: explainClean.replace(/\$/g, '').slice(0, 180),
      voiceScript: `Hướng dẫn giải chi tiết: ${explainClean.replace(/\$/g, '')} Vậy đáp án chính xác là ${q.answer}.`,
    },
  ];

  return compileDthCutEditToProject({
    schema: 'DTHCut.Edit/1',
    title: `Video Chữa bài ${q.id} — Toán ${q.grade}`,
    aspectRatio: '16:9',
    scenes,
  });
}

export function buildVideoProjectFromExamTex(examTitle: string, examTex: string): VideoProject {
  const parsed = parseExTestDocument(examTex);
  if (parsed.length === 0) {
    return compileDthCutEditToProject({
      schema: 'DTHCut.Edit/1',
      title: `Video Chữa đề ${examTitle}`,
      scenes: [{ kind: 'slide', durationSec: 4, title: examTitle, body: 'Đề thi chưa có khối \\begin{ex}...' }],
    });
  }

  const scenes: DthCutEditScene[] = [
    {
      kind: 'slide',
      durationSec: 3.5,
      title: `Chữa đề: ${examTitle}`,
      body: `Gồm ${parsed.length} câu hỏi chuẩn CV 7991 · Tạo tự động 1 chạm từ Phân khu 1 sang DTHCut v3.`,
      subtitle: `Chào mừng các em đến với video chữa nhanh bộ đề ${examTitle}.`,
      voiceScript: `Chào mừng các em đến với video hướng dẫn chữa nhanh bộ đề ${examTitle} gồm ${parsed.length} câu hỏi trọng tâm.`,
    },
  ];

  parsed.slice(0, 6).forEach((q, idx) => {
    const stemPlain = q.stem.replace(/\$/g, '').slice(0, 180);
    const ans =
      q.kind === 'MC'
        ? q.choices.find((c) => c.isTrue)?.label ?? 'A'
        : q.kind === 'TF'
          ? q.choices.map((c) => (c.isTrue ? 'Đ' : 'S')).join('-')
          : q.shortAns || 'Xem lời giải';
    scenes.push({
      kind: 'math',
      durationSec: 5.5,
      title: `Câu ${idx + 1} (${q.kind})`,
      mathLines: [
        `\\text{Câu ${idx + 1}: } ${stemPlain.slice(0, 90)}`,
        ...(q.solution
          ? q.solution
              .split(/\n+/)
              .map((l) => l.replace(/\\begin\{itemchoice\}|\\end\{itemchoice\}|\\itemch/g, '').trim())
              .filter(Boolean)
              .slice(0, 2)
          : []),
        `\\Rightarrow \\text{Đáp án: } [[${ans}]]`,
      ],
      subtitle: `Câu ${idx + 1}: Đáp án chuẩn là ${ans}.`,
      voiceScript: `Tiếp theo là câu số ${idx + 1}. Đáp án chính xác là ${ans}.`,
    });
  });

  return compileDthCutEditToProject({
    schema: 'DTHCut.Edit/1',
    title: `Video Chữa đề · ${examTitle}`,
    aspectRatio: '16:9',
    scenes,
  });
}
