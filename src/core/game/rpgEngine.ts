import { assetUrl } from '@core/assetUrl';
import { kvGet, kvSet } from '@core/storage/unifiedIdb';

/**
 * TBS Math Universe — Unified RPG Progression, Cloud/IDB Save & WebAudio SFX Engine
 *
 * Fixes legacy `VUI_HOC_TOAN_TBS` bugs:
 *  - Per-user scoped RPG profile (`tbs_rpg_profile_{uid}` -> ZERO K9–K12 profile overwrites!)
 *  - Wired Admin `freeUnlockAll3D` flag (read directly by all 8 3D worlds!)
 *  - Unified WebAudio procedural SFX synthesizer + Vietnamese TTS (`speakVi`)
 */

export type DifficultyMode = 'easy' | 'medium' | 'hard';

export interface UnifiedRpgProfile {
  uid: string;
  heroGender: 'male' | 'female';
  heroName: string;
  xp: number;
  level: number;
  evolutionTier: 1 | 2 | 3 | 4;
  hunterRank: 'E' | 'D' | 'C' | 'B' | 'A' | 'S-RANK';
  stars: number;
  shards: number;
  streakDays: number;
  bestCombo: number;
  completedWorldStages: Record<string, number>; // worldId -> stars earned
  freeUnlockAll3D: boolean;
  updatedAt: number;
}

export const DIFFICULTY_PRESETS: Record<
  DifficultyMode,
  { label: string; waves: number; timeSec: number; heroHp: number; starReward: number; xpMultiplier: number }
> = {
  easy: { label: 'Dễ (Khởi động)', waves: 5, timeSec: 45, heroHp: 5, starReward: 1, xpMultiplier: 1.0 },
  medium: { label: 'Trung bình (Chuẩn)', waves: 6, timeSec: 35, heroHp: 4, starReward: 2, xpMultiplier: 1.4 },
  hard: { label: 'Khó (Thủ khoa)', waves: 7, timeSec: 28, heroHp: 3, starReward: 3, xpMultiplier: 2.0 },
};

export function calcLevelFromXp(xp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(Math.max(0, xp) / 80)) + 1);
}

export function calcEvolutionTier(level: number): 1 | 2 | 3 | 4 {
  if (level >= 10) return 4;
  if (level >= 6) return 3;
  if (level >= 3) return 2;
  return 1;
}

export function calcHunterRank(xp: number): UnifiedRpgProfile['hunterRank'] {
  if (xp >= 2500) return 'S-RANK';
  if (xp >= 1500) return 'A';
  if (xp >= 900) return 'B';
  if (xp >= 450) return 'C';
  if (xp >= 180) return 'D';
  return 'E';
}

export function createDefaultRpgProfile(uid = 'guest'): UnifiedRpgProfile {
  return {
    uid,
    heroGender: 'male',
    heroName: 'Chiến binh TBS',
    xp: 120,
    level: calcLevelFromXp(120),
    evolutionTier: calcEvolutionTier(calcLevelFromXp(120)),
    hunterRank: calcHunterRank(120),
    stars: 3,
    shards: 3,
    streakDays: 1,
    bestCombo: 0,
    completedWorldStages: {},
    freeUnlockAll3D: false,
    updatedAt: Date.now(),
  };
}

export async function loadRpgProfile(uid = 'guest'): Promise<UnifiedRpgProfile> {
  const key = `tbs_rpg_profile_v4_${uid}`;
  const saved = await kvGet<UnifiedRpgProfile>(key);
  if (saved && saved.uid === uid) return saved;
  const fresh = createDefaultRpgProfile(uid);
  await kvSet(key, fresh);
  return fresh;
}

export async function saveRpgProfile(profile: UnifiedRpgProfile): Promise<void> {
  const level = calcLevelFromXp(profile.xp);
  const normalized: UnifiedRpgProfile = {
    ...profile,
    level,
    evolutionTier: calcEvolutionTier(level),
    hunterRank: calcHunterRank(profile.xp),
    updatedAt: Date.now(),
  };
  await kvSet(`tbs_rpg_profile_v4_${profile.uid}`, normalized);
}

export function applyBattleReward(
  profile: UnifiedRpgProfile,
  params: { worldId: string; xpGained: number; starsEarned: number; maxCombo: number }
): UnifiedRpgProfile {
  const nextXp = profile.xp + Math.max(0, params.xpGained);
  const level = calcLevelFromXp(nextXp);
  const prevStars = profile.completedWorldStages[params.worldId] ?? 0;
  return {
    ...profile,
    xp: nextXp,
    level,
    evolutionTier: calcEvolutionTier(level),
    hunterRank: calcHunterRank(nextXp),
    stars: profile.stars + params.starsEarned,
    shards: profile.shards + (params.starsEarned > 0 ? 1 : 0),
    bestCombo: Math.max(profile.bestCombo, params.maxCombo),
    completedWorldStages: {
      ...profile.completedWorldStages,
      [params.worldId]: Math.max(prevStars, params.starsEarned),
    },
    updatedAt: Date.now(),
  };
}

/**
 * Unified SFX engine: plays crisp MP3 audio from `public/audio/` (from v4-unified)
 * with instant procedural Web Audio fallback when offline or headless.
 */
export function playGameSfx(kind: 'hit' | 'wrong' | 'ultimate' | 'victory'): void {
  try {
    if (typeof window !== 'undefined' && typeof Audio !== 'undefined') {
      const mp3Map: Record<typeof kind, string> = {
        hit: 'audio/right.mp3',
        wrong: 'audio/wrong.mp3',
        ultimate: 'audio/win.mp3',
        victory: 'audio/win.mp3',
      };
      const audio = new Audio(assetUrl(mp3Map[kind]));
      audio.volume = kind === 'wrong' ? 0.5 : 0.6;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => playWebAudioFallback(kind));
      }
      return;
    }
  } catch {
    // fallback below
  }
  playWebAudioFallback(kind);
}

function playWebAudioFallback(kind: 'hit' | 'wrong' | 'ultimate' | 'victory'): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (kind === 'hit') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.14);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.19);
    } else if (kind === 'wrong') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(130, now + 0.22);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (kind === 'ultimate') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(330, now);
      osc.frequency.exponentialRampToValueAtTime(1174, now + 0.35);
      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.start(now);
      osc.stop(now + 0.44);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.1);
      osc.frequency.setValueAtTime(783.99, now + 0.2);
      osc.frequency.setValueAtTime(1046.5, now + 0.3);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.start(now);
      osc.stop(now + 0.56);
    }
  } catch {
    // ignore in headless/restricted contexts
  }
}

/**
 * Vietnamese SpeechSynthesis helper for Primary Math (K1–K5).
 */
export function speakVietnamese(text: string): void {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const clean = text.replace(/\$+/g, '').replace(/\\times/g, ' nhân ').replace(/\\dfrac/g, ' phân số ');
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = 'vi-VN';
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore
  }
}
