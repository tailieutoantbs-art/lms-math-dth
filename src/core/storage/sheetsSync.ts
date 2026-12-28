/**
 * TBS Math Universe — Unified Layer-4 Google Sheets & Drive 5TB Apps Script Bridge
 *
 * Replaces the 3 separate Apps Script connectors in BANKQ-HUNGDT, CHAM DIEM WEB,
 * and VUI_HOC_TOAN_TBS with ONE standardized JSON bridge (`tbs-gas-bridge/v4`).
 */

export interface SheetsSyncConfig {
  gasWebAppUrl: string;
  gasSecret: string;
  bankqSheetId: string;
  scoresSheetId: string;
  driveImagesFolderId: string;
  autoSyncOnSave: boolean;
  lastSyncedAt: string | null;
}

const SHEETS_CFG_KEY = 'tbs_universe_sheets_sync_v4';

export const DEFAULT_SHEETS_SYNC_CONFIG: SheetsSyncConfig = {
  gasWebAppUrl: '',
  gasSecret: '',
  bankqSheetId: '1NH6kjk06qdVdYmoXRHhUB-X1HKxyKD7KvztmlFFqxr4',
  scoresSheetId: '1CQLHNdPjGpSN2BOkj3EFrlMwsISGGZoztp4UcT_2WlA',
  driveImagesFolderId: '1SF1FZAyt_QvRbIgljgNKOV6dckjHzEzm',
  autoSyncOnSave: false,
  lastSyncedAt: null,
};

export function loadSheetsSyncConfig(): SheetsSyncConfig {
  try {
    const raw = localStorage.getItem(SHEETS_CFG_KEY);
    if (!raw) return { ...DEFAULT_SHEETS_SYNC_CONFIG };
    const parsed = JSON.parse(raw) as Partial<SheetsSyncConfig>;
    return {
      ...DEFAULT_SHEETS_SYNC_CONFIG,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_SHEETS_SYNC_CONFIG };
  }
}

export function saveSheetsSyncConfig(cfg: SheetsSyncConfig): void {
  localStorage.setItem(SHEETS_CFG_KEY, JSON.stringify(cfg));
}

export type GasAction =
  | 'ping'
  | 'pullBankQ'
  | 'pushBankQ'
  | 'pushScores'
  | 'pullScores'
  | 'uploadImage';

export interface GasResponse<T = unknown> {
  ok: boolean;
  action: GasAction;
  message?: string;
  data?: T;
  timestamp?: string;
}

export function buildGasRequestBody(
  action: GasAction,
  cfg: SheetsSyncConfig,
  payload?: Record<string, unknown>
): string {
  return JSON.stringify({
    schema: 'tbs-gas-bridge/v4',
    action,
    secret: cfg.gasSecret || undefined,
    bankqSheetId: cfg.bankqSheetId,
    scoresSheetId: cfg.scoresSheetId,
    driveImagesFolderId: cfg.driveImagesFolderId,
    payload: payload ?? {},
  });
}

/**
 * Calls the unified Google Apps Script Web App with real JSON error handling
 * (no silent fake `{ ok: true }` no-cors fallback!).
 */
export async function callUnifiedGas<T = unknown>(
  action: GasAction,
  cfg: SheetsSyncConfig,
  payload?: Record<string, unknown>
): Promise<GasResponse<T>> {
  const url = cfg.gasWebAppUrl.trim();
  if (!url) {
    throw new Error('Chưa cấu hình URL Google Apps Script (/exec).');
  }
  if (!/^https:\/\/script\.google\.com\/macros\/s\//.test(url)) {
    throw new Error('URL Apps Script phải bắt đầu bằng https://script.google.com/macros/s/...');
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: buildGasRequestBody(action, cfg, payload),
  });

  if (!res.ok) {
    throw new Error(`Apps Script phản hồi HTTP ${res.status}. Kiểm tra quyền triển khai Web App.`);
  }

  const json = (await res.json()) as GasResponse<T>;
  if (!json.ok) {
    throw new Error(json.message || 'Apps Script báo lỗi xử lý.');
  }
  return json;
}

export const UNIFIED_GAS_TEMPLATE = `/**
 * TBS Math Universe — Unified Google Apps Script Bridge (v4)
 * Deploy as Web App: Execute as "Me", Access "Anyone" (protected by API_SECRET).
 */
const API_SECRET = 'THAY_BANG_MA_BI_MAT_CUA_THAY';

function doPost(e) {
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (API_SECRET && req.secret !== API_SECRET) {
      return jsonOut({ ok: false, action: req.action || 'unknown', message: 'Sai API_SECRET.' });
    }
    switch (req.action) {
      case 'ping':
        return jsonOut({
          ok: true,
          action: 'ping',
          message: 'Kết nối TBS Unified GAS Bridge v4 thành công!',
          timestamp: new Date().toISOString()
        });
      case 'pushScores': {
        const ss = SpreadsheetApp.openById(req.scoresSheetId);
        const tabName = (req.payload && req.payload.sheetTab) || 'KetQua_TBS_v4';
        let sh = ss.getSheetByName(tabName) || ss.insertSheet(tabName);
        const rows = (req.payload && req.payload.rows) || [];
        if (rows.length > 0) {
          sh.clearContents();
          sh.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
        }
        return jsonOut({ ok: true, action: 'pushScores', data: { written: rows.length } });
      }
      case 'uploadImage': {
        const folder = DriveApp.getFolderById(req.driveImagesFolderId);
        const bytes = Utilities.base64Decode(req.payload.base64);
        const blob = Utilities.newBlob(bytes, req.payload.mimeType || 'image/png', req.payload.fileName || 'math.png');
        const file = folder.createFile(blob);
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        return jsonOut({ ok: true, action: 'uploadImage', data: { fileId: file.getId() } });
      }
      default:
        return jsonOut({ ok: false, action: req.action || 'unknown', message: 'Hành động chưa hỗ trợ: ' + req.action });
    }
  } catch (err) {
    return jsonOut({ ok: false, action: 'error', message: String(err) });
  }
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}`;
