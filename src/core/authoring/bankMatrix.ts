import type { CognitiveLevel, QuestionType, UnifiedQuestion } from '@core/schemas';

export interface MatrixRowSpec {
  id: string;
  grade: number | 'all';
  type: QuestionType;
  level: CognitiveLevel;
  chapterKeyword: string;
  count: number;
}

export interface MatrixShortfall {
  rowId: string;
  label: string;
  requested: number;
  picked: number;
  missing: number;
}

export interface MatrixPickResult {
  picked: UnifiedQuestion[];
  shortfalls: MatrixShortfall[];
  totalRequested: number;
}

export const MATRIX_PRESETS: Record<string, { name: string; description: string; rows: MatrixRowSpec[] }> = {
  thpt_12_4_6: {
    name: 'Mẫu THPT 2025 (12 TN · 4 Đ/S · 6 TLN)',
    description: 'Cấu trúc chuẩn Đề minh họa Toán THPT 2025 của Bộ GD&ĐT (22 câu · 10 điểm)',
    rows: [
      { id: 'r1', grade: 12, type: 'MC', level: 'NB', chapterKeyword: '', count: 6 },
      { id: 'r2', grade: 12, type: 'MC', level: 'TH', chapterKeyword: '', count: 4 },
      { id: 'r3', grade: 12, type: 'MC', level: 'VD', chapterKeyword: '', count: 2 },
      { id: 'r4', grade: 12, type: 'TF', level: 'TH', chapterKeyword: '', count: 2 },
      { id: 'r5', grade: 12, type: 'TF', level: 'VD', chapterKeyword: '', count: 2 },
      { id: 'r6', grade: 12, type: 'SA', level: 'TH', chapterKeyword: '', count: 3 },
      { id: 'r7', grade: 12, type: 'SA', level: 'VD', chapterKeyword: '', count: 3 },
    ],
  },
  cv7991_45p: {
    name: 'Kiểm tra 45p CV 7991 (12 TN · 2 Đ/S · 4 TLN)',
    description: 'Cấu trúc kiểm tra định kỳ theo Công văn 7991 (7đ khách quan + 3đ tự luận)',
    rows: [
      { id: 'c1', grade: 10, type: 'MC', level: 'NB', chapterKeyword: '', count: 6 },
      { id: 'c2', grade: 10, type: 'MC', level: 'TH', chapterKeyword: '', count: 6 },
      { id: 'c3', grade: 10, type: 'TF', level: 'TH', chapterKeyword: '', count: 2 },
      { id: 'c4', grade: 10, type: 'SA', level: 'VD', chapterKeyword: '', count: 4 },
    ],
  },
  gameshow_4v: {
    name: 'Đề Game Show 4 Vòng (12 câu)',
    description: '6 MC Khởi động · 2 Đ/S Vượt chướng ngại · 4 TLN Tăng tốc/Về đích',
    rows: [
      { id: 'g1', grade: 10, type: 'MC', level: 'NB', chapterKeyword: '', count: 6 },
      { id: 'g2', grade: 10, type: 'TF', level: 'TH', chapterKeyword: '', count: 2 },
      { id: 'g3', grade: 10, type: 'SA', level: 'TH', chapterKeyword: '', count: 4 },
    ],
  },
};

/**
 * Smart Anti-Clone Matrix Picker:
 *  - Avoids selecting two questions sharing the same `variantGroupId`
 *  - Prioritizes least-used questions (`usageCount` ascending)
 *  - Reports exact shortfalls per matrix row
 */
export function pickQuestionsByMatrix(
  pool: UnifiedQuestion[],
  rows: MatrixRowSpec[],
  options: { approvedOnly?: boolean } = {}
): MatrixPickResult {
  const usedIds = new Set<string>();
  const usedVariants = new Set<string>();
  const picked: UnifiedQuestion[] = [];
  const shortfalls: MatrixShortfall[] = [];
  let totalRequested = 0;

  for (const row of rows) {
    if (row.count <= 0) continue;
    totalRequested += row.count;
    const kw = row.chapterKeyword.trim().toLowerCase();

    const candidates = pool
      .filter((q) => {
        if (usedIds.has(q.id)) return false;
        if (options.approvedOnly && q.auditStatus !== 'approved') return false;
        if (row.grade !== 'all' && q.grade !== row.grade) return false;
        if (q.type !== row.type) return false;
        if (q.level !== row.level) return false;
        if (kw && !`${q.chapter} ${q.topic} ${q.stem}`.toLowerCase().includes(kw)) return false;
        if (q.variantGroupId && usedVariants.has(q.variantGroupId)) return false;
        return true;
      })
      .sort((a, b) => a.usageCount - b.usageCount);

    let taken = 0;
    for (const cand of candidates) {
      if (taken >= row.count) break;
      if (cand.variantGroupId && usedVariants.has(cand.variantGroupId)) continue;
      picked.push(cand);
      usedIds.add(cand.id);
      if (cand.variantGroupId) usedVariants.add(cand.variantGroupId);
      taken++;
    }

    if (taken < row.count) {
      shortfalls.push({
        rowId: row.id,
        label: `Khối ${row.grade === 'all' ? 'tất cả' : row.grade} · ${row.type} · ${row.level}${kw ? ` ("${row.chapterKeyword}")` : ''}`,
        requested: row.count,
        picked: taken,
        missing: row.count - taken,
      });
    }
  }

  return { picked, shortfalls, totalRequested };
}

export interface DuplicateGroup {
  hash: string;
  items: UnifiedQuestion[];
}

export function findDuplicateGroups(questions: UnifiedQuestion[]): DuplicateGroup[] {
  const byHash = new Map<string, UnifiedQuestion[]>();
  for (const q of questions) {
    const arr = byHash.get(q.contentHash) ?? [];
    arr.push(q);
    byHash.set(q.contentHash, arr);
  }
  const groups: DuplicateGroup[] = [];
  for (const [hash, items] of byHash.entries()) {
    if (items.length > 1) groups.push({ hash, items });
  }
  return groups;
}
