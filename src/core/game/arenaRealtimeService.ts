import { ref, set } from 'firebase/database';
import { getUnifiedRtdb } from '@core/firebase/firebaseConfig';
import { kvGet, kvSet } from '@core/storage/unifiedIdb';
import { recordQuotaEvent } from '@core/storage/quotaTelemetry';

/**
 * TBS Math Universe — Game Show Realtime 4 Devices + Class Boss Raid Co-op (40+ HS)
 * & Quest Studio 3D Campaign Manager
 */

export interface ArenaTeamState {
  name: string;
  score: number;
  starActive: boolean;
  shieldActive: boolean;
}

export interface ArenaSessionState {
  roomId: string;
  mode: 'gameshow' | 'boss-raid';
  round: 1 | 2 | 3 | 4;
  qIndex: number;
  timerSec: number;
  revealed: boolean;
  buzzerTeam: number | null;
  teams: ArenaTeamState[];
  audienceVotes: [number, number, number, number];
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  raidLog: Array<{ id: string; studentName: string; damage: number; ts: number }>;
}

export interface CustomCampaignConfig {
  grade: number;
  title: string;
  mode: 'merge' | 'override';
  openAt: string;
  closeAt: string;
  freeUnlockAll3D: boolean;
  questionIds: string[];
  updatedAt: number;
}

const CAMPAIGNS_KV_KEY = 'tbs_campaigns_v4';
const ARENA_CHANNEL_NAME = 'tbs-arena-realtime-v4';

export function createInitialArenaState(roomId = 'TBS-LIVE-01'): ArenaSessionState {
  return {
    roomId,
    mode: 'gameshow',
    round: 1,
    qIndex: 0,
    timerSec: 30,
    revealed: false,
    buzzerTeam: null,
    teams: [
      { name: 'Đội 1 · Phượng Hoàng', score: 0, starActive: false, shieldActive: false },
      { name: 'Đội 2 · Rồng Xanh', score: 0, starActive: false, shieldActive: false },
      { name: 'Đội 3 · Bạch Hổ', score: 0, starActive: false, shieldActive: false },
      { name: 'Đội 4 · Kỳ Lân', score: 0, starActive: false, shieldActive: false },
    ],
    audienceVotes: [0, 0, 0, 0],
    bossName: 'Hoàng Đế Kỳ Thi THPT 2026',
    bossHp: 12000,
    bossMaxHp: 12000,
    raidLog: [],
  };
}

/**
 * Broadcasts live Game Show / Boss Raid state locally across tabs (BroadcastChannel for LAN/projector)
 * and optionally syncs to hardened RTDB `/arena_rooms/{roomId}` when authenticated.
 */
export async function syncArenaState(
  state: ArenaSessionState,
  hostUid?: string
): Promise<void> {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(ARENA_CHANNEL_NAME);
      ch.postMessage(state);
      ch.close();
    }
  } catch {
    // ignore
  }

  if (hostUid) {
    try {
      const db = getUnifiedRtdb();
      await set(ref(db, `arena_rooms/${state.roomId}/meta`), {
        hostUid,
        mode: state.mode,
        status: 'live',
        updatedAt: Date.now(),
      });
      await set(ref(db, `arena_rooms/${state.roomId}/state`), state);
      recordQuotaEvent('rtdbOps', 2);
    } catch {
      // Offline LAN mode continues uninterrupted
    }
  }
}

export function subscribeArenaBroadcast(cb: (state: ArenaSessionState) => void): () => void {
  if (typeof BroadcastChannel === 'undefined') return () => {};
  const ch = new BroadcastChannel(ARENA_CHANNEL_NAME);
  ch.onmessage = (ev) => {
    if (ev.data && typeof ev.data === 'object' && 'roomId' in ev.data) {
      cb(ev.data as ArenaSessionState);
    }
  };
  return () => ch.close();
}

export async function loadSavedCampaigns(): Promise<Record<string, CustomCampaignConfig>> {
  return (await kvGet<Record<string, CustomCampaignConfig>>(CAMPAIGNS_KV_KEY)) ?? {};
}

export async function saveCampaignConfig(cfg: CustomCampaignConfig): Promise<Record<string, CustomCampaignConfig>> {
  const all = await loadSavedCampaigns();
  const next = { ...all, [`k${cfg.grade}`]: { ...cfg, updatedAt: Date.now() } };
  await kvSet(CAMPAIGNS_KV_KEY, next);
  return next;
}
