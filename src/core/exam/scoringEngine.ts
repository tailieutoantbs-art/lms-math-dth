import { areMathExpressionsEquivalent } from '@core/authoring/casVerifier';
import type { ParsedExQuestion } from '@core/authoring/exTestParser';
import type { EssayRubricStep, EssayStrictness, TfScoringMode } from '@core/schemas';

/**
 * TBS Math Universe — Unified CV 7991 / THPT 2025 Scoring & Rubric Engine (Phase 3)
 *
 * Supports:
 *  - Multi-exam-code answer keys (101, 102, 103, 104...)
 *  - Part I (MC), Part II (TF progressive 0.1/0.25/0.5/1.0 or linear), Part III (SA numeric equivalence)
 *  - Part IV (Essay) dynamic editable step rubric with 3 strictness modes (lenient / standard / strict)
 *  - Circular 22 (TT22) academic ranking
 */

export type EssayStepVerdict = 'dung' | 'thieu_trinh_bay' | 'sai_tinh_toan' | 'sai';

export interface ExamCodeAnswerKey {
  code: string;
  p1Mc: string[]; // ['A', 'C', ...]
  p2Tf: string[]; // ['ĐSĐS', 'SĐĐĐ', ...]
  p3Sa: string[]; // ['8', '12,5', ...]
}

export interface ScoringConfig {
  mcPoints: number;
  tfMaxPoints: number;
  tfMode: TfScoringMode;
  saPoints: number;
  essayStrictness: EssayStrictness;
  essayRubric: EssayRubricStep[];
}

export interface GradedStudentRecord {
  id: string;
  sbd: string;
  name: string;
  className: string;
  examCode: string;
  status: 'graded' | 'missing';
  source: 'online' | 'offline-json' | 'omr-cv' | 'ai-vision' | 'manual';
  p1: number;
  p2: number;
  p3: number;
  p4: number;
  total: number;
  maxPoints: number;
  confidence: number;
  flags: string[];
  wrongP1: number[]; // 1-indexed MC item numbers missed
  wrongP2: string[]; // e.g. ['1b', '2c']
  wrongP3: number[]; // 1-indexed SA item numbers missed
  essayVerdicts: EssayStepVerdict[];
  tabSwitchCount: number;
  imageRef?: string;
  note: string;
  submittedAt: number;
}

export const DEFAULT_ESSAY_RUBRIC: EssayRubricStep[] = [
  { id: 'tl_1a', questionLabel: 'Bài 1a', description: 'Thiết lập biểu thức / Tập xác định & đạo hàm đúng', maxPoints: 0.75 },
  { id: 'tl_1b', questionLabel: 'Bài 1b', description: 'Lập bảng biến thiên & kết luận cực trị/đồng biến', maxPoints: 0.75 },
  { id: 'tl_2a', questionLabel: 'Bài 2a', description: 'Chứng minh quan hệ vuông góc / thiết lập tọa độ', maxPoints: 0.75 },
  { id: 'tl_2b', questionLabel: 'Bài 2b', description: 'Tính thể tích / khoảng cách và kết luận chuẩn xác', maxPoints: 0.75 },
];

export const DEFAULT_SCORING_CONFIG: ScoringConfig = {
  mcPoints: 0.25,
  tfMaxPoints: 1.0,
  tfMode: 'cv7991_progressive',
  saPoints: 0.5,
  essayStrictness: 'standard',
  essayRubric: DEFAULT_ESSAY_RUBRIC,
};

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Scores a single CV 7991 True/False 4-statement question.
 */
export function scoreTrueFalseQuestion(
  studentFlags: string,
  correctFlags: string,
  maxPoints = 1.0,
  mode: TfScoringMode = 'cv7991_progressive'
): { points: number; matchedCount: number; wrongLetters: string[] } {
  const norm = (s: string) =>
    s
      .toUpperCase()
      .replace(/[^ĐSDTF]/g, '')
      .replace(/D|T/g, 'Đ')
      .replace(/F/g, 'S');

  const st = norm(studentFlags);
  const ans = norm(correctFlags);
  const letters = ['a', 'b', 'c', 'd'];
  let matchedCount = 0;
  const wrongLetters: string[] = [];

  for (let i = 0; i < 4; i++) {
    const expected = ans[i];
    const actual = st[i];
    if (expected && actual === expected) {
      matchedCount++;
    } else if (expected) {
      wrongLetters.push(letters[i]!);
    }
  }

  let ratio = 0;
  if (mode === 'linear') {
    ratio = matchedCount * 0.25;
  } else {
    // Official BGDDT CV 7991 / THPT 2025 progressive scale
    const table = [0, 0.1, 0.25, 0.5, 1.0];
    ratio = table[matchedCount] ?? 0;
  }

  return { points: round2(maxPoints * ratio), matchedCount, wrongLetters };
}

/**
 * Compares a student short-answer input against expected answer using numeric & fraction equivalence.
 */
export function isShortAnswerMatch(studentInput: string, expected: string): boolean {
  const s = studentInput.trim().replace(/\s+/g, '');
  const e = expected.trim().replace(/\s+/g, '');
  if (!s || !e) return false;
  if (s.replace(/\./g, ',') === e.replace(/\./g, ',')) return true;
  return areMathExpressionsEquivalent(s, e, 1e-3);
}

/**
 * Computes Part IV Essay score from dynamic step verdicts & active strictness mode.
 */
export function computeEssayScore(
  rubric: EssayRubricStep[],
  verdicts: EssayStepVerdict[],
  strictness: EssayStrictness
): number {
  const weights: Record<EssayStrictness, Record<EssayStepVerdict, number>> = {
    lenient: { dung: 1.0, thieu_trinh_bay: 0.85, sai_tinh_toan: 0.5, sai: 0 },
    standard: { dung: 1.0, thieu_trinh_bay: 0.5, sai_tinh_toan: 0.5, sai: 0 },
    strict: { dung: 1.0, thieu_trinh_bay: 0.25, sai_tinh_toan: 0, sai: 0 },
  };
  const table = weights[strictness];
  let sum = 0;
  rubric.forEach((step, idx) => {
    const v = verdicts[idx] ?? 'sai';
    sum += step.maxPoints * table[v];
  });
  return round2(sum);
}

export function getConfidenceThreshold(strictness: EssayStrictness): number {
  if (strictness === 'lenient') return 0.5;
  if (strictness === 'strict') return 0.9;
  return 0.75;
}

export function getTt22Rank(score: number, maxPoints = 10, status: 'graded' | 'missing' = 'graded'): string {
  if (status === 'missing') return 'Thiếu bài';
  const scaled = maxPoints > 0 ? (score / maxPoints) * 10 : score;
  if (scaled >= 8.0) return 'Giỏi';
  if (scaled >= 6.5) return 'Khá';
  if (scaled >= 5.0) return 'Đạt';
  return 'Chưa đạt';
}

export function extractAnswerKeyFromParsedQuestions(
  questions: ParsedExQuestion[],
  code = '101'
): ExamCodeAnswerKey {
  const p1Mc: string[] = [];
  const p2Tf: string[] = [];
  const p3Sa: string[] = [];

  for (const q of questions) {
    if (q.kind === 'MC') {
      p1Mc.push(q.choices.find((c) => c.isTrue)?.label ?? 'A');
    } else if (q.kind === 'TF') {
      p2Tf.push(q.choices.map((c) => (c.isTrue ? 'Đ' : 'S')).join(''));
    } else if (q.kind === 'SA') {
      p3Sa.push(q.shortAns.trim());
    }
  }
  return { code, p1Mc, p2Tf, p3Sa };
}

/**
 * Grades an online student submission cleanly against an answer key & scoring config.
 */
export function gradeObjectiveAnswers(params: {
  mcAnswers: Record<number, string>; // 1-indexed
  tfAnswers: Record<number, string>; // 1-indexed -> e.g. 'ĐSĐS'
  saAnswers: Record<number, string>; // 1-indexed
  key: ExamCodeAnswerKey;
  config: ScoringConfig;
}): {
  p1: number;
  p2: number;
  p3: number;
  wrongP1: number[];
  wrongP2: string[];
  wrongP3: number[];
  maxObjectivePoints: number;
} {
  const { mcAnswers, tfAnswers, saAnswers, key, config } = params;
  let p1 = 0;
  const wrongP1: number[] = [];
  key.p1Mc.forEach((ans, idx) => {
    const qNum = idx + 1;
    const given = (mcAnswers[qNum] ?? '').trim().toUpperCase();
    if (given && given === ans.trim().toUpperCase()) {
      p1 += config.mcPoints;
    } else {
      wrongP1.push(qNum);
    }
  });

  let p2 = 0;
  const wrongP2: string[] = [];
  key.p2Tf.forEach((ans, idx) => {
    const qNum = idx + 1;
    const res = scoreTrueFalseQuestion(tfAnswers[qNum] ?? '', ans, config.tfMaxPoints, config.tfMode);
    p2 += res.points;
    res.wrongLetters.forEach((lt) => wrongP2.push(`${qNum}${lt}`));
  });

  let p3 = 0;
  const wrongP3: number[] = [];
  key.p3Sa.forEach((ans, idx) => {
    const qNum = idx + 1;
    if (isShortAnswerMatch(saAnswers[qNum] ?? '', ans)) {
      p3 += config.saPoints;
    } else {
      wrongP3.push(qNum);
    }
  });

  const maxObjectivePoints = round2(
    key.p1Mc.length * config.mcPoints +
      key.p2Tf.length * config.tfMaxPoints +
      key.p3Sa.length * config.saPoints
  );

  return {
    p1: round2(p1),
    p2: round2(p2),
    p3: round2(p3),
    wrongP1,
    wrongP2,
    wrongP3,
    maxObjectivePoints,
  };
}
