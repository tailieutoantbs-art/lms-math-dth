import type { GradedStudentRecord } from '@core/exam/scoringEngine';
import type { FsrsCard, MasteryLevel } from '@core/schemas';
import { kvGet, kvSet } from '@core/storage/unifiedIdb';
import { createFsrsErrorCard, mergeMissedItemsIntoNotebook } from './fsrsEngine';
import {
  computeObstacleStage,
  generateWeeklyRoadmapFromBottlenecks,
  type WeeklyTaskItem,
} from './remedialGraph';

/**
 * TBS Math Universe — Unified Student 360° Store & Closed-Loop Sync (Phase 4)
 * Unifies `MY STUDENTS TBS`, `ExTest Classes`, `CHAM DIEM` scoreboard, and `TT22 / TT27` reporting.
 */

export interface MonthlySnapshot {
  id: string;
  month: string; // e.g. '2026-12'
  avgScore: number;
  masteredSkillsCount: number;
  microWins: number;
  tt22Rating: 'Tốt' | 'Khá' | 'Đạt' | 'Chưa đạt';
  tt27PrimaryRating: 'Hoàn thành tốt' | 'Hoàn thành' | 'Chưa hoàn thành';
  locked: boolean;
  teacherComment: string;
  createdAt: number;
}

export interface Student360Record {
  id: string;
  sbd: string;
  fullName: string;
  className: string;
  grade: number;
  teacherName: string;
  ownerUid?: string;
  isShared?: boolean;
  parentPhone: string;
  obstacleStage: 1 | 2 | 3 | 4;
  riskTags: string[];
  adminDirective: string;
  xp: number;
  level: number;
  streakDays: number;
  microWins: number;
  competencies: {
    TDLL: number; // Tư duy & Lập luận (0..100)
    MHHT: number; // Mô hình hóa Toán học
    GQVD: number; // Giải quyết vấn đề
    GTT: number; // Giao tiếp Toán học
    CCPT: number; // Công cụ & Phương tiện học toán
  };
  skillMastery: Record<string, MasteryLevel>;
  errorNotebook: FsrsCard[];
  weeklyRoadmap: WeeklyTaskItem[];
  monthlySnapshots: MonthlySnapshot[];
  lastActiveAt: number;
}

const STORAGE_KV_KEY = 'student360_records_v4';
const PIN_HASH_KV_KEY = 'student_lock_pin_hash_v4';

export async function hashPinSalted(pin: string): Promise<string> {
  const raw = `tbs-lock-salt-v4::${pin.trim()}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback for non-secure test contexts
  let h = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export async function getStoredTeacherPinHash(): Promise<string | null> {
  return kvGet<string>(PIN_HASH_KV_KEY);
}

export async function setStoredTeacherPin(pin: string): Promise<string> {
  const clean = pin.trim();
  if (clean.length < 4) {
    throw new Error('Mã PIN mở khóa Giáo viên cần tối thiểu 4 ký tự.');
  }
  const hashed = await hashPinSalted(clean);
  await kvSet(PIN_HASH_KV_KEY, hashed);
  return hashed;
}

export async function verifyTeacherPin(pin: string): Promise<boolean> {
  const stored = await getStoredTeacherPinHash();
  if (!stored) return false;
  return (await hashPinSalted(pin)) === stored;
}

export function createSeedStudent360List(): Student360Record[] {
  const now = Date.now();
  const st1Mastery: Record<string, MasteryLevel> = {
    P01: 'mastered',
    S01: 'solid',
    S02: 'gap',
    S03: 'shaky',
    S05: 'gap',
    S06: 'gap',
    S10: 'gap',
    S15: 'shaky',
    S16: 'gap',
    S17: 'gap',
  };
  const st2Mastery: Record<string, MasteryLevel> = {
    P01: 'mastered',
    S01: 'mastered',
    S02: 'mastered',
    S03: 'solid',
    S06: 'solid',
    S10: 'shaky',
    S15: 'shaky',
    S16: 'solid',
    S17: 'shaky',
  };
  const st3Mastery: Record<string, MasteryLevel> = {
    P01: 'mastered',
    S01: 'mastered',
    S02: 'mastered',
    S03: 'mastered',
    S06: 'mastered',
    S10: 'mastered',
    S16: 'mastered',
    S17: 'solid',
    S18: 'solid',
    S19: 'solid',
  };

  return [
    {
      id: 'st360_004',
      sbd: '004',
      fullName: 'Phạm Quốc Huy',
      className: '12A1',
      grade: 12,
      teacherName: 'ThS. Đặng Thanh Hùng',
      ownerUid: 'system',
      isShared: true,
      parentPhone: '0909 *** 124',
      obstacleStage: computeObstacleStage(st1Mastery),
      riskTags: ['Mất gốc dấu ngoặc & HĐT', 'Dưới 5.0 kiểm tra GK1'],
      adminDirective: 'Ưu tiên vá xong S02 & S06 trong 2 tuần đầu trước khi luyện đề đạo hàm.',
      xp: 340,
      level: 3,
      streakDays: 2,
      microWins: 6,
      competencies: { TDLL: 42, MHHT: 38, GQVD: 45, GTT: 50, CCPT: 60 },
      skillMastery: st1Mastery,
      errorNotebook: [
        createFsrsErrorCard({ questionId: 'T12C01B01-NB-MC-001', skillId: 'S17', source: 'exam', now: now - 86400_000 }),
        createFsrsErrorCard({ questionId: 'T10C03B01-TH-MC-004', skillId: 'S16', source: 'drill', now: now - 3600_000 }),
      ],
      weeklyRoadmap: generateWeeklyRoadmapFromBottlenecks(st1Mastery, 12),
      monthlySnapshots: [
        {
          id: 'snap_2026_11_huy',
          month: '2026-11',
          avgScore: 3.6,
          masteredSkillsCount: 2,
          microWins: 4,
          tt22Rating: 'Chưa đạt',
          tt27PrimaryRating: 'Chưa hoàn thành',
          locked: true,
          teacherComment: 'Cần phụ huynh nhắc con hoàn thành thẻ vá gốc 5 phút mỗi tối.',
          createdAt: now - 25 * 86400_000,
        },
      ],
      lastActiveAt: now - 4 * 3600_000,
    },
    {
      id: 'st360_003',
      sbd: '003',
      fullName: 'Lê Ngọc Hân',
      className: '12A1',
      grade: 12,
      teacherName: 'ThS. Đặng Thanh Hùng',
      ownerUid: 'system',
      isShared: true,
      parentPhone: '0918 *** 552',
      obstacleStage: computeObstacleStage(st2Mastery),
      riskTags: ['Chậm trình bày Tự luận'],
      adminDirective: '',
      xp: 920,
      level: 6,
      streakDays: 5,
      microWins: 14,
      competencies: { TDLL: 66, MHHT: 62, GQVD: 64, GTT: 72, CCPT: 75 },
      skillMastery: st2Mastery,
      errorNotebook: [
        createFsrsErrorCard({ questionId: 'T12C01B02-TH-TF-001', skillId: 'S17', source: 'omr', now: now - 7200_000 }),
      ],
      weeklyRoadmap: generateWeeklyRoadmapFromBottlenecks(st2Mastery, 12),
      monthlySnapshots: [
        {
          id: 'snap_2026_11_han',
          month: '2026-11',
          avgScore: 6.2,
          masteredSkillsCount: 5,
          microWins: 11,
          tt22Rating: 'Đạt',
          tt27PrimaryRating: 'Hoàn thành',
          locked: false,
          teacherComment: 'Tiến bộ rõ rệt ở phần Trắc nghiệm, cần rèn thêm bước giải tự luận.',
          createdAt: now - 20 * 86400_000,
        },
      ],
      lastActiveAt: now - 2 * 3600_000,
    },
    {
      id: 'st360_001',
      sbd: '001',
      fullName: 'Nguyễn Minh Anh',
      className: '12A1',
      grade: 12,
      teacherName: 'ThS. Đặng Thanh Hùng',
      ownerUid: 'system',
      isShared: true,
      parentPhone: '0903 *** 889',
      obstacleStage: computeObstacleStage(st3Mastery),
      riskTags: [],
      adminDirective: 'Bồi dưỡng câu vận dụng cao thi THPT & hướng dẫn bạn cùng bàn.',
      xp: 2480,
      level: 12,
      streakDays: 14,
      microWins: 32,
      competencies: { TDLL: 92, MHHT: 88, GQVD: 90, GTT: 86, CCPT: 94 },
      skillMastery: st3Mastery,
      errorNotebook: [],
      weeklyRoadmap: generateWeeklyRoadmapFromBottlenecks(st3Mastery, 12),
      monthlySnapshots: [
        {
          id: 'snap_2026_11_anh',
          month: '2026-11',
          avgScore: 9.25,
          masteredSkillsCount: 10,
          microWins: 28,
          tt22Rating: 'Tốt',
          tt27PrimaryRating: 'Hoàn thành tốt',
          locked: true,
          teacherComment: 'Nắm vững kiến thức, có tố chất thủ khoa khối A00/A01.',
          createdAt: now - 18 * 86400_000,
        },
      ],
      lastActiveAt: now - 1800_000,
    },
    {
      id: 'st360_k5_01',
      sbd: '501',
      fullName: 'Trần Bảo Ngọc',
      className: '5A2',
      grade: 5,
      teacherName: 'Cô Nguyễn Thu Hà',
      parentPhone: '0988 *** 301',
      obstacleStage: 3,
      riskTags: ['Nhầm đổi đơn vị thể tích'],
      adminDirective: '',
      xp: 640,
      level: 5,
      streakDays: 6,
      microWins: 18,
      competencies: { TDLL: 78, MHHT: 74, GQVD: 76, GTT: 82, CCPT: 85 },
      skillMastery: { P01: 'solid', S01: 'shaky' },
      errorNotebook: [
        createFsrsErrorCard({ questionId: 'T05C01B01-NB-MC-001', skillId: 'P01', source: 'game3d', now: now - 3600_000 }),
      ],
      weeklyRoadmap: generateWeeklyRoadmapFromBottlenecks({ P01: 'solid', S01: 'shaky' }, 5),
      monthlySnapshots: [
        {
          id: 'snap_2026_11_ngoc',
          month: '2026-11',
          avgScore: 8.5,
          masteredSkillsCount: 1,
          microWins: 15,
          tt22Rating: 'Tốt',
          tt27PrimaryRating: 'Hoàn thành tốt',
          locked: false,
          teacherComment: 'Học sinh Tiểu học hứng thú cao với Đảo Voxel 3D (Thông tư 27: Hoàn thành tốt).',
          createdAt: now - 15 * 86400_000,
        },
      ],
      lastActiveAt: now - 6 * 3600_000,
    },
  ];
}

export async function loadStudent360Records(): Promise<Student360Record[]> {
  const saved = await kvGet<Student360Record[]>(STORAGE_KV_KEY);
  if (Array.isArray(saved) && saved.length > 0) return saved;
  const seed = createSeedStudent360List();
  await kvSet(STORAGE_KV_KEY, seed);
  return seed;
}

export async function saveStudent360Records(records: Student360Record[]): Promise<void> {
  await kvSet(STORAGE_KV_KEY, records);
}

/**
 * Closed-Loop Sync (Zone 2 -> Zone 3):
 * Ingests graded exam/OMR records, updates competencies & XP, and automatically pushes
 * missed questions into each student's FSRS Error Notebook!
 */
export function syncZone2GradesIntoStudent360(
  current: Student360Record[],
  gradedRecords: GradedStudentRecord[]
): { updated: Student360Record[]; syncedStudents: number; addedCards: number } {
  const byKey = new Map(current.map((s) => [`${s.sbd}::${s.fullName.toLowerCase()}`, { ...s }]));
  let syncedStudents = 0;
  let addedCards = 0;

  for (const g of gradedRecords) {
    if (g.status !== 'graded') continue;
    const exactKey = `${g.sbd}::${g.name.toLowerCase()}`;
    let target = byKey.get(exactKey);
    if (!target) {
      // Fallback match by fullName
      target = Array.from(byKey.values()).find((s) => s.fullName.toLowerCase() === g.name.toLowerCase());
    }

    const missedItems = [
      ...g.wrongP1.map((n) => ({ questionId: `${g.examCode}-P1-C${n}`, skillId: 'S17', source: g.source === 'omr-cv' ? ('omr' as const) : ('exam' as const) })),
      ...g.wrongP2.map((t) => ({ questionId: `${g.examCode}-P2-C${t}`, skillId: 'S17', source: g.source === 'omr-cv' ? ('omr' as const) : ('exam' as const) })),
      ...g.wrongP3.map((n) => ({ questionId: `${g.examCode}-P3-C${n}`, skillId: 'S18', source: g.source === 'omr-cv' ? ('omr' as const) : ('exam' as const) })),
    ];

    if (!target) {
      const created: Student360Record = {
        id: `st360_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        sbd: g.sbd,
        fullName: g.name,
        className: g.className || '12A1',
        grade: Number(g.className.match(/\d+/)?.[0] ?? 12),
        teacherName: 'Giáo viên bộ môn',
        parentPhone: '',
        obstacleStage: g.total < 5 ? 1 : g.total < 6.5 ? 2 : g.total < 8 ? 3 : 4,
        riskTags: g.total < 5 ? [`Điểm kiểm tra ${g.total}đ (<5.0)`] : [],
        adminDirective: '',
        xp: Math.round(g.total * 20),
        level: 1,
        streakDays: 1,
        microWins: g.total >= 5 ? 1 : 0,
        competencies: {
          TDLL: Math.min(100, Math.round((g.total / Math.max(1, g.maxPoints)) * 100)),
          MHHT: Math.min(100, Math.round((g.total / Math.max(1, g.maxPoints)) * 95)),
          GQVD: Math.min(100, Math.round((g.total / Math.max(1, g.maxPoints)) * 98)),
          GTT: 70,
          CCPT: 75,
        },
        skillMastery: {},
        errorNotebook: mergeMissedItemsIntoNotebook([], missedItems),
        weeklyRoadmap: [],
        monthlySnapshots: [],
        lastActiveAt: g.submittedAt,
      };
      byKey.set(exactKey, created);
      syncedStudents++;
      addedCards += missedItems.length;
    } else {
      const beforeLen = target.errorNotebook.length;
      const mergedNotebook = mergeMissedItemsIntoNotebook(target.errorNotebook, missedItems);
      addedCards += Math.max(0, mergedNotebook.length - beforeLen);
      const updatedRec: Student360Record = {
        ...target,
        errorNotebook: mergedNotebook,
        xp: target.xp + Math.round(g.total * 10),
        microWins: target.microWins + (g.total >= 6.5 ? 1 : 0),
        lastActiveAt: Math.max(target.lastActiveAt, g.submittedAt),
      };
      byKey.set(`${updatedRec.sbd}::${updatedRec.fullName.toLowerCase()}`, updatedRec);
      syncedStudents++;
    }
  }

  return { updated: Array.from(byKey.values()), syncedStudents, addedCards };
}

export function buildZaloParentSummary(student: Student360Record): string {
  const dueCount = student.errorNotebook.filter((c) => !c.mastered).length;
  const stageLabels: Record<number, string> = {
    1: 'Chặng 1 (Đang vá gốc nền tảng)',
    2: 'Chặng 2 (Đang củng cố kiến thức cơ bản)',
    3: 'Chặng 3 (Vững cơ bản — Tăng tốc)',
    4: 'Chặng 4 (Vững chắc — Bứt phá)',
  };
  const latestSnap = student.monthlySnapshots[0];
  return [
    `📘 BÁO CÁO TIẾN BỘ MÔN TOÁN — TBS MATH UNIVERSE`,
    `• Học sinh: ${student.fullName} (Lớp ${student.className} · SBD ${student.sbd})`,
    `• Mức độ hiện tại: ${stageLabels[student.obstacleStage]}`,
    `• Thành tích rèn luyện: ${student.microWins} Micro-Wins · Chuỗi ${student.streakDays} ngày · Cấp ${student.level} (${student.xp} XP)`,
    `• Sổ tay Phục thù FSRS: còn ${dueCount} lỗi sai cần ôn theo lịch nhắc thông minh`,
    latestSnap
      ? `• Đánh giá gần nhất (${latestSnap.month}): TB ${latestSnap.avgScore}đ — ${student.grade <= 5 ? `TT27: ${latestSnap.tt27PrimaryRating}` : `TT22: ${latestSnap.tt22Rating}`}`
      : '',
    latestSnap?.teacherComment ? `• Nhận xét của Thầy/Cô: ${latestSnap.teacherComment}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildCertificateHtml(student: Student360Record, achievementTitle: string): string {
  return `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><title>Chứng nhận — ${student.fullName}</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  body { font-family: 'Times New Roman', serif; background: #f8fafc; margin: 0; padding: 24px; color: #0f172a; }
  .cert { max-width: 960px; margin: 0 auto; background: #fff; border: 10px double #1d4ed8; padding: 48px; text-align: center; box-shadow: 0 20px 50px rgba(15,23,42,0.12); }
  .school { font-size: 16px; font-weight: 700; letter-spacing: 1px; color: #1e3a8a; }
  .title { font-size: 38px; font-weight: 800; color: #d97706; margin: 18px 0 8px; letter-spacing: 2px; }
  .name { font-size: 34px; font-weight: 800; color: #1d4ed8; margin: 18px 0; }
  .desc { font-size: 18px; line-height: 1.6; max-width: 720px; margin: 0 auto; }
  .footer { display: flex; justify-content: space-between; margin-top: 48px; padding: 0 40px; font-size: 15px; }
</style></head><body>
<div class="cert">
  <div class="school">TRƯỜNG TH – THCS – THPT THANH BÌNH (TBS) · TBS MATH UNIVERSE</div>
  <div class="title">GIẤY CHỨNG NHẬN TIẾN BỘ</div>
  <p style="font-size:17px">Trân trọng tuyên dương em:</p>
  <div class="name">${student.fullName}</div>
  <p class="desc">Học sinh lớp <b>${student.className}</b> đã xuất sắc hoàn thành mục tiêu:<br/>
  <b>${achievementTitle}</b><br/>
  Đạt <b>${student.microWins} Micro-Wins</b> · <b>${student.xp} XP</b> · Chuỗi học tập <b>${student.streakDays} ngày liên tiếp</b>.</p>
  <div class="footer">
    <div>Ngày cấp: ${new Date().toLocaleDateString('vi-VN')}</div>
    <div><b>Giáo viên phụ trách</b><br/><br/>${student.teacherName}</div>
  </div>
</div></body></html>`;
}
