/* ============================================================================
 * VUI HỌC TOÁN TBS — PARAMETRIC MATH SVG STUDIO (KHỐI 5 – KHỐI 12)
 * Zero-code textbook-grade SVG generator adapting visuals by difficulty tier:
 *   - 'easy'   (NB): Color highlights, explicit lengths/coordinates/right-angle
 *   - 'medium' (TH): Clean exam diagram, hidden answers, variable labels (x, h)
 *   - 'hard'   (VD/VDC): Real-world modeling overlays & advanced geometry
 * ============================================================================ */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&#39;');
  }

  function svgWrap(inner, w, h) {
    const W = w || 420, H = h || 260;
    return `<svg viewBox='0 0 ${W} ${H}' xmlns='http://www.w3.org/2000/svg'><rect width='${W}' height='${H}' rx='14' fill='#ffffff'/>${inner}</svg>`;
  }

  function axesMarkup(cx, cy, step, W, H, showGrid) {
    let g = '';
    if (showGrid) {
      for (let x = cx % step; x < W - 16; x += step) {
        g += `<line x1='${x}' y1='16' x2='${x}' y2='${H - 16}' stroke='#e2e8f0' stroke-width='1'/>`;
      }
      for (let y = cy % step; y < H - 16; y += step) {
        g += `<line x1='16' y1='${y}' x2='${W - 16}' y2='${y}' stroke='#e2e8f0' stroke-width='1'/>`;
      }
    }
    g += `<line x1='20' y1='${cy}' x2='${W - 18}' y2='${cy}' stroke='#334155' stroke-width='1.8'/>`;
    g += `<polygon points='${W - 14},${cy} ${W - 22},${cy - 4} ${W - 22},${cy + 4}' fill='#334155'/>`;
    g += `<line x1='${cx}' y1='${H - 16}' x2='${cx}' y2='18' stroke='#334155' stroke-width='1.8'/>`;
    g += `<polygon points='${cx},14 ${cx - 4},22 ${cx + 4},22' fill='#334155'/>`;
    g += `<text x='${W - 24}' y='${cy - 8}' font-family='sans-serif' font-size='13' font-weight='bold' fill='#334155'>x</text>`;
    g += `<text x='${cx + 8}' y='28' font-family='sans-serif' font-size='13' font-weight='bold' fill='#334155'>y</text>`;
    g += `<text x='${cx - 14}' y='${cy + 15}' font-family='sans-serif' font-size='12' fill='#475569'>O</text>`;
    return g;
  }

  const TEMPLATES = [
    {
      id: 'parabola',
      name: '📈 Đồ thị Parabol / Cổng Vòm',
      grades: 'Khối 9–12',
      fields: [
        { key: 'a', label: 'Hệ số a', type: 'number', def: 1, step: 0.5 },
        { key: 'b', label: 'Hệ số b', type: 'number', def: -2, step: 1 },
        { key: 'c', label: 'Hệ số c', type: 'number', def: -1, step: 1 },
        { key: 'caption', label: 'Nhãn hàm / đề', type: 'text', def: 'y = ax² + bx + c' }
      ],
      render(p, tier) {
        const a = Number(p.a) || 1, b = Number(p.b) || 0, c = Number(p.c) || 0;
        const W = 420, H = 260, cx = 210, cy = 140, step = 28;
        let out = axesMarkup(cx, cy, step, W, H, tier !== 'hard');
        // Ticks
        for (let i = -5; i <= 5; i++) {
          if (i === 0) continue;
          const tx = cx + i * step;
          out += `<line x1='${tx}' y1='${cy - 3}' x2='${tx}' y2='${cy + 3}' stroke='#475569' stroke-width='1.2'/>`;
          if (tier === 'easy' || Math.abs(i) <= 3) {
            out += `<text x='${tx - 4}' y='${cy + 15}' font-family='sans-serif' font-size='10' fill='#64748b'>${i}</text>`;
          }
        }
        // Sample parabola
        const pts = [];
        for (let sx = 28; sx <= W - 28; sx += 3) {
          const x = (sx - cx) / step;
          const y = a * x * x + b * x + c;
          const sy = cy - y * step;
          if (sy >= 12 && sy <= H - 12) pts.push(`${sx.toFixed(1)},${sy.toFixed(1)}`);
        }
        if (tier === 'hard') {
          // Real-world arch shading for modeling problems
          if (pts.length > 2) {
            const first = pts[0].split(',')[0], last = pts[pts.length - 1].split(',')[0];
            out += `<polygon points='${first},${cy} ${pts.join(' ')} ${last},${cy}' fill='#dbeafe' fill-opacity='0.55'/>`;
          }
        }
        if (pts.length > 1) {
          out += `<polyline points='${pts.join(' ')}' fill='none' stroke='#2563eb' stroke-width='3' stroke-linecap='round'/>`;
        }
        const vx = -b / (2 * a), vy = a * vx * vx + b * vx + c;
        const svx = cx + vx * step, svy = cy - vy * step;
        if (svx > 30 && svx < W - 30 && svy > 20 && svy < H - 20) {
          out += `<line x1='${svx.toFixed(1)}' y1='${cy}' x2='${svx.toFixed(1)}' y2='${svy.toFixed(1)}' stroke='#ef4444' stroke-width='1.3' stroke-dasharray='4,3'/>`;
          out += `<line x1='${cx}' y1='${svy.toFixed(1)}' x2='${svx.toFixed(1)}' y2='${svy.toFixed(1)}' stroke='#ef4444' stroke-width='1.3' stroke-dasharray='4,3'/>`;
          out += `<circle cx='${svx.toFixed(1)}' cy='${svy.toFixed(1)}' r='4.8' fill='#ef4444'/>`;
          if (tier === 'easy') {
            const lbl = `I(${Number(vx.toFixed(1))}; ${Number(vy.toFixed(1))})`;
            out += `<text x='${(svx + 8).toFixed(1)}' y='${(svy + (a > 0 ? 15 : -8)).toFixed(1)}' font-family='sans-serif' font-size='13' font-weight='bold' fill='#dc2626'>${esc(lbl)}</text>`;
          } else if (tier === 'hard') {
            out += `<text x='${(svx + 8).toFixed(1)}' y='${(svy - 8).toFixed(1)}' font-family='sans-serif' font-size='13' font-weight='bold' fill='#b91c1c'>Đỉnh H = ?</text>`;
          } else {
            out += `<text x='${(svx + 8).toFixed(1)}' y='${(svy + 14).toFixed(1)}' font-family='sans-serif' font-size='12' font-weight='bold' fill='#dc2626'>I</text>`;
          }
        }
        out += `<text x='26' y='32' font-family='sans-serif' font-size='13' font-weight='bold' fill='#1d4ed8'>${esc(p.caption || 'y = ax² + bx + c')}</text>`;
        return svgWrap(out, W, H);
      }
    },
    {
      id: 'cubic',
      name: '〰️ Đồ thị Hàm Bậc 3 (Cực trị)',
      grades: 'Khối 12',
      fields: [
        { key: 'a', label: 'Hệ số a', type: 'number', def: 1, step: 0.5 },
        { key: 'x1', label: 'Điểm cực trị x₁', type: 'number', def: -1, step: 1 },
        { key: 'x2', label: 'Điểm cực trị x₂', type: 'number', def: 1, step: 1 },
        { key: 'caption', label: 'Nhãn đồ thị', type: 'text', def: 'Đồ thị y = f(x)' }
      ],
      render(p, tier) {
        // f'(x) = 3a(x - x1)(x - x2) => f(x) = a*x^3 - 1.5*a*(x1+x2)*x^2 + 3*a*x1*x2*x
        const a = (Number(p.a) || 1) * 0.5, x1 = Number(p.x1) || -1, x2 = Number(p.x2) || 1;
        const W = 420, H = 260, cx = 210, cy = 135, step = 36;
        let out = axesMarkup(cx, cy, step, W, H, tier === 'easy');
        const f = (x) => a * x * x * x - 1.5 * a * (x1 + x2) * x * x + 3 * a * x1 * x2 * x;
        const pts = [];
        for (let sx = 36; sx <= W - 36; sx += 2.5) {
          const x = (sx - cx) / step;
          const sy = cy - f(x) * step;
          if (sy >= 16 && sy <= H - 16) pts.push(`${sx.toFixed(1)},${sy.toFixed(1)}`);
        }
        if (pts.length > 1) out += `<polyline points='${pts.join(' ')}' fill='none' stroke='#7c3aed' stroke-width='3'/>`;
        [x1, x2].forEach((xr, i) => {
          const sy = cy - f(xr) * step, sx = cx + xr * step;
          if (sy > 18 && sy < H - 18) {
            out += `<line x1='${sx.toFixed(1)}' y1='${cy}' x2='${sx.toFixed(1)}' y2='${sy.toFixed(1)}' stroke='#94a3b8' stroke-width='1.3' stroke-dasharray='4,3'/>`;
            out += `<circle cx='${sx.toFixed(1)}' cy='${sy.toFixed(1)}' r='4.5' fill='#f59e0b' stroke='#b45309' stroke-width='1.5'/>`;
            out += `<text x='${(sx - 6).toFixed(1)}' y='${cy + 16}' font-family='sans-serif' font-size='12' font-weight='bold' fill='#334155'>${xr}</text>`;
            if (tier === 'easy') {
              out += `<text x='${(sx + 8).toFixed(1)}' y='${(sy - 6).toFixed(1)}' font-family='sans-serif' font-size='12' font-weight='bold' fill='#b45309'>${i === 0 ? 'CĐ' : 'CT'} (${xr}; ${Number(f(xr).toFixed(1))})</text>`;
            }
          }
        });
        out += `<text x='24' y='30' font-family='sans-serif' font-size='13' font-weight='bold' fill='#6d28d9'>${esc(p.caption || 'Đồ thị y = f(x)')}</text>`;
        return svgWrap(out, W, H);
      }
    },
    {
      id: 'right_triangle',
      name: '📐 Tam Giác Vuông / Bài Toán Tháp',
      grades: 'Khối 5–10',
      fields: [
        { key: 'ab', label: 'Cạnh đứng AB', type: 'text', def: '6 cm' },
        { key: 'ac', label: 'Cạnh đáy AC', type: 'text', def: '8 cm' },
        { key: 'bc', label: 'Cạnh huyền BC', type: 'text', def: '10 cm' },
        { key: 'angle', label: 'Góc C', type: 'text', def: '37°' }
      ],
      render(p, tier) {
        const W = 420, H = 260;
        const Ax = 95, Ay = 215, Bx = 95, By = 55, Cx = 335, Cy = 215;
        let out = '';
        if (tier === 'hard') {
          // Real-world Tower / Ladder modeling
          out += `<rect x='66' y='55' width='29' height='160' fill='#e2e8f0' stroke='#475569' stroke-width='1.6'/>`;
          out += `<line x1='35' y1='215' x2='385' y2='215' stroke='#16a34a' stroke-width='3'/>`;
        }
        out += `<polygon points='${Ax},${Ay} ${Bx},${By} ${Cx},${Cy}' fill='${tier === 'easy' ? '#dbeafe' : '#f8fafc'}' stroke='#1e293b' stroke-width='2.6'/>`;
        // Right angle mark
        out += `<polyline points='${Ax},${Ay - 18} ${Ax + 18},${Ay - 18} ${Ax + 18},${Ay}' fill='none' stroke='#ef4444' stroke-width='2'/>`;
        // Angle C arc
        out += `<path d='M ${Cx - 38} ${Cy} A 38 38 0 0 1 ${Cx - 31} ${Cy - 21}' fill='none' stroke='#0284c7' stroke-width='2'/>`;
        out += `<text x='${Ax - 18}' y='${Ay + 16}' font-family='sans-serif' font-size='14' font-weight='bold' fill='#0f172a'>A</text>`;
        out += `<text x='${Bx - 16}' y='${By - 6}' font-family='sans-serif' font-size='14' font-weight='bold' fill='#0f172a'>B</text>`;
        out += `<text x='${Cx + 8}' y='${Cy + 16}' font-family='sans-serif' font-size='14' font-weight='bold' fill='#0f172a'>C</text>`;
        // Labels adapted by difficulty tier
        const lblAB = tier === 'hard' ? 'h = ?' : esc(p.ab || 'a');
        const lblAC = esc(p.ac || 'b');
        const lblBC = tier === 'medium' ? 'x = ?' : esc(p.bc || 'c');
        out += `<text x='${Ax - 54}' y='${(Ay + By) / 2}' font-family='sans-serif' font-size='13' font-weight='bold' fill='#2563eb'>${lblAB}</text>`;
        out += `<text x='${(Ax + Cx) / 2 - 16}' y='${Ay + 24}' font-family='sans-serif' font-size='13' font-weight='bold' fill='#0d9488'>${lblAC}</text>`;
        out += `<text x='${(Bx + Cx) / 2 + 12}' y='${(By + Cy) / 2 - 8}' font-family='sans-serif' font-size='13' font-weight='bold' fill='#dc2626'>${lblBC}</text>`;
        if (p.angle) {
          out += `<text x='${Cx - 72}' y='${Cy - 10}' font-family='sans-serif' font-size='12' font-weight='bold' fill='#0369a1'>${esc(p.angle)}</text>`;
        }
        return svgWrap(out, W, H);
      }
    },
    {
      id: 'circle',
      name: '⭕ Đường Tròn (O; R) & Dây Cung',
      grades: 'Khối 5, 9, 10',
      fields: [
        { key: 'r', label: 'Bán kính R', type: 'text', def: 'R = 5 cm' },
        { key: 'chord', label: 'Dây AB', type: 'text', def: 'AB = 8 cm' },
        { key: 'angle', label: 'Góc ở tâm AOB', type: 'text', def: '106°' }
      ],
      render(p, tier) {
        const W = 420, H = 260, ox = 210, oy = 132, R = 88;
        const ax = ox - 68, ay = oy + 56, bx = ox + 68, by = oy + 56, mx = ox, my = oy + 56;
        let out = `<circle cx='${ox}' cy='${oy}' r='${R}' fill='${tier === 'easy' ? '#eff6ff' : '#ffffff'}' stroke='#1d4ed8' stroke-width='2.6'/>`;
        out += `<line x1='${ox}' y1='${oy}' x2='${ax}' y2='${ay}' stroke='#0f172a' stroke-width='2'/>`;
        out += `<line x1='${ox}' y1='${oy}' x2='${bx}' y2='${by}' stroke='#0f172a' stroke-width='2'/>`;
        out += `<line x1='${ax}' y1='${ay}' x2='${bx}' y2='${by}' stroke='#0d9488' stroke-width='2.6'/>`;
        if (tier !== 'easy') {
          out += `<line x1='${ox}' y1='${oy}' x2='${mx}' y2='${my}' stroke='#ef4444' stroke-width='1.8' stroke-dasharray='4,3'/>`;
          out += `<polyline points='${mx},${my - 11} ${mx + 11},${my - 11} ${mx + 11},${my}' fill='none' stroke='#ef4444' stroke-width='1.5'/>`;
          out += `<text x='${mx + 8}' y='${(oy + my) / 2}' font-family='sans-serif' font-size='12' font-weight='bold' fill='#dc2626'>${tier === 'hard' ? 'd = ?' : 'H'}</text>`;
        }
        out += `<circle cx='${ox}' cy='${oy}' r='4' fill='#ef4444'/>`;
        out += `<text x='${ox - 6}' y='${oy - 10}' font-family='sans-serif' font-size='14' font-weight='bold' fill='#0f172a'>O</text>`;
        out += `<text x='${ax - 18}' y='${ay + 8}' font-family='sans-serif' font-size='14' font-weight='bold' fill='#0f172a'>A</text>`;
        out += `<text x='${bx + 8}' y='${by + 8}' font-family='sans-serif' font-size='14' font-weight='bold' fill='#0f172a'>B</text>`;
        out += `<text x='${ox - 68}' y='${oy + 18}' font-family='sans-serif' font-size='12' font-weight='bold' fill='#1d4ed8'>${esc(p.r || 'R')}</text>`;
        out += `<text x='${ox - 28}' y='${ay + 22}' font-family='sans-serif' font-size='12' font-weight='bold' fill='#0f766e'>${esc(p.chord || 'AB')}</text>`;
        if (p.angle && tier === 'easy') {
          out += `<text x='${ox - 14}' y='${oy + 26}' font-family='sans-serif' font-size='12' font-weight='bold' fill='#b45309'>${esc(p.angle)}</text>`;
        }
        return svgWrap(out, W, H);
      }
    },
    {
      id: 'pyramid',
      name: '🔺 Hình Chóp 3D S.ABCD (Nét Đứt)',
      grades: 'Khối 8, 11, 12',
      fields: [
        { key: 'h', label: 'Chiều cao SA', type: 'text', def: 'a√3' },
        { key: 'base', label: 'Cạnh đáy AB', type: 'text', def: 'a' },
        { key: 'note', label: 'Ghi chú hình', type: 'text', def: 'SA ⊥ (ABCD)' }
      ],
      render(p, tier) {
        const W = 420, H = 260;
        const S = [145, 36], A = [145, 162], B = [92, 222], C = [282, 222], D = [335, 162];
        let out = '';
        if (tier === 'easy') {
          out += `<polygon points='${A} ${B} ${C} ${D}' fill='#eff6ff' fill-opacity='0.8'/>`;
        }
        // Hidden dashed edges: SA, AB, AD, AC
        out += `<line x1='${S[0]}' y1='${S[1]}' x2='${A[0]}' y2='${A[1]}' stroke='#dc2626' stroke-width='2' stroke-dasharray='6,4'/>`;
        out += `<line x1='${A[0]}' y1='${A[1]}' x2='${B[0]}' y2='${B[1]}' stroke='#475569' stroke-width='1.8' stroke-dasharray='6,4'/>`;
        out += `<line x1='${A[0]}' y1='${A[1]}' x2='${D[0]}' y2='${D[1]}' stroke='#475569' stroke-width='1.8' stroke-dasharray='6,4'/>`;
        if (tier === 'hard') {
          out += `<line x1='${A[0]}' y1='${A[1]}' x2='${C[0]}' y2='${C[1]}' stroke='#0284c7' stroke-width='1.6' stroke-dasharray='5,4'/>`;
        }
        // Solid edges: SB, SC, SD, BC, CD
        out += `<line x1='${S[0]}' y1='${S[1]}' x2='${B[0]}' y2='${B[1]}' stroke='#0f172a' stroke-width='2.4'/>`;
        out += `<line x1='${S[0]}' y1='${S[1]}' x2='${C[0]}' y2='${C[1]}' stroke='#0f172a' stroke-width='2.4'/>`;
        out += `<line x1='${S[0]}' y1='${S[1]}' x2='${D[0]}' y2='${D[1]}' stroke='#0f172a' stroke-width='2.4'/>`;
        out += `<line x1='${B[0]}' y1='${B[1]}' x2='${C[0]}' y2='${C[1]}' stroke='#0f172a' stroke-width='2.4'/>`;
        out += `<line x1='${C[0]}' y1='${C[1]}' x2='${D[0]}' y2='${D[1]}' stroke='#0f172a' stroke-width='2.4'/>`;
        // Right angle at A
        out += `<polyline points='${A[0]},${A[1] - 14} ${A[0] + 14},${A[1] - 14} ${A[0] + 14},${A[1]}' fill='none' stroke='#dc2626' stroke-width='1.6'/>`;
        out += `<text x='${S[0] - 6}' y='${S[1] - 8}' font-family='sans-serif' font-size='14' font-weight='bold' fill='#0f172a'>S</text>`;
        out += `<text x='${A[0] - 18}' y='${A[1] - 4}' font-family='sans-serif' font-size='14' font-weight='bold' fill='#0f172a'>A</text>`;
        out += `<text x='${B[0] - 18}' y='${B[1] + 12}' font-family='sans-serif' font-size='14' font-weight='bold' fill='#0f172a'>B</text>`;
        out += `<text x='${C[0] + 6}' y='${C[1] + 14}' font-family='sans-serif' font-size='14' font-weight='bold' fill='#0f172a'>C</text>`;
        out += `<text x='${D[0] + 8}' y='${D[1] + 5}' font-family='sans-serif' font-size='14' font-weight='bold' fill='#0f172a'>D</text>`;
        out += `<text x='${S[0] + 10}' y='${(S[1] + A[1]) / 2 + 4}' font-family='sans-serif' font-size='13' font-weight='bold' fill='#dc2626'>${esc(p.h || 'h')}</text>`;
        out += `<text x='${(B[0] + C[0]) / 2 - 8}' y='${C[1] + 20}' font-family='sans-serif' font-size='13' font-weight='bold' fill='#2563eb'>${esc(p.base || 'a')}</text>`;
        if (p.note) out += `<text x='22' y='28' font-family='sans-serif' font-size='12' font-weight='bold' fill='#475569'>${esc(p.note)}</text>`;
        return svgWrap(out, W, H);
      }
    },
    {
      id: 'box3d',
      name: '🧊 Hình Hộp Chữ Nhật / Khối Voxel',
      grades: 'Khối 5, 7, 12',
      fields: [
        { key: 'l', label: 'Chiều dài', type: 'text', def: '6 cm' },
        { key: 'w', label: 'Chiều rộng', type: 'text', def: '4 cm' },
        { key: 'h', label: 'Chiều cao', type: 'text', def: '3 cm' }
      ],
      render(p, tier) {
        const W = 420, H = 260;
        const x = 105, y = 100, bw = 170, bh = 110, dx = 55, dy = -42;
        let out = '';
        // Faces
        out += `<polygon points='${x},${y} ${x + bw},${y} ${x + bw + dx},${y + dy} ${x + dx},${y + dy}' fill='${tier === 'easy' ? '#bae6fd' : '#f1f5f9'}' stroke='#0f172a' stroke-width='2.2'/>`;
        out += `<polygon points='${x + bw},${y} ${x + bw + dx},${y + dy} ${x + bw + dx},${y + bh + dy} ${x + bw},${y + bh}' fill='${tier === 'easy' ? '#93c5fd' : '#e2e8f0'}' stroke='#0f172a' stroke-width='2.2'/>`;
        out += `<rect x='${x}' y='${y}' width='${bw}' height='${bh}' fill='${tier === 'easy' ? '#dbeafe' : '#ffffff'}' stroke='#0f172a' stroke-width='2.4'/>`;
        // Hidden back edges
        out += `<line x1='${x + dx}' y1='${y + dy}' x2='${x + dx}' y2='${y + bh + dy}' stroke='#64748b' stroke-width='1.5' stroke-dasharray='5,4'/>`;
        out += `<line x1='${x}' y1='${y + bh}' x2='${x + dx}' y2='${y + bh + dy}' stroke='#64748b' stroke-width='1.5' stroke-dasharray='5,4'/>`;
        out += `<line x1='${x + dx}' y1='${y + bh + dy}' x2='${x + bw + dx}' y2='${y + bh + dy}' stroke='#64748b' stroke-width='1.5' stroke-dasharray='5,4'/>`;
        // Voxel grid lines in easy mode (great for Grade 5!)
        if (tier === 'easy') {
          for (let i = 1; i < 4; i++) out += `<line x1='${x + (bw / 4) * i}' y1='${y}' x2='${x + (bw / 4) * i}' y2='${y + bh}' stroke='#3b82f6' stroke-opacity='0.45' stroke-width='1.2'/>`;
          for (let j = 1; j < 3; j++) out += `<line x1='${x}' y1='${y + (bh / 3) * j}' x2='${x + bw}' y2='${y + (bh / 3) * j}' stroke='#3b82f6' stroke-opacity='0.45' stroke-width='1.2'/>`;
        }
        out += `<text x='${x + bw / 2 - 18}' y='${y + bh + 24}' font-family='sans-serif' font-size='13' font-weight='bold' fill='#1d4ed8'>${esc(p.l || 'a')}</text>`;
        out += `<text x='${x + bw + dx / 2 + 8}' y='${y + bh + dy / 2 + 12}' font-family='sans-serif' font-size='13' font-weight='bold' fill='#0f766e'>${esc(p.w || 'b')}</text>`;
        out += `<text x='${x - 52}' y='${y + bh / 2 + 4}' font-family='sans-serif' font-size='13' font-weight='bold' fill='#dc2626'>${tier === 'hard' ? 'h = ?' : esc(p.h || 'h')}</text>`;
        return svgWrap(out, W, H);
      }
    },
    {
      id: 'number_line',
      name: '📏 Trục Số & Khoảng Nghiệm',
      grades: 'Khối 6–10',
      fields: [
        { key: 'a', label: 'Đầu mút trái a', type: 'number', def: -2, step: 1 },
        { key: 'b', label: 'Đầu mút phải b', type: 'number', def: 3, step: 1 },
        { key: 'leftClosed', label: 'Mút trái (1=đóng [, 0=mở ()', type: 'number', def: 1, step: 1 },
        { key: 'rightClosed', label: 'Mút phải (1=đóng ], 0=mở ))', type: 'number', def: 0, step: 1 }
      ],
      render(p, tier) {
        const W = 420, H = 170, y = 96;
        const a = Number(p.a), b = Number(p.b);
        const lc = Number(p.leftClosed) ? '[' : '(';
        const rc = Number(p.rightClosed) ? ']' : ')';
        const xa = 135, xb = 285;
        let out = '';
        // Hatched excluded regions
        for (let hx = 34; hx < xa; hx += 10) out += `<line x1='${hx}' y1='${y - 10}' x2='${hx - 8}' y2='${y + 10}' stroke='#cbd5e1' stroke-width='1.5'/>`;
        for (let hx = xb + 10; hx < W - 36; hx += 10) out += `<line x1='${hx}' y1='${y - 10}' x2='${hx - 8}' y2='${y + 10}' stroke='#cbd5e1' stroke-width='1.5'/>`;
        out += `<line x1='28' y1='${y}' x2='${W - 24}' y2='${y}' stroke='#334155' stroke-width='2.2'/>`;
        out += `<polygon points='${W - 18},${y} ${W - 28},${y - 5} ${W - 28},${y + 5}' fill='#334155'/>`;
        out += `<line x1='${xa}' y1='${y}' x2='${xb}' y2='${y}' stroke='#2563eb' stroke-width='5'/>`;
        out += `<text x='${xa - 6}' y='${y + 7}' font-family='sans-serif' font-size='24' font-weight='bold' fill='#dc2626'>${lc}</text>`;
        out += `<text x='${xb - 4}' y='${y + 7}' font-family='sans-serif' font-size='24' font-weight='bold' fill='#dc2626'>${rc}</text>`;
        out += `<text x='${xa - 8}' y='${y + 34}' font-family='sans-serif' font-size='14' font-weight='bold' fill='#0f172a'>${a}</text>`;
        out += `<text x='${xb - 6}' y='${y + 34}' font-family='sans-serif' font-size='14' font-weight='bold' fill='#0f172a'>${b}</text>`;
        if (tier === 'easy') {
          out += `<text x='150' y='44' font-family='sans-serif' font-size='14' font-weight='bold' fill='#1d4ed8'>Tập hợp: ${lc}${a}; ${b}${rc}</text>`;
        } else {
          out += `<text x='135' y='44' font-family='sans-serif' font-size='13' font-weight='bold' fill='#475569'>Biểu diễn tập nghiệm trên trục số</text>`;
        }
        return svgWrap(out, W, H);
      }
    },
    {
      id: 'bar_chart',
      name: '📊 Biểu Đồ Cột Thống Kê',
      grades: 'Khối 5–12',
      fields: [
        { key: 'title', label: 'Tiêu đề biểu đồ', type: 'text', def: 'Điểm kiểm tra Toán lớp 8A' },
        { key: 'labels', label: 'Nhãn cột (phẩy)', type: 'text', def: '6, 7, 8, 9, 10' },
        { key: 'values', label: 'Giá trị cột (phẩy)', type: 'text', def: '4, 8, 12, 10, 6' }
      ],
      render(p, tier) {
        const W = 420, H = 260;
        const labels = String(p.labels || 'A,B,C,D').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 7);
        const vals = String(p.values || '4,8,12,6').split(',').map((s) => Math.max(0, Number(s.trim()) || 0));
        const maxV = Math.max(...vals, 1);
        const colors = ['#3b82f6', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#f43f5e', '#14b8a6'];
        let out = `<text x='210' y='28' text-anchor='middle' font-family='sans-serif' font-size='14' font-weight='bold' fill='#0f172a'>${esc(p.title || 'Biểu đồ thống kê')}</text>`;
        out += `<line x1='52' y1='218' x2='392' y2='218' stroke='#334155' stroke-width='2'/>`;
        out += `<line x1='52' y1='46' x2='52' y2='218' stroke='#334155' stroke-width='2'/>`;
        const slot = 320 / Math.max(1, labels.length);
        const bw = Math.min(44, slot * 0.62);
        labels.forEach((lb, i) => {
          const v = vals[i] || 0;
          const bh = Math.round((v / maxV) * 145);
          const bx = 66 + i * slot + (slot - bw) / 2;
          const by = 218 - bh;
          out += `<rect x='${bx.toFixed(1)}' y='${by}' width='${bw.toFixed(1)}' height='${bh}' rx='5' fill='${colors[i % colors.length]}'/>`;
          out += `<text x='${(bx + bw / 2).toFixed(1)}' y='236' text-anchor='middle' font-family='sans-serif' font-size='12' font-weight='bold' fill='#334155'>${esc(lb)}</text>`;
          if (tier !== 'hard' || i !== labels.length - 1) {
            out += `<text x='${(bx + bw / 2).toFixed(1)}' y='${by - 6}' text-anchor='middle' font-family='sans-serif' font-size='12' font-weight='bold' fill='#0f172a'>${v}</text>`;
          } else {
            out += `<text x='${(bx + bw / 2).toFixed(1)}' y='${by - 6}' text-anchor='middle' font-family='sans-serif' font-size='12' font-weight='bold' fill='#dc2626'>x = ?</text>`;
          }
        });
        return svgWrap(out, W, H);
      }
    }
  ];

  function renderTemplate(templateId, params, tier) {
    const tpl = TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0];
    return tpl.render(params || {}, tier || 'easy');
  }

  global.TBSMathSVG = {
    TEMPLATES,
    renderTemplate
  };
})(window);
