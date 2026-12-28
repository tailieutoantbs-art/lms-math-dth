import QRCode from 'qrcode';
import { get, ref, remove, set } from 'firebase/database';
import { getAppBaseUrl } from '@core/assetUrl';
import { getUnifiedRtdb } from '@core/firebase/firebaseConfig';
import type { ParsedExQuestion } from '@core/authoring/exTestParser';
import { recordQuotaEvent } from '@core/storage/quotaTelemetry';
import {
  extractAnswerKeyFromParsedQuestions,
  type ExamCodeAnswerKey,
  type GradedStudentRecord,
} from './scoringEngine';

/**
 * TBS Math Universe — Unified Exam Room Service (`/exam_rooms/{roomCode}`)
 *
 * Strictly adheres to hardened `database.rules.json`:
 *  - `/exam_rooms/{roomCode}/meta`         : Room status, ownerUid, title, answersReleased
 *  - `/exam_rooms/{roomCode}/public_exam`  : Questions STRIPPED of all answer flags & solutions!
 *  - `/exam_rooms/{roomCode}/answer_key`   : Owner-only until `answersReleased === true`
 *  - `/exam_rooms/{roomCode}/submissions`  : Create-only student submissions
 */

export interface PublicExamQuestion {
  index: number;
  idCode: string;
  kind: ParsedExQuestion['kind'];
  level: ParsedExQuestion['level'];
  stem: string;
  choices: Array<{ label: string; text: string }>;
}

export interface PublicExamPackage {
  schema: 'tbs-exam-room/v4';
  roomCode: string;
  title: string;
  durationMinutes: number;
  maxTabSwitches: number;
  autoSubmitOnViolation: boolean;
  questions: PublicExamQuestion[];
}

export function stripAnswersForPublicExam(
  questions: ParsedExQuestion[],
  meta: {
    roomCode: string;
    title: string;
    durationMinutes: number;
    maxTabSwitches: number;
    autoSubmitOnViolation: boolean;
  }
): PublicExamPackage {
  return {
    schema: 'tbs-exam-room/v4',
    roomCode: meta.roomCode,
    title: meta.title,
    durationMinutes: meta.durationMinutes,
    maxTabSwitches: meta.maxTabSwitches,
    autoSubmitOnViolation: meta.autoSubmitOnViolation,
    questions: questions.map((q) => ({
      index: q.index,
      idCode: q.idCode,
      kind: q.kind,
      level: q.level,
      stem: q.stem,
      choices: q.choices.map((c) => ({ label: c.label, text: c.text })),
    })),
  };
}

/**
 * Generates a REAL scannable QR code PNG DataURL using `qrcode` (never a fake decorative SVG!).
 */
export async function generateRealQrDataUrl(targetUrl: string): Promise<string> {
  return QRCode.toDataURL(targetUrl, {
    width: 240,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: '#0f172a', light: '#ffffff' },
  });
}

export async function publishUnifiedExamRoom(params: {
  roomCode: string;
  ownerUid: string;
  title: string;
  durationMinutes: number;
  maxTabSwitches: number;
  autoSubmitOnViolation: boolean;
  questions: ParsedExQuestion[];
  extraCodeKeys?: ExamCodeAnswerKey[];
}): Promise<{ publicPkg: PublicExamPackage; roomUrl: string }> {
  const cleanCode = params.roomCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (cleanCode.length < 3) {
    throw new Error('Mã phòng thi cần tối thiểu 3 ký tự (chữ/số).');
  }

  const db = getUnifiedRtdb();
  const now = Date.now();
  const publicPkg = stripAnswersForPublicExam(params.questions, {
    roomCode: cleanCode,
    title: params.title,
    durationMinutes: params.durationMinutes,
    maxTabSwitches: params.maxTabSwitches,
    autoSubmitOnViolation: params.autoSubmitOnViolation,
  });

  const primaryKey = extractAnswerKeyFromParsedQuestions(params.questions, '101');
  const keysMap: Record<string, ExamCodeAnswerKey> = { [primaryKey.code]: primaryKey };
  (params.extraCodeKeys ?? []).forEach((k) => {
    keysMap[k.code] = k;
  });

  // 1. Write meta first (sets ownerUid & isOpen for subsequent rule checks)
  await set(ref(db, `exam_rooms/${cleanCode}/meta`), {
    schema: 'tbs-exam-room/v4',
    roomCode: cleanCode,
    ownerUid: params.ownerUid,
    title: params.title.slice(0, 200),
    isOpen: true,
    answersReleased: false,
    updatedAt: now,
  });

  // 2. Write sanitized public_exam (ZERO answers exposed!)
  await set(ref(db, `exam_rooms/${cleanCode}/public_exam`), {
    schema: 'tbs-exam-room/v4',
    payloadJson: JSON.stringify(publicPkg),
    updatedAt: now,
  });

  // 3. Write protected answer_key (readable only by ownerUid until answersReleased === true)
  await set(ref(db, `exam_rooms/${cleanCode}/answer_key`), {
    keysJson: JSON.stringify(keysMap),
    updatedAt: now,
  });

  recordQuotaEvent('rtdbOps', 3);

  return {
    publicPkg,
    roomUrl: `${getAppBaseUrl()}?room=${encodeURIComponent(cleanCode)}`,
  };
}

export async function pullRoomSubmissionsFromRtdb(roomCode: string): Promise<GradedStudentRecord[]> {
  const cleanCode = roomCode.trim().toUpperCase();
  const db = getUnifiedRtdb();
  const snap = await get(ref(db, `exam_rooms/${cleanCode}/submissions`));
  recordQuotaEvent('rtdbOps', 1);
  if (!snap.exists()) return [];
  const val = snap.val() as Record<string, Record<string, unknown>>;
  return Object.values(val).map((row) => ({
    id: String(row.id ?? `sub_${Date.now()}`),
    sbd: String(row.sbd ?? ''),
    name: String(row.studentName ?? 'Học sinh'),
    className: String(row.studentClass ?? ''),
    examCode: String(row.examCode ?? '101'),
    status: 'graded',
    source: 'online',
    p1: Number(row.p1 ?? 0),
    p2: Number(row.p2 ?? 0),
    p3: Number(row.p3 ?? 0),
    p4: Number(row.p4 ?? 0),
    total: Number(row.totalPoints ?? 0),
    maxPoints: Number(row.maxPoints ?? 10),
    confidence: 1,
    flags: Number(row.tabSwitchCount ?? 0) > 0 ? [`Chuyển tab ${row.tabSwitchCount} lần`] : [],
    wrongP1: Array.isArray(row.wrongP1) ? (row.wrongP1 as number[]) : [],
    wrongP2: Array.isArray(row.wrongP2) ? (row.wrongP2 as string[]) : [],
    wrongP3: Array.isArray(row.wrongP3) ? (row.wrongP3 as number[]) : [],
    essayVerdicts: [],
    tabSwitchCount: Number(row.tabSwitchCount ?? 0),
    note: String(row.note ?? ''),
    submittedAt: Number(row.submittedAt ?? Date.now()),
  }));
}

export async function purgeExamRoomFromRtdb(roomCode: string): Promise<void> {
  const cleanCode = roomCode.trim().toUpperCase();
  const db = getUnifiedRtdb();
  await remove(ref(db, `exam_rooms/${cleanCode}/public_exam`));
  await remove(ref(db, `exam_rooms/${cleanCode}/answer_key`));
  await remove(ref(db, `exam_rooms/${cleanCode}/meta`));
  recordQuotaEvent('rtdbOps', 3);
}
