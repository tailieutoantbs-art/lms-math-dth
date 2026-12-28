/**
 * TBS Math Universe — Spark Plan Daily Quota Telemetry
 * Tracks estimated daily Firestore / RTDB operations locally so teachers & admins
 * always see clear safety margins on Firebase Spark Free Tier before needing Blaze.
 */

export interface DailyQuotaSnapshot {
  dateKey: string;
  firestoreReads: number;
  firestoreWrites: number;
  firestoreDeletes: number;
  rtdbOps: number;
  staticCdnHits: number;
}

export const SPARK_DAILY_LIMITS = {
  firestoreReads: 50_000,
  firestoreWrites: 20_000,
  firestoreDeletes: 20_000,
  rtdbConcurrentConnections: 100,
  r2FreeStorageGb: 10,
} as const;

const QUOTA_KEY = 'tbs_universe_quota_telemetry_v4';

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function loadDailyQuotaTelemetry(): DailyQuotaSnapshot {
  const today = todayKey();
  try {
    const raw = localStorage.getItem(QUOTA_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyQuotaSnapshot>;
      if (parsed.dateKey === today) {
        return {
          dateKey: today,
          firestoreReads: Number(parsed.firestoreReads || 0),
          firestoreWrites: Number(parsed.firestoreWrites || 0),
          firestoreDeletes: Number(parsed.firestoreDeletes || 0),
          rtdbOps: Number(parsed.rtdbOps || 0),
          staticCdnHits: Number(parsed.staticCdnHits || 0),
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    dateKey: today,
    firestoreReads: 0,
    firestoreWrites: 0,
    firestoreDeletes: 0,
    rtdbOps: 0,
    staticCdnHits: 0,
  };
}

export function recordQuotaEvent(
  metric: keyof Omit<DailyQuotaSnapshot, 'dateKey'>,
  delta = 1
): DailyQuotaSnapshot {
  const snap = loadDailyQuotaTelemetry();
  snap[metric] = Math.max(0, snap[metric] + delta);
  try {
    localStorage.setItem(QUOTA_KEY, JSON.stringify(snap));
  } catch {
    // ignore
  }
  return snap;
}

export function getSparkUsagePercentages(snap: DailyQuotaSnapshot): {
  readPct: number;
  writePct: number;
  deletePct: number;
  cacheSavingsPct: number;
} {
  const readPct = Math.min(100, (snap.firestoreReads / SPARK_DAILY_LIMITS.firestoreReads) * 100);
  const writePct = Math.min(100, (snap.firestoreWrites / SPARK_DAILY_LIMITS.firestoreWrites) * 100);
  const deletePct = Math.min(100, (snap.firestoreDeletes / SPARK_DAILY_LIMITS.firestoreDeletes) * 100);
  const totalReads = snap.firestoreReads + snap.staticCdnHits;
  const cacheSavingsPct = totalReads > 0 ? Math.round((snap.staticCdnHits / totalReads) * 100) : 100;
  return { readPct, writePct, deletePct, cacheSavingsPct };
}
