import type { UnifiedClass, UnifiedQuestion } from '@core/schemas';

/**
 * TBS Math Universe — Incremental IndexedDB Engine (`tbs_math_universe_db` v1)
 *
 * Replaces 6 fragmented IndexedDB / localStorage stores and eliminates the
 * legacy `store.clear()` full-rewrite bottleneck by performing single-record
 * incremental puts/deletes with transparent in-memory fallback (for tests/private mode).
 */

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  detail: string;
  timestamp: number;
}

export interface WorkspaceBackupBundle {
  schema: 'tbs-universe-backup/v4';
  exportedAt: string;
  secretsStripped: boolean;
  kv: Record<string, unknown>;
  questions: UnifiedQuestion[];
  classes: UnifiedClass[];
  auditLogs: AuditLogEntry[];
}

const DB_NAME = 'tbs_math_universe_db';
const DB_VERSION = 1;
const STORE_KV = 'kv';
const STORE_QUESTIONS = 'questions';
const STORE_CLASSES = 'classes';
const STORE_AUDIT = 'audit_logs';

const SECRET_KV_KEYS = new Set(['gas_secret', 'gemini_api_key', 'openai_api_key']);

// In-memory fallback for environments where IndexedDB is unavailable (jsdom / private browsing)
const memStore = {
  kv: new Map<string, unknown>(),
  questions: new Map<string, UnifiedQuestion>(),
  classes: new Map<string, UnifiedClass>(),
  auditLogs: new Map<string, AuditLogEntry>(),
};

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV);
        }
        if (!db.objectStoreNames.contains(STORE_QUESTIONS)) {
          const qStore = db.createObjectStore(STORE_QUESTIONS, { keyPath: 'id' });
          qStore.createIndex('by_grade', 'grade', { unique: false });
          qStore.createIndex('by_hash', 'contentHash', { unique: false });
          qStore.createIndex('by_updatedAt', 'updatedAt', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_CLASSES)) {
          const cStore = db.createObjectStore(STORE_CLASSES, { keyPath: 'id' });
          cStore.createIndex('by_grade', 'grade', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_AUDIT)) {
          const aStore = db.createObjectStore(STORE_AUDIT, { keyPath: 'id' });
          aStore.createIndex('by_timestamp', 'timestamp', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function idbReq<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function kvGet<T>(key: string): Promise<T | null> {
  const db = await openDb();
  if (!db) return (memStore.kv.get(key) as T | undefined) ?? null;
  const tx = db.transaction(STORE_KV, 'readonly');
  const val = await idbReq(tx.objectStore(STORE_KV).get(key));
  return (val as T | undefined) ?? null;
}

export async function kvSet(key: string, value: unknown): Promise<void> {
  const db = await openDb();
  if (!db) {
    memStore.kv.set(key, value);
    return;
  }
  const tx = db.transaction(STORE_KV, 'readwrite');
  await idbReq(tx.objectStore(STORE_KV).put(value, key));
}

export async function putQuestionIncremental(question: UnifiedQuestion): Promise<void> {
  const db = await openDb();
  if (!db) {
    memStore.questions.set(question.id, question);
    return;
  }
  const tx = db.transaction(STORE_QUESTIONS, 'readwrite');
  await idbReq(tx.objectStore(STORE_QUESTIONS).put(question));
}

export async function deleteQuestionIncremental(id: string): Promise<void> {
  const db = await openDb();
  if (!db) {
    memStore.questions.delete(id);
    return;
  }
  const tx = db.transaction(STORE_QUESTIONS, 'readwrite');
  await idbReq(tx.objectStore(STORE_QUESTIONS).delete(id));
}

export async function listLocalQuestions(): Promise<UnifiedQuestion[]> {
  const db = await openDb();
  if (!db) return Array.from(memStore.questions.values());
  const tx = db.transaction(STORE_QUESTIONS, 'readonly');
  return (await idbReq(tx.objectStore(STORE_QUESTIONS).getAll())) as UnifiedQuestion[];
}

export async function putClassIncremental(cls: UnifiedClass): Promise<void> {
  const db = await openDb();
  if (!db) {
    memStore.classes.set(cls.id, cls);
    return;
  }
  const tx = db.transaction(STORE_CLASSES, 'readwrite');
  await idbReq(tx.objectStore(STORE_CLASSES).put(cls));
}

export async function listLocalClasses(): Promise<UnifiedClass[]> {
  const db = await openDb();
  if (!db) return Array.from(memStore.classes.values());
  const tx = db.transaction(STORE_CLASSES, 'readonly');
  return (await idbReq(tx.objectStore(STORE_CLASSES).getAll())) as UnifiedClass[];
}

export async function appendLocalAuditLog(entry: AuditLogEntry): Promise<void> {
  const db = await openDb();
  if (!db) {
    memStore.auditLogs.set(entry.id, entry);
    return;
  }
  const tx = db.transaction(STORE_AUDIT, 'readwrite');
  await idbReq(tx.objectStore(STORE_AUDIT).put(entry));
}

export async function listLocalAuditLogs(max = 100): Promise<AuditLogEntry[]> {
  const db = await openDb();
  let rows: AuditLogEntry[];
  if (!db) {
    rows = Array.from(memStore.auditLogs.values());
  } else {
    const tx = db.transaction(STORE_AUDIT, 'readonly');
    rows = (await idbReq(tx.objectStore(STORE_AUDIT).getAll())) as AuditLogEntry[];
  }
  return rows.sort((a, b) => b.timestamp - a.timestamp).slice(0, max);
}

export async function estimateStorageUsage(): Promise<{ usageBytes: number; quotaBytes: number }> {
  try {
    if (navigator.storage && typeof navigator.storage.estimate === 'function') {
      const est = await navigator.storage.estimate();
      return {
        usageBytes: est.usage ?? 0,
        quotaBytes: est.quota ?? 0,
      };
    }
  } catch {
    // ignore
  }
  return { usageBytes: 0, quotaBytes: 0 };
}

export async function exportWorkspaceBackup(options: { stripSecrets?: boolean } = {}): Promise<WorkspaceBackupBundle> {
  const stripSecrets = options.stripSecrets !== false;
  const db = await openDb();
  const kvObj: Record<string, unknown> = {};

  if (!db) {
    for (const [k, v] of memStore.kv.entries()) {
      if (stripSecrets && SECRET_KV_KEYS.has(k)) continue;
      kvObj[k] = v;
    }
  } else {
    const tx = db.transaction(STORE_KV, 'readonly');
    const store = tx.objectStore(STORE_KV);
    const keys = (await idbReq(store.getAllKeys())) as string[];
    for (const k of keys) {
      if (stripSecrets && SECRET_KV_KEYS.has(k)) continue;
      kvObj[k] = await idbReq(store.get(k));
    }
  }

  return {
    schema: 'tbs-universe-backup/v4',
    exportedAt: new Date().toISOString(),
    secretsStripped: stripSecrets,
    kv: kvObj,
    questions: await listLocalQuestions(),
    classes: await listLocalClasses(),
    auditLogs: await listLocalAuditLogs(200),
  };
}

export async function restoreWorkspaceBackup(
  bundle: WorkspaceBackupBundle,
  mode: 'merge' | 'replace'
): Promise<{ questionsRestored: number; classesRestored: number }> {
  if (bundle.schema !== 'tbs-universe-backup/v4') {
    throw new Error('Định dạng bản sao lưu không hợp lệ (cần tbs-universe-backup/v4).');
  }

  const db = await openDb();
  if (mode === 'replace') {
    if (!db) {
      memStore.questions.clear();
      memStore.classes.clear();
    } else {
      const tx = db.transaction([STORE_QUESTIONS, STORE_CLASSES], 'readwrite');
      await idbReq(tx.objectStore(STORE_QUESTIONS).clear());
      await idbReq(tx.objectStore(STORE_CLASSES).clear());
    }
  }

  for (const [k, v] of Object.entries(bundle.kv || {})) {
    if (SECRET_KV_KEYS.has(k)) continue;
    await kvSet(k, v);
  }
  for (const q of bundle.questions || []) {
    await putQuestionIncremental(q);
  }
  for (const c of bundle.classes || []) {
    await putClassIncremental(c);
  }
  return {
    questionsRestored: (bundle.questions || []).length,
    classesRestored: (bundle.classes || []).length,
  };
}

export function resetMemoryStoreForTests(): void {
  memStore.kv.clear();
  memStore.questions.clear();
  memStore.classes.clear();
  memStore.auditLogs.clear();
}
