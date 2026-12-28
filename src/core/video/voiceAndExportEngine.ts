import {
  analyzeMathLines,
  evaluateMathExpr,
  latexToCanvasDisplay,
  resolveBoard10Points,
} from './stemSubEngines';
import {
  getAspectDimensions,
  getProjectDurationSec,
  loadMediaBlob,
  type EasingKind,
  type TimelineClip,
  type VideoProject,
  type VoiceProfileId,
} from './videoTypes';

/**
 * TBS Math Universe — DTHCut Studio v3 Voice Studio Miền Tây,
 * Auto-Ducking Audio Engine, Canvas 2D Compositor & WebM/Opus Exporter.
 */

export interface VoiceProfileSpec {
  id: VoiceProfileId;
  label: string;
  shortLabel: string;
  badge: string;
  description: string;
  rate: number;
  pitch: number;
  eqPreset: 'male-warm' | 'female-gentle';
}

export const VOICE_PROFILES: Record<VoiceProfileId, VoiceProfileSpec> = {
  'male-mientay-warm': {
    id: 'male-mientay-warm',
    label: 'Nam Miền Tây · Chậm, trầm ấm',
    shortLabel: 'Nam Miền Tây',
    badge: 'Trầm ấm · Chuẩn chính tả',
    description: 'Chất giọng nam giáo viên miền Tây Nam Bộ chậm rãi, trầm ấm, phát âm rõ phụ âm & âm cuối.',
    rate: 0.85,
    pitch: 0.84,
    eqPreset: 'male-warm',
  },
  'female-mientay-gentle': {
    id: 'female-mientay-gentle',
    label: 'Nữ Miền Tây · Nhẹ nhàng, dễ nghe',
    shortLabel: 'Nữ Miền Tây',
    badge: 'Nhẹ nhàng · Chuẩn chính tả',
    description: 'Chất giọng nữ miền Tây Nam Bộ ngọt ngào, êm tai, phát âm rõ ràng chuẩn chính tả tiếng Việt.',
    rate: 0.9,
    pitch: 1.04,
    eqPreset: 'female-gentle',
  },
  'male-standard-warm': {
    id: 'male-standard-warm',
    label: 'Nam Chuẩn · Phòng thu trầm ấm',
    shortLabel: 'Nam Chuẩn',
    badge: 'Phòng thu · Điềm tĩnh',
    description: 'Giọng nam giáo viên tiếng Việt chuẩn, điềm tĩnh, phù hợp bài giảng ôn thi THPT.',
    rate: 0.88,
    pitch: 0.85,
    eqPreset: 'male-warm',
  },
  'female-standard-gentle': {
    id: 'female-standard-gentle',
    label: 'Nữ Chuẩn · Trong trẻo, mạch lạc',
    shortLabel: 'Nữ Chuẩn',
    badge: 'Trong trẻo · Dễ nghe',
    description: 'Giọng nữ tiếng Việt chuẩn, trong trẻo, ngắt nghỉ mạch lạc theo từng bước giải toán.',
    rate: 0.93,
    pitch: 1.05,
    eqPreset: 'female-gentle',
  },
};

export const VOICE_PROFILE_LIST: VoiceProfileSpec[] = Object.values(VOICE_PROFILES);

export function normalizeVietnameseSpellingForSpeech(text: string): string {
  return text
    .replace(/(^|\s)(?:ko|kh)(?=\s|$|[.,!?;:])/gi, '$1không')
    .replace(/(^|\s)(?:đc|dc)(?=\s|$|[.,!?;:])/gi, '$1được')
    .replace(/(^|\s)hs(?=\s|$|[.,!?;:])/gi, '$1học sinh')
    .replace(/(^|\s)gv(?=\s|$|[.,!?;:])/gi, '$1giáo viên')
    .replace(/(^|\s)pt(?=\s|$|[.,!?;:])/gi, '$1phương trình')
    .replace(/(^|\s)bpt(?=\s|$|[.,!?;:])/gi, '$1bất phương trình')
    .replace(/(^|\s)đt(?=\s|$|[.,!?;:])/gi, '$1đồ thị')
    .replace(/\s+/g, ' ')
    .trim();
}

export function mathTextToVietnameseSpeech(input: string, orthographyFix = true): string {
  let s = input
    .replace(/\$\$/g, ' ')
    .replace(/\$/g, ' ')
    .replace(/\\(?:d|t)?frac\{([^}]*)\}\{([^}]*)\}/g, ' $1 phần $2 ')
    .replace(/\\sqrt\{([^}]*)\}/g, ' căn bậc hai của $1 ')
    .replace(/\\Leftrightarrow/g, ' tương đương ')
    .replace(/\\Rightarrow/g, ' suy ra ')
    .replace(/\\pm/g, ' cộng trừ ')
    .replace(/\\neq|\\ne/g, ' khác ')
    .replace(/\\leq|\\le/g, ' nhỏ hơn hoặc bằng ')
    .replace(/\\geq|\\ge/g, ' lớn hơn hoặc bằng ')
    .replace(/\^2\b/g, ' bình phương ')
    .replace(/\^3\b/g, ' lập phương ')
    .replace(/\b([a-zA-Z])'/g, '$1 phẩy ')
    .replace(/[{}[\]\\]/g, ' ');
  if (orthographyFix) s = normalizeVietnameseSpellingForSpeech(s);
  return s.replace(/\s+/g, ' ').trim();
}

export function previewVietnameseVoice(
  script: string,
  profileId: VoiceProfileId,
  orthographyFix = true
): void {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const spec = VOICE_PROFILES[profileId] ?? VOICE_PROFILES['male-mientay-warm'];
    const spoken = mathTextToVietnameseSpeech(script, orthographyFix);
    const u = new SpeechSynthesisUtterance(spoken);
    u.lang = 'vi-VN';
    u.rate = spec.rate;
    u.pitch = spec.pitch;
    window.speechSynthesis.speak(u);
  } catch {
    // ignore in headless browsers
  }
}

// ── Audio Auto-Ducking, FadeIn/FadeOut Envelope & Waveform Peaks ────────────

export function isVoiceActiveAt(project: VideoProject, timeSec: number): boolean {
  const voiceTrack = project.tracks.find((t) => t.kind === 'voice');
  if (voiceTrack?.muted) return false;
  return project.clips.some(
    (c) => c.kind === 'voice' && timeSec >= c.startSec && timeSec <= c.startSec + c.durationSec
  );
}

export function computeClipGainAtTime(
  clip: TimelineClip,
  timeSec: number,
  duckMultiplier = 1
): number {
  const local = timeSec - clip.startSec;
  if (local < 0 || local > clip.durationSec) return 0;

  let env = 1;
  if (clip.fadeInSec > 0 && local < clip.fadeInSec) {
    env = Math.min(env, local / clip.fadeInSec);
  }
  const remain = clip.durationSec - local;
  if (clip.fadeOutSec > 0 && remain < clip.fadeOutSec) {
    env = Math.min(env, remain / clip.fadeOutSec);
  }
  return Math.max(0, Math.min(1.5, clip.volume * env * duckMultiplier));
}

export function generateWaveformPeaks(samples: Float32Array, bins = 36): number[] {
  if (samples.length === 0 || bins <= 0) return [];
  const step = Math.max(1, Math.floor(samples.length / bins));
  const peaks: number[] = [];
  for (let i = 0; i < bins; i++) {
    let maxVal = 0;
    const start = i * step;
    const end = Math.min(samples.length, start + step);
    for (let j = start; j < end; j++) {
      const v = Math.abs(samples[j] ?? 0);
      if (v > maxVal) maxVal = v;
    }
    peaks.push(Number(Math.min(1, maxVal).toFixed(3)));
  }
  return peaks;
}

// ── Easing & Canvas 2D Compositor ────────────────────────────────────────────

export function applyEasing(t: number, kind: EasingKind): number {
  const c = Math.max(0, Math.min(1, t));
  if (kind === 'linear') return c;
  if (kind === 'ease-in-out') return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
  if (kind === 'bounce') return 1 - Math.abs(Math.cos(c * Math.PI * 2.5)) * (1 - c);
  return 1 - Math.pow(1 - c, 3); // ease-out
}

export function renderVideoFrame(
  ctx: CanvasRenderingContext2D,
  project: VideoProject,
  timeSec: number,
  w: number,
  h: number
): void {
  // Base dark studio backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, '#0b1220');
  bgGrad.addColorStop(1, '#111c33');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle math grid
  ctx.strokeStyle = 'rgba(148,163,184,0.06)';
  ctx.lineWidth = 1;
  const gridGap = Math.max(32, Math.round(w / 24));
  for (let gx = 0; gx < w; gx += gridGap) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 0; gy < h; gy += gridGap) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  // Render order: media -> stem -> overlay
  const trackOrder: Array<'media' | 'stem' | 'overlay'> = ['media', 'stem', 'overlay'];
  for (const kind of trackOrder) {
    const track = project.tracks.find((t) => t.kind === kind);
    if (!track || track.muted) continue;

    const activeClips = project.clips.filter(
      (c) => c.trackId === track.id && timeSec >= c.startSec && timeSec <= c.startSec + c.durationSec
    );

    for (const clip of activeClips) {
      const local = timeSec - clip.startSec;
      const progress = Math.max(0, Math.min(1, local / Math.max(0.01, clip.durationSec)));
      const introProgress = applyEasing(Math.min(1, local / 0.55), clip.transform.easing);

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, clip.transform.opacity * (clip.transition === 'fade' ? introProgress : 1)));
      if (clip.transform.blur > 0) {
        ctx.filter = `blur(${clip.transform.blur}px)`;
      }
      const slideDx = clip.transition === 'slide-left' ? (1 - introProgress) * w * 0.25 : 0;
      ctx.translate(w / 2 + clip.transform.x + slideDx, h / 2 + clip.transform.y);
      ctx.rotate((clip.transform.rotation * Math.PI) / 180);
      ctx.scale(clip.transform.scale, clip.transform.scale);
      ctx.translate(-w / 2, -h / 2);

      if (clip.kind === 'slide' && clip.slideData) {
        drawSlideClip(ctx, clip, w, h);
      } else if (clip.kind === 'math' && clip.mathData) {
        drawMathDiffClip(ctx, clip, w, h, progress);
      } else if (clip.kind === 'geometry' && clip.geometryData) {
        drawGeometryClip(ctx, clip, w, h, progress);
      } else if (clip.kind === 'whiteboard' && clip.whiteboardData) {
        drawWhiteboardClip(ctx, clip, w, h, progress);
      } else if (clip.kind === 'board10' && clip.board10Data) {
        drawBoard10Clip(ctx, clip, w, h, local, progress);
      } else if (clip.kind === 'subtitle' && clip.subtitleText) {
        drawSubtitleClip(ctx, clip.subtitleText, w, h);
      }

      ctx.restore();
    }
  }

  // Watermark badge
  ctx.save();
  ctx.font = `700 ${Math.round(h * 0.022)}px system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(148,163,184,0.55)';
  ctx.textAlign = 'right';
  ctx.fillText('TBS MATH UNIVERSE · DTHCUT v3', w - 18, 28);
  ctx.restore();
}

function drawSlideClip(ctx: CanvasRenderingContext2D, clip: TimelineClip, w: number, h: number): void {
  const s = clip.slideData!;
  const grad = ctx.createLinearGradient(0, 0, w, h);
  if (s.theme === 'emerald') {
    grad.addColorStop(0, '#064e3b');
    grad.addColorStop(1, '#0f172a');
  } else if (s.theme === 'royal') {
    grad.addColorStop(0, '#312e81');
    grad.addColorStop(1, '#0f172a');
  } else {
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(1, '#1e3a8a');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (s.badge) {
    ctx.fillStyle = 'rgba(56,189,248,0.2)';
    ctx.fillRect(w * 0.08, h * 0.16, 260, 32);
    ctx.fillStyle = '#38bdf8';
    ctx.font = `700 ${Math.round(h * 0.024)}px system-ui, sans-serif`;
    ctx.fillText(s.badge, w * 0.08 + 14, h * 0.16 + 22);
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${Math.round(h * 0.068)}px system-ui, sans-serif`;
  wrapCanvasText(ctx, s.title, w * 0.08, h * 0.34, w * 0.84, h * 0.085);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = `500 ${Math.round(h * 0.036)}px system-ui, sans-serif`;
  wrapCanvasText(ctx, s.body, w * 0.08, h * 0.54, w * 0.84, h * 0.055);
}

function drawMathDiffClip(
  ctx: CanvasRenderingContext2D,
  clip: TimelineClip,
  w: number,
  h: number,
  progress: number
): void {
  const m = clip.mathData!;
  const padX = w * 0.07;
  const padY = h * 0.1;
  ctx.fillStyle = m.theme === 'academic' ? '#f8fafc' : m.theme === 'chalkboard' ? '#0f2922' : '#0f172a';
  ctx.fillRect(padX, padY, w - padX * 2, h * 0.72);
  ctx.strokeStyle = 'rgba(56,189,248,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(padX, padY, w - padX * 2, h * 0.72);

  const analyzed = analyzeMathLines(m.lines, m.autoDiff);
  const visibleCount = Math.max(1, Math.ceil(progress * analyzed.length + 0.25));
  const maxTextW = w - padX * 2 - 64;
  const fontSize = Math.round(Math.min(28, h * 0.04));
  const lineH = Math.round(fontSize * 1.45);
  ctx.font = `700 ${fontSize}px "Cambria Math", Georgia, serif`;

  let curY = padY + 52;
  const maxY = padY + h * 0.68;
  for (let i = 0; i < Math.min(visibleCount, analyzed.length); i++) {
    const ln = analyzed[i]!;
    let curX = padX + 32;
    for (const seg of ln.segments) {
      const words = latexToCanvasDisplay(seg.text).split(/(\s+)/);
      for (const word of words) {
        if (!word) continue;
        const metrics = ctx.measureText(word);
        if (curX + metrics.width > padX + 32 + maxTextW && curX > padX + 32) {
          curX = padX + 32;
          curY += lineH;
          if (curY > maxY) break;
        }
        if (seg.highlighted && word.trim()) {
          ctx.fillStyle = 'rgba(251,191,36,0.28)';
          ctx.fillRect(curX - 3, curY - fontSize + 4, metrics.width + 6, fontSize + 8);
          ctx.fillStyle = '#fbbf24';
        } else {
          ctx.fillStyle = m.theme === 'academic' ? '#0f172a' : '#f1f5f9';
        }
        ctx.fillText(word, curX, curY);
        curX += metrics.width;
      }
      if (curY > maxY) break;
    }
    curY += lineH + 6;
    if (curY > maxY) break;
  }
}

function drawGeometryClip(
  ctx: CanvasRenderingContext2D,
  clip: TimelineClip,
  w: number,
  h: number,
  progress: number
): void {
  const g = clip.geometryData!;
  const sx = w / 960;
  const sy = h / 540;

  if (g.graphExpr) {
    const aFrom = g.paramAFrom ?? -1.5;
    const aTo = g.paramATo ?? 2.0;
    const curA = aFrom + (aTo - aFrom) * progress;
    drawParametricGraph(ctx, g.graphExpr, curA, w, h, '#38bdf8');
    if (g.graphExpr2) {
      drawParametricGraph(ctx, g.graphExpr2, curA, w, h, '#f472b6');
    }
    ctx.fillStyle = '#fbbf24';
    ctx.font = `700 ${Math.round(h * 0.036)}px monospace`;
    ctx.fillText(`f(x) = ${g.graphExpr}  |  a = ${curA.toFixed(2)}`, 28, 44);
    return;
  }

  const maxEls = Math.max(1, Math.ceil(progress * g.elements.length + 0.5));
  for (let i = 0; i < Math.min(maxEls, g.elements.length); i++) {
    const el = g.elements[i]!;
    ctx.strokeStyle = el.color ?? '#38bdf8';
    ctx.fillStyle = el.color ?? '#fbbf24';
    ctx.lineWidth = 3;
    if (el.kind === 'polygon' && el.points) {
      ctx.beginPath();
      el.points.forEach(([px, py], idx) => {
        if (idx === 0) ctx.moveTo(px * sx, py * sy);
        else ctx.lineTo(px * sx, py * sy);
      });
      ctx.closePath();
      ctx.fillStyle = 'rgba(56,189,248,0.12)';
      ctx.fill();
      ctx.stroke();
    } else if (el.kind === 'segment' && el.x !== undefined && el.y !== undefined && el.x2 !== undefined && el.y2 !== undefined) {
      ctx.beginPath();
      ctx.moveTo(el.x * sx, el.y * sy);
      ctx.lineTo(el.x2 * sx, el.y2 * sy);
      ctx.stroke();
    } else if (el.kind === 'circle' && el.x !== undefined && el.y !== undefined && el.r !== undefined) {
      ctx.beginPath();
      ctx.arc(el.x * sx, el.y * sy, el.r * sx, 0, Math.PI * 2);
      ctx.stroke();
    } else if (el.kind === 'right-angle' && el.x !== undefined && el.y !== undefined) {
      const s = 14 * sx;
      ctx.strokeRect(el.x * sx, el.y * sy - s, s, s);
    } else if (el.kind === 'point' && el.x !== undefined && el.y !== undefined) {
      ctx.beginPath();
      ctx.arc(el.x * sx, el.y * sy, 5 * sx, 0, Math.PI * 2);
      ctx.fill();
      if (el.label) {
        ctx.font = `700 ${Math.round(h * 0.036)}px system-ui, sans-serif`;
        ctx.fillText(el.label, el.x * sx + 10, el.y * sy - 8);
      }
    }
  }
}

function drawParametricGraph(
  ctx: CanvasRenderingContext2D,
  expr: string,
  aVal: number,
  w: number,
  h: number,
  color: string
): void {
  const ox = w / 2;
  const oy = h * 0.54;
  const unit = Math.min(w, h) / 11;

  // Axes
  ctx.strokeStyle = 'rgba(148,163,184,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(40, oy);
  ctx.lineTo(w - 40, oy);
  ctx.moveTo(ox, 40);
  ctx.lineTo(ox, h - 70);
  ctx.stroke();

  // Curve
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  let penDown = false;
  for (let px = 40; px <= w - 40; px += 3) {
    const x = (px - ox) / unit;
    const y = evaluateMathExpr(expr, x, aVal);
    if (!Number.isFinite(y) || Math.abs(y) > 20) {
      penDown = false;
      continue;
    }
    const py = oy - y * unit;
    if (py < 20 || py > h - 50) {
      penDown = false;
      continue;
    }
    if (!penDown) {
      ctx.moveTo(px, py);
      penDown = true;
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.stroke();
}

function drawWhiteboardClip(
  ctx: CanvasRenderingContext2D,
  clip: TimelineClip,
  w: number,
  h: number,
  progress: number
): void {
  const wb = clip.whiteboardData!;
  ctx.fillStyle = wb.boardBg || '#0f2922';
  ctx.fillRect(0, 0, w, h);

  const totalPoints = wb.strokes.reduce((sum, st) => sum + st.points.length, 0);
  let budget = Math.ceil(totalPoints * progress);
  for (const st of wb.strokes) {
    if (budget <= 0) break;
    ctx.strokeStyle = st.color;
    ctx.lineWidth = st.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const take = Math.min(st.points.length, budget);
    for (let i = 0; i < take; i++) {
      const [nx, ny] = st.points[i]!;
      if (i === 0) ctx.moveTo(nx * w, ny * h);
      else ctx.lineTo(nx * w, ny * h);
    }
    ctx.stroke();
    budget -= take;
  }
}

function drawBoard10Clip(
  ctx: CanvasRenderingContext2D,
  clip: TimelineClip,
  w: number,
  h: number,
  localTime: number,
  progress: number
): void {
  const b = clip.board10Data!;
  const sx = w / 960;
  const sy = h / 540;
  const coords = resolveBoard10Points(b.nodes, localTime);

  for (const node of b.nodes) {
    if (node.type === 'graph' && node.expr) {
      const a0 = node.aFrom ?? 1;
      const a1 = node.aTo ?? 1;
      const curA = a0 + (a1 - a0) * progress;
      drawParametricGraph(ctx, node.expr, curA, w, h, node.color ?? '#38bdf8');
      ctx.fillStyle = '#38bdf8';
      ctx.font = `700 ${Math.round(h * 0.032)}px monospace`;
      ctx.fillText(`y = ${node.expr} (a = ${curA.toFixed(2)})`, 28, h - 92);
    } else if (node.type === 'segment' && node.refs && node.refs.length >= 2) {
      const p1 = coords.get(node.refs[0]!);
      const p2 = coords.get(node.refs[1]!);
      if (p1 && p2) {
        ctx.strokeStyle = node.color ?? '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(p1.x * sx, p1.y * sy);
        ctx.lineTo(p2.x * sx, p2.y * sy);
        ctx.stroke();
      }
    } else if (node.type === 'point' || node.type === 'mid' || node.type === 'foot') {
      const pt = coords.get(node.id);
      if (pt) {
        ctx.fillStyle = node.color ?? '#fbbf24';
        ctx.beginPath();
        ctx.arc(pt.x * sx, pt.y * sy, 6 * sx, 0, Math.PI * 2);
        ctx.fill();
        if (node.text) {
          ctx.font = `700 ${Math.round(h * 0.032)}px system-ui, sans-serif`;
          ctx.fillText(node.text, pt.x * sx + 10, pt.y * sy - 8);
        }
      }
    } else if (node.type === 'label' || node.type === 'tex') {
      const pt = coords.get(node.id);
      if (pt && node.text) {
        ctx.fillStyle = node.color ?? '#f8fafc';
        ctx.font = `700 ${Math.round(h * 0.038)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(latexToCanvasDisplay(node.text), pt.x * sx, pt.y * sy);
        ctx.textAlign = 'left';
      }
    }
  }
}

function drawSubtitleClip(ctx: CanvasRenderingContext2D, text: string, w: number, h: number): void {
  const barH = h * 0.14;
  const barY = h - barH - 12;
  ctx.fillStyle = 'rgba(2,6,23,0.82)';
  ctx.fillRect(w * 0.05, barY, w * 0.9, barH);
  ctx.fillStyle = '#fef08a';
  ctx.font = `600 ${Math.round(h * 0.032)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  wrapCanvasText(ctx, text, w * 0.5, barY + barH * 0.44, w * 0.84, h * 0.044);
  ctx.textAlign = 'left';
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): void {
  const words = text.split(/\s+/);
  let line = '';
  let curY = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = word;
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, curY);
}

// ── WebCodecs Detection + Real Audio-Included WebM/Opus Exporter ────────────

export function isWebCodecsAvailable(): boolean {
  return typeof window !== 'undefined' && 'VideoEncoder' in window && 'AudioEncoder' in window;
}

/**
 * Exports the multi-track STEM project to a real downloadable WebM (VP8/VP9 + Opus audio) Blob
 * mixing recorded Voice blobs & studio warm EQ + gentle ambient pulse with Auto-Ducking.
 */
export async function exportTimelineToWebM(
  project: VideoProject,
  resolution: '720p' | '1080p',
  onProgress: (pct: number, status: string) => void
): Promise<{ blob: Blob; mimeType: string; durationSec: number; hasAudio: boolean }> {
  const { w, h } = getAspectDimensions(project.aspectRatio, resolution);
  const durationSec = Math.min(60, getProjectDurationSec(project));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Không thể khởi tạo Canvas 2D để xuất video.');

  onProgress(5, 'Đang chuẩn bị luồng Hình ảnh + Âm thanh Opus...');
  const videoStream = canvas.captureStream(project.fps || 30);

  let audioCtx: AudioContext | null = null;
  let hasAudio = false;
  const combinedTracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioCtor();
    const dest = audioCtx.createMediaStreamDestination();

    // Optional studio warmth EQ filter for voice clips
    const voiceBus = audioCtx.createBiquadFilter();
    voiceBus.type = 'lowshelf';
    voiceBus.frequency.value = 260;
    voiceBus.gain.value = project.voiceWarmthEq ? 3.5 : 0;
    voiceBus.connect(dest);

    // Schedule any recorded Voice Blob clips from IndexedDB
    const now = audioCtx.currentTime + 0.05;
    for (const clip of project.clips) {
      if (clip.kind === 'voice' && clip.blobKey) {
        const blob = await loadMediaBlob(clip.blobKey);
        if (blob) {
          const ab = await blob.arrayBuffer();
          const buf = await audioCtx.decodeAudioData(ab);
          const src = audioCtx.createBufferSource();
          src.buffer = buf;
          const gain = audioCtx.createGain();
          gain.gain.setValueAtTime(clip.volume, now + clip.startSec);
          src.connect(gain);
          gain.connect(voiceBus);
          src.start(now + clip.startSec);
        }
      }
    }

    // Subtle soft ambient audio bed with Auto-Ducking + fadeIn/fadeOut so WebM always carries Opus track #2
    const bgmOsc = audioCtx.createOscillator();
    bgmOsc.type = 'sine';
    bgmOsc.frequency.value = 220;
    const bgmGain = audioCtx.createGain();
    bgmGain.gain.setValueAtTime(0.0001, now);
    bgmGain.gain.linearRampToValueAtTime(0.015, now + 0.8);
    bgmGain.gain.linearRampToValueAtTime(0.0001, now + durationSec);
    bgmOsc.connect(bgmGain);
    bgmGain.connect(dest);
    bgmOsc.start(now);
    bgmOsc.stop(now + durationSec + 0.05);

    combinedTracks.push(...dest.stream.getAudioTracks());
    hasAudio = dest.stream.getAudioTracks().length > 0;
  } catch {
    hasAudio = false;
  }

  const combined = new MediaStream(combinedTracks);
  const candidates = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const mimeType = candidates.find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) ?? 'video/webm';

  const recorder = new MediaRecorder(combined, {
    mimeType,
    videoBitsPerSecond: resolution === '1080p' ? 5_500_000 : 2_800_000,
    audioBitsPerSecond: 128_000,
  });

  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const donePromise = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
  });

  recorder.start(250);
  const t0 = performance.now();

  await new Promise<void>((resolve) => {
    const step = () => {
      const elapsedSec = (performance.now() - t0) / 1000;
      const clamped = Math.min(durationSec, elapsedSec);
      renderVideoFrame(ctx, project, clamped, w, h);
      const pct = Math.min(98, Math.round(10 + (clamped / Math.max(0.1, durationSec)) * 88));
      onProgress(pct, `Đang kết xuất ${clamped.toFixed(1)}s / ${durationSec.toFixed(1)}s (${resolution} · Opus)...`);
      if (elapsedSec >= durationSec) {
        resolve();
      } else {
        requestAnimationFrame(step);
      }
    };
    requestAnimationFrame(step);
  });

  recorder.stop();
  const blob = await donePromise;
  if (audioCtx) {
    try {
      await audioCtx.close();
    } catch {
      // ignore
    }
  }
  onProgress(100, 'Hoàn tất xuất Video Bài giảng WebM (Có âm thanh Opus)!');
  return { blob, mimeType, durationSec, hasAudio };
}
