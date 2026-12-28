import { getTt22Rank, round2, type GradedStudentRecord } from './scoringEngine';

/**
 * TBS Math Universe — Classical Test Theory (CTT), Quartiles, Exam-Code Fairness
 * & Pedagogical Report Engine (Unifies `CHAM DIEM WEB`, `stex-studio`, and `ExamHub`).
 */

export interface ExamCodeComparison {
  code: string;
  count: number;
  mean: number;
  deltaFromClass: number;
  passRatePct: number;
  min: number;
  max: number;
  anomaly: boolean;
}

export interface ItemCttMetric {
  itemKey: string; // e.g. 'P1-C3', 'P2-C1b', 'P3-C2'
  label: string;
  part: 'P1' | 'P2' | 'P3';
  pValue: number; // proportion correct (0..1)
  discriminationD: number; // 27% upper - 27% lower (-1..1)
  calibratedLevel: 'NB' | 'TH' | 'VD' | 'VDC';
  suspectFlag: string | null;
}

export interface ClassAnalyticsReport {
  totalStudents: number;
  gradedCount: number;
  missingCount: number;
  flaggedCount: number;
  mean: number;
  median: number;
  stdDev: number;
  q1: number;
  q3: number;
  minScore: number;
  maxScore: number;
  topStudent: string;
  lowestStudent: string;
  passRatePct: number;
  goodRatePct: number;
  histogram10: number[]; // bins [0-1), [1-2), ..., [9-10]
  ranks: Record<'Giỏi' | 'Khá' | 'Đạt' | 'Chưa đạt' | 'Thiếu bài', number>;
  partMasteryPct: { p1: number; p2: number; p3: number; p4: number };
  codeComparisons: ExamCodeComparison[];
  itemMetrics: ItemCttMetric[];
  hardestItems: ItemCttMetric[];
  remedialStudents: GradedStudentRecord[];
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = p * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo]!;
  return sorted[lo]! + (idx - lo) * (sorted[hi]! - sorted[lo]!);
}

export function computeClassAnalytics(
  students: GradedStudentRecord[],
  partMax: { p1: number; p2: number; p3: number; p4: number } = { p1: 3, p2: 2, p3: 2, p4: 3 },
  itemCounts: { mc: number; tf: number; sa: number } = { mc: 12, tf: 2, sa: 4 }
): ClassAnalyticsReport {
  const graded = students.filter((s) => s.status === 'graded');
  const missingCount = students.length - graded.length;
  const flaggedCount = graded.filter((s) => s.flags.length > 0 || s.confidence < 0.75).length;

  const ranks: ClassAnalyticsReport['ranks'] = {
    Giỏi: 0,
    Khá: 0,
    Đạt: 0,
    'Chưa đạt': 0,
    'Thiếu bài': missingCount,
  };

  const histogram10 = new Array<number>(10).fill(0);
  const scaledScores = graded.map((s) => {
    const scaled = s.maxPoints > 0 ? round2((s.total / s.maxPoints) * 10) : s.total;
    const rank = getTt22Rank(s.total, s.maxPoints, 'graded') as keyof typeof ranks;
    ranks[rank]++;
    const bin = Math.min(9, Math.max(0, Math.floor(scaled)));
    histogram10[bin] = (histogram10[bin] ?? 0) + 1;
    return { student: s, scaled };
  });

  const sortedVals = scaledScores.map((x) => x.scaled).sort((a, b) => a - b);
  const n = sortedVals.length;
  const mean = n > 0 ? round2(sortedVals.reduce((a, b) => a + b, 0) / n) : 0;
  const variance =
    n > 0 ? sortedVals.reduce((sum, x) => sum + Math.pow(x - mean, 2), 0) / n : 0;
  const stdDev = round2(Math.sqrt(variance));
  const q1 = round2(percentile(sortedVals, 0.25));
  const median = round2(percentile(sortedVals, 0.5));
  const q3 = round2(percentile(sortedVals, 0.75));

  const sortedByScore = [...scaledScores].sort((a, b) => b.scaled - a.scaled);
  const topStudent = sortedByScore[0]?.student.name ?? '—';
  const lowestStudent = sortedByScore[sortedByScore.length - 1]?.student.name ?? '—';
  const maxScore = sortedByScore[0]?.scaled ?? 0;
  const minScore = sortedByScore[sortedByScore.length - 1]?.scaled ?? 0;

  const passRatePct = n > 0 ? round2((scaledScores.filter((x) => x.scaled >= 5).length / n) * 100) : 0;
  const goodRatePct = n > 0 ? round2((scaledScores.filter((x) => x.scaled >= 6.5).length / n) * 100) : 0;

  // Part mastery %
  const avgPart = (getter: (s: GradedStudentRecord) => number, maxVal: number) => {
    if (n === 0 || maxVal <= 0) return 0;
    const avg = graded.reduce((sum, s) => sum + getter(s), 0) / n;
    return Math.min(100, round2((avg / maxVal) * 100));
  };
  const partMasteryPct = {
    p1: avgPart((s) => s.p1, partMax.p1),
    p2: avgPart((s) => s.p2, partMax.p2),
    p3: avgPart((s) => s.p3, partMax.p3),
    p4: avgPart((s) => s.p4, partMax.p4),
  };

  // Exam-Code Difficulty Comparison
  const byCode = new Map<string, number[]>();
  scaledScores.forEach(({ student, scaled }) => {
    const code = student.examCode || '101';
    const arr = byCode.get(code) ?? [];
    arr.push(scaled);
    byCode.set(code, arr);
  });

  const codeComparisons: ExamCodeComparison[] = Array.from(byCode.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([code, vals]) => {
      const cMean = round2(vals.reduce((a, b) => a + b, 0) / vals.length);
      const delta = round2(cMean - mean);
      const cPass = round2((vals.filter((v) => v >= 5).length / vals.length) * 100);
      return {
        code,
        count: vals.length,
        mean: cMean,
        deltaFromClass: delta,
        passRatePct: cPass,
        min: Math.min(...vals),
        max: Math.max(...vals),
        anomaly: Math.abs(delta) > 1.0 && vals.length >= 2,
      };
    });

  // CTT Item Analysis (p-value & 27% upper/lower discrimination D)
  const groupSize = Math.max(1, Math.round(n * 0.27));
  const upperSet = new Set(sortedByScore.slice(0, groupSize).map((x) => x.student.id));
  const lowerSet = new Set(sortedByScore.slice(-groupSize).map((x) => x.student.id));

  const itemMetrics: ItemCttMetric[] = [];

  const pushMetric = (
    itemKey: string,
    label: string,
    part: 'P1' | 'P2' | 'P3',
    isWrong: (s: GradedStudentRecord) => boolean
  ) => {
    if (n === 0) return;
    let totalRight = 0;
    let upperRight = 0;
    let lowerRight = 0;
    for (const s of graded) {
      const right = !isWrong(s);
      if (right) {
        totalRight++;
        if (upperSet.has(s.id)) upperRight++;
        if (lowerSet.has(s.id)) lowerRight++;
      }
    }
    const pValue = round2(totalRight / n);
    const discriminationD = round2(upperRight / upperSet.size - lowerRight / lowerSet.size);
    const calibratedLevel: ItemCttMetric['calibratedLevel'] =
      pValue >= 0.78 ? 'NB' : pValue >= 0.55 ? 'TH' : pValue >= 0.3 ? 'VD' : 'VDC';
    const suspectFlag =
      discriminationD < 0.05 && n >= 4
        ? 'Độ phân biệt D thấp / âm — kiểm tra lại đáp án hoặc câu nhiễu!'
        : pValue < 0.2
          ? 'Tỷ lệ đúng quá thấp (<20%) — cân nhắc điều chỉnh độ khó.'
          : null;
    itemMetrics.push({ itemKey, label, part, pValue, discriminationD, calibratedLevel, suspectFlag });
  };

  for (let i = 1; i <= itemCounts.mc; i++) {
    pushMetric(`P1-C${i}`, `Phần I · Câu ${i}`, 'P1', (s) => s.wrongP1.includes(i));
  }
  for (let i = 1; i <= itemCounts.tf; i++) {
    for (const lt of ['a', 'b', 'c', 'd']) {
      const tag = `${i}${lt}`;
      pushMetric(`P2-C${tag}`, `Phần II · Câu ${i}${lt}`, 'P2', (s) => s.wrongP2.includes(tag));
    }
  }
  for (let i = 1; i <= itemCounts.sa; i++) {
    pushMetric(`P3-C${i}`, `Phần III · Câu ${i}`, 'P3', (s) => s.wrongP3.includes(i));
  }

  const hardestItems = [...itemMetrics].sort((a, b) => a.pValue - b.pValue).slice(0, 8);
  const remedialStudents = scaledScores
    .filter((x) => x.scaled < 5.0)
    .sort((a, b) => a.scaled - b.scaled)
    .map((x) => x.student);

  return {
    totalStudents: students.length,
    gradedCount: graded.length,
    missingCount,
    flaggedCount,
    mean,
    median,
    stdDev,
    q1,
    q3,
    minScore,
    maxScore,
    topStudent,
    lowestStudent,
    passRatePct,
    goodRatePct,
    histogram10,
    ranks,
    partMasteryPct,
    codeComparisons,
    itemMetrics,
    hardestItems,
    remedialStudents,
  };
}

export function exportScoreboardCsv(students: GradedStudentRecord[]): string {
  const header = [
    'STT',
    'SBD',
    'Họ và tên',
    'Lớp',
    'Mã đề',
    'Nguồn chấm',
    'P.I (TN)',
    'P.II (Đ/S)',
    'P.III (TLN)',
    'P.IV (TL)',
    'TỔNG',
    'Xếp loại TT22',
    'Ghi chú',
  ].join(',');

  const rows = students.map((s, idx) =>
    [
      idx + 1,
      `"${s.sbd}"`,
      `"${s.name.replace(/"/g, '""')}"`,
      `"${s.className}"`,
      `"${s.examCode}"`,
      s.source,
      s.status === 'missing' ? '' : s.p1,
      s.status === 'missing' ? '' : s.p2,
      s.status === 'missing' ? '' : s.p3,
      s.status === 'missing' ? '' : s.p4,
      s.status === 'missing' ? '' : s.total,
      `"${getTt22Rank(s.total, s.maxPoints, s.status)}"`,
      `"${s.note.replace(/"/g, '""')}"`,
    ].join(',')
  );

  return '\uFEFF' + [header, ...rows].join('\n');
}
