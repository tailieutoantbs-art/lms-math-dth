import { safeEvaluateMath } from './casVerifier';

/**
 * TBS Math Universe — Unified Math Figures, 3D Parametric Geometry,
 * Variation Table (BBT), Function Grapher & GDPT 2018 Grouped Statistics Engine.
 */

export interface BbtPoint {
  x: number;
  xLabel: string;
  y: number;
  yLabel: string;
  kind: 'extrema' | 'asymptote';
}

export interface BbtAnalysisResult {
  expr: string;
  xMin: number;
  xMax: number;
  criticalPoints: BbtPoint[];
  signs: Array<'+' | '-'>;
  svgTable: string;
  svgGraph: string;
  tkzTabLatex: string;
  tikzGraphLatex: string;
}

function fmtNum(v: number): string {
  if (!Number.isFinite(v)) return v > 0 ? '+∞' : '-∞';
  const rounded = Math.round(v * 100) / 100;
  if (Math.abs(rounded) < 1e-6) return '0';
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
}

/**
 * Numerically analyzes y = f(x) on [xMin, xMax] to produce a textbook SVG Variation Table,
 * Cartesian Graph SVG, and copy-ready `tkz-tab` + TikZ LaTeX code.
 */
export function analyzeFunctionForBbt(
  expr: string,
  xMin = -4,
  xMax = 4
): BbtAnalysisResult {
  const f = (x: number) => safeEvaluateMath(expr, { x });
  const df = (x: number) => {
    const h = 1e-4;
    const f1 = f(x + h);
    const f0 = f(x - h);
    if (f1 === null || f0 === null) return null;
    return (f1 - f0) / (2 * h);
  };

  // Scan for derivative sign changes (critical points) and vertical asymptotes
  const steps = 320;
  const dx = (xMax - xMin) / steps;
  const rawCrit: BbtPoint[] = [];

  for (let i = 1; i < steps; i++) {
    const x1 = xMin + (i - 1) * dx;
    const x2 = xMin + i * dx;
    const y1 = f(x1);
    const y2 = f(x2);
    const d1 = df(x1);
    const d2 = df(x2);

    // Detect jump/asymptote
    if (y1 !== null && y2 !== null && Math.abs(y2 - y1) > 40 && Math.sign(y1) !== Math.sign(y2)) {
      const xm = (x1 + x2) / 2;
      if (!rawCrit.some((p) => Math.abs(p.x - xm) < 0.15)) {
        rawCrit.push({ x: xm, xLabel: fmtNum(xm), y: NaN, yLabel: '||', kind: 'asymptote' });
      }
      continue;
    }

    if (d1 !== null && d2 !== null && d1 * d2 <= 0 && Math.abs(d1) < 1e4 && Math.abs(d2) < 1e4) {
      // Refine root via bisection
      let lo = x1;
      let hi = x2;
      let dLo = d1;
      for (let it = 0; it < 18; it++) {
        const mid = (lo + hi) / 2;
        const dMid = df(mid);
        if (dMid === null) break;
        if (dLo * dMid <= 0) hi = mid;
        else {
          lo = mid;
          dLo = dMid;
        }
      }
      const root = (lo + hi) / 2;
      const yRoot = f(root);
      if (yRoot !== null && !rawCrit.some((p) => Math.abs(p.x - root) < 0.12)) {
        rawCrit.push({
          x: root,
          xLabel: fmtNum(root),
          y: yRoot,
          yLabel: fmtNum(yRoot),
          kind: 'extrema',
        });
      }
    }
  }

  rawCrit.sort((a, b) => a.x - b.x);
  const crit = rawCrit.slice(0, 5);

  // Sample derivative signs on each interval
  const boundaries = [xMin, ...crit.map((c) => c.x), xMax];
  const signs: Array<'+' | '-'> = [];
  for (let i = 0; i < boundaries.length - 1; i++) {
    const mid = (boundaries[i]! + boundaries[i + 1]!) / 2;
    const slope = df(mid);
    signs.push(slope !== null && slope >= 0 ? '+' : '-');
  }

  // Build textbook SVG Variation Table
  const colW = 84;
  const totalCols = crit.length * 2 + 3;
  const W = Math.max(420, 72 + totalCols * (colW / 2));
  const H = 165;
  const xStart = 64;
  const spanW = W - xStart - 20;

  const xPositions: number[] = [];
  const xLabels = ['-∞', ...crit.map((c) => c.xLabel), '+∞'];
  for (let i = 0; i < xLabels.length; i++) {
    xPositions.push(xStart + 18 + (i * (spanW - 36)) / Math.max(1, xLabels.length - 1));
  }

  let tableBody = `
    <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="8" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
    <line x1="${xStart}" y1="1" x2="${xStart}" y2="${H - 1}" stroke="#94a3b8" stroke-width="1.2"/>
    <line x1="1" y1="36" x2="${W - 1}" y2="36" stroke="#94a3b8" stroke-width="1.2"/>
    <line x1="1" y1="74" x2="${W - 1}" y2="74" stroke="#94a3b8" stroke-width="1.2"/>
    <text x="32" y="23" text-anchor="middle" font-size="13" font-style="italic" font-weight="700" fill="#0f172a">x</text>
    <text x="32" y="59" text-anchor="middle" font-size="13" font-style="italic" font-weight="700" fill="#0f172a">y'</text>
    <text x="32" y="124" text-anchor="middle" font-size="13" font-style="italic" font-weight="700" fill="#0f172a">y</text>
  `;

  xLabels.forEach((lbl, i) => {
    const px = xPositions[i]!;
    tableBody += `<text x="${px}" y="23" text-anchor="middle" font-size="12" fill="#0f172a">${lbl}</text>`;
    if (i > 0 && i < xLabels.length - 1) {
      const pt = crit[i - 1]!;
      if (pt.kind === 'asymptote') {
        tableBody += `<line x1="${px - 2}" y1="36" x2="${px - 2}" y2="${H - 2}" stroke="#ef4444" stroke-width="1.2"/>`;
        tableBody += `<line x1="${px + 2}" y1="36" x2="${px + 2}" y2="${H - 2}" stroke="#ef4444" stroke-width="1.2"/>`;
      } else {
        tableBody += `<text x="${px}" y="59" text-anchor="middle" font-size="12" font-weight="700" fill="#1d4ed8">0</text>`;
      }
    }
  });

  // Signs & variation arrows
  signs.forEach((sgn, i) => {
    const x1 = xPositions[i]!;
    const x2 = xPositions[i + 1]!;
    const xm = (x1 + x2) / 2;
    tableBody += `<text x="${xm}" y="59" text-anchor="middle" font-size="14" font-weight="700" fill="${sgn === '+' ? '#059669' : '#dc2626'}">${sgn}</text>`;
    const yStart = sgn === '+' ? 142 : 96;
    const yEnd = sgn === '+' ? 96 : 142;
    tableBody += `<line x1="${x1 + 16}" y1="${yStart}" x2="${x2 - 16}" y2="${yEnd}" stroke="#1d4ed8" stroke-width="1.8" marker-end="url(#bbtArrow)"/>`;
  });

  // Node labels on y row
  xLabels.forEach((_, i) => {
    const px = xPositions[i]!;
    let lbl = '';
    let yCoord = 120;
    if (i === 0) {
      const s = signs[0] ?? '+';
      lbl = s === '+' ? '-∞' : '+∞';
      yCoord = s === '+' ? 150 : 92;
    } else if (i === xLabels.length - 1) {
      const s = signs[signs.length - 1] ?? '+';
      lbl = s === '+' ? '+∞' : '-∞';
      yCoord = s === '+' ? 92 : 150;
    } else {
      const pt = crit[i - 1]!;
      if (pt.kind !== 'asymptote') {
        lbl = pt.yLabel;
        const prevSign = signs[i - 1] ?? '+';
        yCoord = prevSign === '+' ? 92 : 150;
      }
    }
    if (lbl) {
      tableBody += `<text x="${px}" y="${yCoord}" text-anchor="middle" font-size="11.5" font-weight="600" fill="#0f172a">${lbl}</text>`;
    }
  });

  const svgTable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="height:auto;display:block">
    <defs><marker id="bbtArrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,1 L7,4 L0,7 Z" fill="#1d4ed8"/></marker></defs>
    ${tableBody}
  </svg>`;

  // Build SVG Function Graph
  const GW = 360;
  const GH = 250;
  const yMin = -6;
  const yMax = 6;
  const mapX = (x: number) => ((x - xMin) / (xMax - xMin)) * (GW - 40) + 20;
  const mapY = (y: number) => GH - 20 - ((y - yMin) / (yMax - yMin)) * (GH - 40);

  let gridSvg = '';
  for (let gx = Math.ceil(xMin); gx <= Math.floor(xMax); gx++) {
    const px = mapX(gx);
    gridSvg += `<line x1="${px}" y1="15" x2="${px}" y2="${GH - 15}" stroke="#e2e8f0" stroke-width="0.8"/>`;
  }
  for (let gy = Math.ceil(yMin); gy <= Math.floor(yMax); gy++) {
    const py = mapY(gy);
    gridSvg += `<line x1="15" y1="${py}" x2="${GW - 15}" y2="${py}" stroke="#e2e8f0" stroke-width="0.8"/>`;
  }

  const originX = mapX(0);
  const originY = mapY(0);
  const paths: string[] = [];
  let curPts: string[] = [];
  let prevY: number | null = null;
  for (let i = 0; i <= 260; i++) {
    const x = xMin + (i / 260) * (xMax - xMin);
    const y = f(x);
    if (y === null || y < yMin - 4 || y > yMax + 4 || (prevY !== null && Math.abs(y - prevY) > 6)) {
      if (curPts.length > 1) paths.push(`M ${curPts.join(' L ')}`);
      curPts = [];
    } else {
      curPts.push(`${mapX(x).toFixed(1)},${mapY(y).toFixed(1)}`);
    }
    prevY = y;
  }
  if (curPts.length > 1) paths.push(`M ${curPts.join(' L ')}`);

  const critDots = crit
    .filter((c) => c.kind === 'extrema' && c.y >= yMin && c.y <= yMax)
    .map(
      (c) =>
        `<circle cx="${mapX(c.x).toFixed(1)}" cy="${mapY(c.y).toFixed(1)}" r="4" fill="#dc2626" stroke="#fff" stroke-width="1.5"/>`
    )
    .join('');

  const svgGraph = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GW} ${GH}" width="100%" style="height:auto;display:block">
    <rect x="0" y="0" width="${GW}" height="${GH}" rx="10" fill="#ffffff" stroke="#cbd5e1"/>
    ${gridSvg}
    <line x1="15" y1="${originY}" x2="${GW - 12}" y2="${originY}" stroke="#334155" stroke-width="1.4"/>
    <line x1="${originX}" y1="${GH - 15}" x2="${originX}" y2="12" stroke="#334155" stroke-width="1.4"/>
    <text x="${GW - 14}" y="${originY - 6}" font-size="11" font-style="italic" fill="#0f172a">x</text>
    <text x="${originX + 6}" y="20" font-size="11" font-style="italic" fill="#0f172a">y</text>
    <text x="${originX - 10}" y="${originY + 12}" font-size="10" fill="#475569">O</text>
    ${paths.map((d) => `<path d="${d}" fill="none" stroke="#1d4ed8" stroke-width="2.2" stroke-linecap="round"/>`).join('')}
    ${critDots}
  </svg>`;

  const tkzInit = `$-\infty$, ${crit.map((c) => `$${c.xLabel}$`).join(', ')}${crit.length ? ', ' : ''}$+\infty$`;
  const tkzLine = `, ${signs.join(', 0, ')},`;
  const tkzTabLatex = `\\begin{tikzpicture}
\\tkzTabInit[lgt=1.2,espcl=2.2]
{$x$/0.8, $y'$/0.8, $y$/2}
{${tkzInit}}
\\tkzTabLine{${tkzLine}}
\\tkzTabVar{${signs[0] === '+' ? '-/$-\\infty$' : '+/$+\\infty$'}, ${crit.map((c, idx) => `${signs[idx] === '+' ? '+' : '-'}/$${c.yLabel}$`).join(', ')}${crit.length ? ', ' : ''}${signs[signs.length - 1] === '+' ? '+/$+\\infty$' : '-/$-\\infty$'}}
\\end{tikzpicture}`;

  const tikzGraphLatex = `\\begin{tikzpicture}[scale=0.8,>=stealth]
\\draw[->](${xMin},0)--(${xMax},0) node[below]{$x$};
\\draw[->](0,-4)--(0,4) node[left]{$y$};
\\draw[smooth,samples=120,domain=${xMin}:${xMax},blue,thick] plot(\\x,{${expr.replace(/\^/g, '^')}});
\\end{tikzpicture}`;

  return {
    expr,
    xMin,
    xMax,
    criticalPoints: crit,
    signs,
    svgTable,
    svgGraph,
    tkzTabLatex,
    tikzGraphLatex,
  };
}

export type Solid3DPreset =
  | 'pyramid-quad'
  | 'pyramid-tri'
  | 'prism-tri'
  | 'cube'
  | 'cone'
  | 'cylinder'
  | 'oxyz';

interface Vec3 {
  x: number;
  y: number;
  z: number;
  label?: string;
}

/**
 * Projects 3D math geometry presets into crisp SVG + TikZ LaTeX with interactive yaw/pitch rotation.
 */
export function render3DGeometryFigure(
  preset: Solid3DPreset,
  yawDeg = 28,
  pitchDeg = 20
): { title: string; svg: string; tikz: string } {
  const yaw = (yawDeg * Math.PI) / 180;
  const pitch = (pitchDeg * Math.PI) / 180;

  const project = (v: Vec3): [number, number] => {
    const rx = v.x * Math.cos(yaw) - v.y * Math.sin(yaw);
    const ry = v.x * Math.sin(yaw) + v.y * Math.cos(yaw);
    const rz = v.z;
    const py = ry * Math.sin(pitch) - rz * Math.cos(pitch);
    return [180 + rx * 62, 145 + py * 62];
  };

  let title = '';
  let vertices: Vec3[] = [];
  let solidEdges: Array<[number, number]> = [];
  let dashedEdges: Array<[number, number]> = [];

  switch (preset) {
    case 'pyramid-quad':
      title = 'Hình chóp S.ABCD (SA ⊥ đáy)';
      vertices = [
        { x: -1.3, y: -1, z: -0.9, label: 'A' },
        { x: 1.3, y: -1, z: -0.9, label: 'B' },
        { x: 1.5, y: 1.1, z: -0.9, label: 'C' },
        { x: -1.1, y: 1.1, z: -0.9, label: 'D' },
        { x: -1.3, y: -1, z: 1.5, label: 'S' },
      ];
      solidEdges = [[4, 1], [4, 2], [4, 3], [1, 2], [2, 3]];
      dashedEdges = [[4, 0], [0, 1], [0, 3], [0, 2], [1, 3]];
      break;
    case 'pyramid-tri':
      title = 'Hình chóp tam giác S.ABC';
      vertices = [
        { x: -1.4, y: -0.8, z: -0.9, label: 'A' },
        { x: 1.4, y: -0.6, z: -0.9, label: 'B' },
        { x: 0.1, y: 1.3, z: -0.9, label: 'C' },
        { x: -0.2, y: -0.1, z: 1.5, label: 'S' },
      ];
      solidEdges = [[3, 0], [3, 1], [3, 2], [0, 2], [1, 2]];
      dashedEdges = [[0, 1]];
      break;
    case 'prism-tri':
      title = "Lăng trụ tam giác ABC.A'B'C'";
      vertices = [
        { x: -1.2, y: -0.8, z: -1, label: 'A' },
        { x: 1.2, y: -0.8, z: -1, label: 'B' },
        { x: 0, y: 1.1, z: -1, label: 'C' },
        { x: -1.2, y: -0.8, z: 1.1, label: "A'" },
        { x: 1.2, y: -0.8, z: 1.1, label: "B'" },
        { x: 0, y: 1.1, z: 1.1, label: "C'" },
      ];
      solidEdges = [[0, 2], [1, 2], [3, 4], [4, 5], [5, 3], [0, 3], [1, 4], [2, 5]];
      dashedEdges = [[0, 1]];
      break;
    case 'cube':
      title = "Hình lập phương ABCD.A'B'C'D'";
      vertices = [
        { x: -1, y: -1, z: -1, label: 'A' },
        { x: 1, y: -1, z: -1, label: 'B' },
        { x: 1, y: 1, z: -1, label: 'C' },
        { x: -1, y: 1, z: -1, label: 'D' },
        { x: -1, y: -1, z: 1, label: "A'" },
        { x: 1, y: -1, z: 1, label: "B'" },
        { x: 1, y: 1, z: 1, label: "C'" },
        { x: -1, y: 1, z: 1, label: "D'" },
      ];
      solidEdges = [[1, 2], [2, 3], [4, 5], [5, 6], [6, 7], [7, 4], [1, 5], [2, 6], [3, 7]];
      dashedEdges = [[0, 1], [0, 3], [0, 4]];
      break;
    case 'cone':
      title = 'Hình nón đỉnh S, tâm O';
      vertices = [
        { x: 0, y: 0, z: -0.9, label: 'O' },
        { x: 0, y: 0, z: 1.4, label: 'S' },
        { x: -1.3, y: 0, z: -0.9, label: 'A' },
        { x: 1.3, y: 0, z: -0.9, label: 'B' },
      ];
      solidEdges = [[1, 2], [1, 3]];
      dashedEdges = [[1, 0], [0, 3]];
      break;
    case 'cylinder':
      title = "Hình trụ tròn xoay tâm O, O'";
      vertices = [
        { x: 0, y: 0, z: -1, label: 'O' },
        { x: 0, y: 0, z: 1, label: "O'" },
        { x: -1.2, y: 0, z: -1, label: 'A' },
        { x: 1.2, y: 0, z: -1, label: 'B' },
        { x: -1.2, y: 0, z: 1, label: "A'" },
        { x: 1.2, y: 0, z: 1, label: "B'" },
      ];
      solidEdges = [[2, 4], [3, 5]];
      dashedEdges = [[0, 1], [0, 3]];
      break;
    case 'oxyz':
      title = 'Hệ trục tọa độ Oxyz';
      vertices = [
        { x: 0, y: 0, z: 0, label: 'O' },
        { x: 1.7, y: 0, z: 0, label: 'x' },
        { x: 0, y: 1.7, z: 0, label: 'y' },
        { x: 0, y: 0, z: 1.6, label: 'z' },
        { x: 1, y: 1, z: 1, label: 'M(1;1;1)' },
      ];
      solidEdges = [[0, 1], [0, 2], [0, 3], [0, 4]];
      dashedEdges = [];
      break;
  }

  const pts = vertices.map(project);
  const drawEdge = ([a, b]: [number, number], dashed: boolean) => {
    const [x1, y1] = pts[a]!;
    const [x2, y2] = pts[b]!;
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${dashed ? '#64748b' : '#1d4ed8'}" stroke-width="${dashed ? '1.4' : '2'}" ${dashed ? 'stroke-dasharray="5 4"' : ''}/>`;
  };

  let extraCurve = '';
  if (preset === 'cone' || preset === 'cylinder') {
    const [ox, oy] = pts[0]!;
    extraCurve += `<ellipse cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" rx="76" ry="22" fill="none" stroke="#1d4ed8" stroke-width="1.8"/>`;
    if (preset === 'cylinder') {
      const [ox2, oy2] = pts[1]!;
      extraCurve += `<ellipse cx="${ox2.toFixed(1)}" cy="${oy2.toFixed(1)}" rx="76" ry="22" fill="none" stroke="#1d4ed8" stroke-width="1.8"/>`;
    }
  }

  const labelsSvg = vertices
    .map((v, i) => {
      const [px, py] = pts[i]!;
      return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3" fill="#0f172a"/><text x="${(px + 6).toFixed(1)}" y="${(py - 5).toFixed(1)}" font-size="12" font-weight="700" fill="#0f172a">${v.label ?? ''}</text>`;
    })
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 270" width="100%" style="height:auto;display:block">
    <rect x="0" y="0" width="360" height="270" rx="10" fill="#ffffff" stroke="#cbd5e1"/>
    ${extraCurve}
    ${dashedEdges.map((e) => drawEdge(e, true)).join('')}
    ${solidEdges.map((e) => drawEdge(e, false)).join('')}
    ${labelsSvg}
  </svg>`;

  const tikzCoords = vertices
    .map((v, i) => {
      const [px, py] = pts[i]!;
      const name = (v.label || `P${i}`).replace(/[^a-zA-Z0-9]/g, '');
      return `\\coordinate (${name}) at (${((px - 180) / 45).toFixed(2)},${((145 - py) / 45).toFixed(2)});`;
    })
    .join('\n');

  const tikz = `\\begin{tikzpicture}[scale=1,line join=round]
${tikzCoords}
${solidEdges.map(([a, b]) => `\\draw[thick] (${(vertices[a]!.label || `P${a}`).replace(/[^a-zA-Z0-9]/g, '')})--(${(vertices[b]!.label || `P${b}`).replace(/[^a-zA-Z0-9]/g, '')});`).join('\n')}
${dashedEdges.map(([a, b]) => `\\draw[dashed] (${(vertices[a]!.label || `P${a}`).replace(/[^a-zA-Z0-9]/g, '')})--(${(vertices[b]!.label || `P${b}`).replace(/[^a-zA-Z0-9]/g, '')});`).join('\n')}
\\end{tikzpicture}`;

  return { title, svg, tikz };
}

export interface GroupedStatClass {
  left: number;
  right: number;
  freq: number;
}

export interface GroupedStatsResult {
  n: number;
  mean: number;
  variance: number;
  stdDev: number;
  q1: number;
  median: number;
  q3: number;
  iqr: number;
  mode: number;
  latexTable: string;
}

/**
 * GDPT 2018 Grouped Data Statistics Calculator (Lớp 11 & Lớp 12).
 */
export function computeGroupedStats(classes: GroupedStatClass[]): GroupedStatsResult {
  const valid = classes.filter((c) => c.right > c.left && c.freq >= 0);
  const n = valid.reduce((s, c) => s + c.freq, 0);
  if (n <= 0 || valid.length === 0) {
    return { n: 0, mean: 0, variance: 0, stdDev: 0, q1: 0, median: 0, q3: 0, iqr: 0, mode: 0, latexTable: '' };
  }

  const mid = (c: GroupedStatClass) => (c.left + c.right) / 2;
  const mean = valid.reduce((s, c) => s + mid(c) * c.freq, 0) / n;
  const variance = valid.reduce((s, c) => s + c.freq * Math.pow(mid(c) - mean, 2), 0) / n;
  const stdDev = Math.sqrt(variance);

  const quantile = (p: number): number => {
    const target = p * n;
    let cf = 0;
    for (const c of valid) {
      if (cf + c.freq >= target && c.freq > 0) {
        return c.left + ((target - cf) / c.freq) * (c.right - c.left);
      }
      cf += c.freq;
    }
    return valid[valid.length - 1]!.right;
  };

  const q1 = quantile(0.25);
  const median = quantile(0.5);
  const q3 = quantile(0.75);
  const iqr = q3 - q1;

  // Mode class
  let mIdx = 0;
  valid.forEach((c, idx) => {
    if (c.freq > valid[mIdx]!.freq) mIdx = idx;
  });
  const mc = valid[mIdx]!;
  const prevF = mIdx > 0 ? valid[mIdx - 1]!.freq : 0;
  const nextF = mIdx + 1 < valid.length ? valid[mIdx + 1]!.freq : 0;
  const denom = mc.freq - prevF + (mc.freq - nextF);
  const mode = denom > 0 ? mc.left + ((mc.freq - prevF) / denom) * (mc.right - mc.left) : mid(mc);

  const cols = valid.map(() => 'c').join('|');
  const row1 = valid.map((c) => `$[${c.left}; ${c.right})$`).join(' & ');
  const row2 = valid.map((c) => String(c.freq)).join(' & ');
  const latexTable = `\\begin{tabular}{|l|${cols}|}
\\hline
Nhóm & ${row1} \\\\
\\hline
Tần số & ${row2} \\\\
\\hline
\\end{tabular}`;

  return { n, mean, variance, stdDev, q1, median, q3, iqr, mode, latexTable };
}
