/**
 * TBS Math Universe — DTHCut Studio v3 Core Data Models & Blob/IDB Project Store
 *
 * Fixes legacy DTH STUDIO issues:
 *  - Binary audio/image media stored as real Blobs in IndexedDB (`tbs_dthcut_blobs_v3`)
 *    instead of giant Base64 strings inside project JSON.
 *  - Full 5-track multi-layer Timeline + 40-step Undo/Redo history stack.
 *  - Native `blur`, `fadeIn`, `fadeOut`, and Board10 `graph` node support.
 */

import { kvGet, kvSet } from '@core/storage/unifiedIdb';

export type TrackKind = 'overlay' | 'stem' | 'media' | 'voice' | 'audio';
export type AspectRatio = '16:9' | '9:16' | '1:1';
export type EasingKind = 'linear' | 'ease-out' | 'ease-in-out' | 'bounce';
export type TransitionKind = 'none' | 'fade' | 'slide-left' | 'lms-flip';

export interface TimelineTrack {
  id: string;
  name: string;
  kind: TrackKind;
  muted: boolean;
  locked: boolean;
  color: string;
}

export interface ClipTransform {
  x: number; // -500..500 offset px
  y: number;
  scale: number; // 0.2..3
  rotation: number; // deg
  opacity: number; // 0..1
  blur: number; // 0..20 px (previously missing in legacy!)
  easing: EasingKind;
}

export interface WhiteboardStroke {
  color: string;
  width: number;
  points: Array<[number, number]>; // normalized 0..1
}

export interface Board10Node {
  id: string;
  type: 'point' | 'mid' | 'foot' | 'segment' | 'polygon' | 'circle' | 'right-angle' | 'tex' | 'label' | 'graph';
  p?: [number, number];
  path?: Array<[number, number, number]>; // [t, x, y]
  refs?: string[];
  text?: string;
  expr?: string; // for 'graph' node (e.g. "a*x^2 - 2")
  aFrom?: number;
  aTo?: number;
  radius?: number;
  color?: string;
  tStart?: number;
  tDur?: number;
}

export interface Board10ClipData {
  grid: boolean;
  unit: number;
  nodes: Board10Node[];
}

export interface GeometryElement {
  kind: 'point' | 'segment' | 'polygon' | 'circle' | 'right-angle' | 'label';
  id: string;
  x?: number;
  y?: number;
  x2?: number;
  y2?: number;
  r?: number;
  points?: Array<[number, number]>;
  label?: string;
  color?: string;
}

export type ClipKind =
  | 'math'
  | 'geometry'
  | 'whiteboard'
  | 'board10'
  | 'slide'
  | 'subtitle'
  | 'voice'
  | 'audio';

export interface TimelineClip {
  id: string;
  trackId: string;
  kind: ClipKind;
  name: string;
  startSec: number;
  durationSec: number;
  transition: TransitionKind;
  transform: ClipTransform;
  // Audio properties (voice / audio tracks)
  volume: number; // 0..1.5
  fadeInSec: number;
  fadeOutSec: number;
  blobKey?: string; // reference into Blob store (zero giant Base64 in JSON!)
  waveform?: number[];
  // Content payloads by kind
  mathData?: {
    lines: string[];
    autoDiff: boolean;
    theme: 'chalkboard' | 'obsidian' | 'academic';
  };
  geometryData?: {
    prompt: string;
    elements: GeometryElement[];
    stepNotes: string[];
    graphExpr?: string;
    graphExpr2?: string;
    paramAFrom?: number;
    paramATo?: number;
  };
  whiteboardData?: {
    strokes: WhiteboardStroke[];
    boardBg: string;
  };
  board10Data?: Board10ClipData;
  slideData?: {
    title: string;
    body: string;
    badge?: string;
    theme: 'midnight' | 'emerald' | 'royal';
  };
  subtitleText?: string;
  voiceData?: {
    script: string;
    profileId: VoiceProfileId;
  };
}

export type VoiceProfileId =
  | 'male-mientay-warm'
  | 'female-mientay-gentle'
  | 'male-standard-warm'
  | 'female-standard-gentle';

export interface VideoProject {
  id: string;
  schemaVersion: 'dthcut-project/v3';
  name: string;
  aspectRatio: AspectRatio;
  fps: number;
  tracks: TimelineTrack[];
  clips: TimelineClip[];
  duckMusicLevel: number; // 0.1..0.8
  voiceProfileId: VoiceProfileId;
  orthographyFix: boolean;
  voiceWarmthEq: boolean;
  updatedAt: number;
}

export const DEFAULT_TRANSFORM: ClipTransform = {
  x: 0,
  y: 0,
  scale: 1,
  rotation: 0,
  opacity: 1,
  blur: 0,
  easing: 'ease-out',
};

export function createDefaultTracks(): TimelineTrack[] {
  return [
    { id: 'track-overlay', name: '1. Phụ đề & Nhãn', kind: 'overlay', muted: false, locked: false, color: '#f59e0b' },
    { id: 'track-stem', name: '2. STEM (Toán · Hình · Bảng)', kind: 'stem', muted: false, locked: false, color: '#38bdf8' },
    { id: 'track-media', name: '3. Slide & Nền Bài giảng', kind: 'media', muted: false, locked: false, color: '#8b5cf6' },
    { id: 'track-voice', name: '4. Giọng giảng (Voice Miền Tây)', kind: 'voice', muted: false, locked: false, color: '#10b981' },
    { id: 'track-audio', name: '5. Nhạc nền (Auto-Ducking)', kind: 'audio', muted: false, locked: false, color: '#ec4899' },
  ];
}

export function createStarterVideoProject(name = 'Bài giảng STEM — Cực trị Hàm bậc ba'): VideoProject {
  const tracks = createDefaultTracks();
  return {
    id: `proj_${Date.now()}`,
    schemaVersion: 'dthcut-project/v3',
    name,
    aspectRatio: '16:9',
    fps: 30,
    tracks,
    clips: [
      {
        id: 'clip_slide_1',
        trackId: 'track-media',
        kind: 'slide',
        name: 'Mở đầu bài giảng',
        startSec: 0,
        durationSec: 4,
        transition: 'fade',
        transform: { ...DEFAULT_TRANSFORM },
        volume: 1,
        fadeInSec: 0,
        fadeOutSec: 0,
        slideData: {
          title: 'Cực trị Hàm số bậc ba',
          body: 'Cho hàm số y = x³ - 3x + 2. Tìm số điểm cực trị và vẽ bảng biến thiên nhanh.',
          badge: 'TOÁN 12 · KNTT · DTHCUT v3',
          theme: 'midnight',
        },
      },
      {
        id: 'clip_math_1',
        trackId: 'track-stem',
        kind: 'math',
        name: 'Biến đổi Đạo hàm (Math Diff)',
        startSec: 4,
        durationSec: 6,
        transition: 'slide-left',
        transform: { ...DEFAULT_TRANSFORM },
        volume: 1,
        fadeInSec: 0,
        fadeOutSec: 0,
        mathData: {
          lines: [
            'y = x^3 - 3x + 2',
            "y' = [[3x^2 - 3]]",
            "y' = 0 \\Leftrightarrow [[x = \\pm 1]]",
            '\\Rightarrow \\text{Hàm số có đúng } [[2]] \\text{ điểm cực trị.}',
          ],
          autoDiff: true,
          theme: 'chalkboard',
        },
      },
      {
        id: 'clip_board_1',
        trackId: 'track-stem',
        kind: 'board10',
        name: 'Đồ thị Tham số a (Board10 Graph)',
        startSec: 10,
        durationSec: 5,
        transition: 'fade',
        transform: { ...DEFAULT_TRANSFORM },
        volume: 1,
        fadeInSec: 0,
        fadeOutSec: 0,
        board10Data: {
          grid: true,
          unit: 60,
          nodes: [
            { id: 'G1', type: 'graph', expr: 'a*x^3 - 3*x + 2', aFrom: 0.4, aTo: 1.4, color: '#38bdf8', tStart: 0, tDur: 4.5 },
            { id: 'P1', type: 'point', p: [420, 150], color: '#fbbf24', text: 'CĐ(-1; 4)' },
            { id: 'P2', type: 'point', p: [540, 270], color: '#10b981', text: 'CT(1; 0)' },
            { id: 'L1', type: 'label', p: [480, 72], text: 'Đồ thị biến thiên theo tham số a', color: '#f8fafc' },
          ],
        },
      },
      {
        id: 'clip_sub_1',
        trackId: 'track-overlay',
        kind: 'subtitle',
        name: 'Phụ đề Bước 1',
        startSec: 0,
        durationSec: 4,
        transition: 'none',
        transform: { ...DEFAULT_TRANSFORM },
        volume: 1,
        fadeInSec: 0,
        fadeOutSec: 0,
        subtitleText: 'Chào các em! Hôm nay thầy trò mình cùng tìm cực trị của hàm số bậc ba thật nhanh nhé.',
      },
      {
        id: 'clip_sub_2',
        trackId: 'track-overlay',
        kind: 'subtitle',
        name: 'Phụ đề Bước 2',
        startSec: 4,
        durationSec: 6,
        transition: 'none',
        transform: { ...DEFAULT_TRANSFORM },
        volume: 1,
        fadeInSec: 0,
        fadeOutSec: 0,
        subtitleText: 'Ta tính đạo hàm y phẩy bằng 3x bình trừ 3, giải phương trình được 2 nghiệm đơn x bằng cộng trừ 1.',
      },
      {
        id: 'clip_voice_1',
        trackId: 'track-voice',
        kind: 'voice',
        name: 'Giọng giảng Miền Tây (Auto)',
        startSec: 0.4,
        durationSec: 9.2,
        transition: 'none',
        transform: { ...DEFAULT_TRANSFORM },
        volume: 1,
        fadeInSec: 0.2,
        fadeOutSec: 0.3,
        waveform: [0.2, 0.55, 0.8, 0.45, 0.9, 0.6, 0.35, 0.78, 0.65, 0.4, 0.85, 0.5, 0.3, 0.72, 0.48, 0.25],
        voiceData: {
          script:
            'Chào các em! Ta có y bằng x mũ 3 trừ 3x cộng 2. Đạo hàm y phẩy bằng 3x bình trừ 3 bằng 0 khi x bằng cộng trừ 1, nên hàm số có 2 điểm cực trị.',
          profileId: 'male-mientay-warm',
        },
      },
      {
        id: 'clip_bgm_1',
        trackId: 'track-audio',
        kind: 'audio',
        name: 'Nhạc nền Lo-fi Học tập',
        startSec: 0,
        durationSec: 15,
        transition: 'none',
        transform: { ...DEFAULT_TRANSFORM },
        volume: 0.45,
        fadeInSec: 1.0,
        fadeOutSec: 1.5,
        waveform: [0.3, 0.35, 0.42, 0.38, 0.45, 0.4, 0.36, 0.44, 0.41, 0.38, 0.43, 0.39, 0.35, 0.32, 0.25, 0.15],
      },
    ],
    duckMusicLevel: 0.24,
    voiceProfileId: 'male-mientay-warm',
    orthographyFix: true,
    voiceWarmthEq: true,
    updatedAt: Date.now(),
  };
}

export function getProjectDurationSec(project: VideoProject): number {
  let maxEnd = 8;
  for (const clip of project.clips) {
    maxEnd = Math.max(maxEnd, clip.startSec + clip.durationSec);
  }
  return Math.ceil(maxEnd * 10) / 10;
}

export function getAspectDimensions(ratio: AspectRatio, resolution: '720p' | '1080p' = '720p'): { w: number; h: number } {
  const base = resolution === '1080p' ? 1080 : 720;
  if (ratio === '9:16') return { w: Math.round((base * 9) / 16), h: base };
  if (ratio === '1:1') return { w: base, h: base };
  return { w: Math.round((base * 16) / 9), h: base };
}

// ── 40-Step Undo/Redo History Stack ──────────────────────────────────────────

export interface ProjectHistoryState {
  past: VideoProject[];
  present: VideoProject;
  future: VideoProject[];
}

export const MAX_UNDO_STEPS = 40;

export function createHistoryState(initial: VideoProject): ProjectHistoryState {
  return { past: [], present: initial, future: [] };
}

export function pushProjectHistory(state: ProjectHistoryState, next: VideoProject): ProjectHistoryState {
  const past = [...state.past, state.present].slice(-MAX_UNDO_STEPS);
  return { past, present: { ...next, updatedAt: Date.now() }, future: [] };
}

export function undoProjectHistory(state: ProjectHistoryState): ProjectHistoryState {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1]!;
  return {
    past: state.past.slice(0, -1),
    present: previous,
    future: [state.present, ...state.future].slice(0, MAX_UNDO_STEPS),
  };
}

export function redoProjectHistory(state: ProjectHistoryState): ProjectHistoryState {
  if (state.future.length === 0) return state;
  const next = state.future[0]!;
  return {
    past: [...state.past, state.present].slice(-MAX_UNDO_STEPS),
    present: next,
    future: state.future.slice(1),
  };
}

// ── Blob / IndexedDB Storage (Zero Base64 Bloat) ──────────────────────────────

const PROJECT_STORE_KEY = 'tbs_dthcut_projects_v3';
const blobMemoryFallback = new Map<string, Blob>();

export async function saveMediaBlob(blobKey: string, blob: Blob): Promise<void> {
  blobMemoryFallback.set(blobKey, blob);
  try {
    await kvSet(`dthblob_${blobKey}`, blob);
  } catch {
    // memory fallback keeps active session working even in private mode
  }
}

export async function loadMediaBlob(blobKey: string): Promise<Blob | null> {
  const mem = blobMemoryFallback.get(blobKey);
  if (mem) return mem;
  try {
    const stored = await kvGet<Blob>(`dthblob_${blobKey}`);
    if (stored instanceof Blob) {
      blobMemoryFallback.set(blobKey, stored);
      return stored;
    }
  } catch {
    // ignore
  }
  return null;
}

export async function saveVideoProject(project: VideoProject): Promise<VideoProject[]> {
  const all = await loadSavedVideoProjects();
  const next = [project, ...all.filter((p) => p.id !== project.id)].slice(0, 20);
  await kvSet(PROJECT_STORE_KEY, next);
  return next;
}

export async function loadSavedVideoProjects(): Promise<VideoProject[]> {
  return (await kvGet<VideoProject[]>(PROJECT_STORE_KEY)) ?? [];
}
