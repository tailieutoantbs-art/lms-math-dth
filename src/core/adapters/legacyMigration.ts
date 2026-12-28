import {
  UnifiedQuestionSchema,
  type CognitiveLevel,
  type QuestionType,
  type UnifiedQuestion,
} from '@core/schemas';
import { computeCanonicalQuestionHash } from '@core/storage/storageArchitecture';

export interface LegacyBankQRow {
  id?: string;
  type?: string;
  level?: string;
  grade?: number | string;
  subject?: string;
  chapter?: string;
  topic?: string;
  question?: string;
  options?: string[];
  answer?: string;
  explain?: string;
  imageIds?: string[];
}

export function normalizeLegacyType(raw?: string): QuestionType {
  const t = String(raw || 'MC').trim().toUpperCase();
  if (t === 'TF' || t === 'DS' || t === 'ĐS') return 'TF';
  if (t === 'SA' || t === 'TLN') return 'SA';
  if (t === 'ES' || t === 'TL') return 'ES';
  return 'MC';
}

export function normalizeLegacyLevel(raw?: string): CognitiveLevel {
  const l = String(raw || 'NB').trim().toUpperCase();
  if (l === 'TH' || l === 'H') return 'TH';
  if (l === 'VD' || l === 'V') return 'VD';
  if (l === 'VDC' || l === 'C') return 'VDC';
  return 'NB';
}

export function inferRemedialSkillIds(chapter = '', topic = '', stem = ''): string[] {
  const hay = `${chapter} ${topic} ${stem}`.toLowerCase();
  const rules: Array<[string, RegExp]> = [
    ['S16', /parabol|bậc hai.*hàm số|đỉnh|tam thức/],
    ['S15', /bất phương trình|xét dấu|nhị thức|bất đẳng thức/],
    ['S14', /lượng giác|sin|cos|tan|cot/],
    ['S13', /pytago|đồng dạng|tam giác vuông|hệ thức lượng/],
    ['S12', /góc|song song|tam giác|đường thẳng|hình học/],
    ['S11', /hàm số bậc nhất|đồ thị|hệ số góc|đồng biến|nghịch biến/],
    ['S10', /phương trình bậc hai|vi-ét|viet|biệt thức|\\delta/],
    ['S09', /hệ phương trình|hai ẩn/],
    ['S08', /căn bậc hai|căn thức|\\sqrt/],
    ['S07', /nhân tử|phân tích đa thức/],
    ['S06', /hằng đẳng thức/],
    ['S05', /đa thức|đơn thức/],
    ['S04', /tỉ lệ thức|dãy tỉ số/],
    ['S03', /phân số|số hữu tỉ/],
    ['S02', /số nguyên|ước|bội|chia hết/],
    ['S01', /số tự nhiên|lũy thừa|thứ tự thực hiện/],
  ];
  const matched: string[] = [];
  for (const [id, regex] of rules) {
    if (regex.test(hay)) matched.push(id);
  }
  return matched.slice(0, 3);
}

/**
 * Converts a legacy BankQ v3 row into a validated UnifiedQuestion v4 object.
 */
export function legacyBankQToUnifiedV4(row: LegacyBankQRow, timestamp = Date.now()): UnifiedQuestion {
  const grade = Math.min(12, Math.max(1, Number(row.grade) || 10));
  const stem = String(row.question || '').trim();
  const options = Array.isArray(row.options)
    ? row.options.map((o) => String(o ?? '').trim()).filter((o) => o.length > 0)
    : [];
  const contentHash = computeCanonicalQuestionHash(stem, options);
  const type = normalizeLegacyType(row.type);
  const level = normalizeLegacyLevel(row.level);

  return UnifiedQuestionSchema.parse({
    schemaVersion: 'tbs-question/v4',
    id: String(row.id || `T${String(grade).padStart(2, '0')}-${contentHash.slice(0, 8)}`),
    contentHash,
    type,
    level,
    grade,
    textbook: 'KNTT',
    subject: String(row.subject || 'Toán').trim() || 'Toán',
    chapter: String(row.chapter || '').trim(),
    topic: String(row.topic || '').trim(),
    idCode: String(row.id || '').split('-')[0] || '',
    stem,
    options,
    answer: String(row.answer ?? '').trim(),
    explain: String(row.explain || '').trim(),
    skillIds: inferRemedialSkillIds(row.chapter, row.topic, stem),
    media: (row.imageIds || [])
      .filter((id) => Boolean(id && id.trim()))
      .map((ref) => ({ kind: 'image-drive' as const, ref: ref.trim() })),
    auditStatus: 'approved',
    createdAt: timestamp,
    updatedAt: timestamp,
  });
}

/**
 * Exports a UnifiedQuestion v4 back to standard Vietnamese `ex_test` 3.3.4 LaTeX block.
 */
export function unifiedV4ToExTest(q: UnifiedQuestion): string {
  const headerTag = q.idCode ? `%[${q.idCode}]` : `%[T${String(q.grade).padStart(2, '0')}-${q.level}]`;
  const lines: string[] = [`\\begin{ex}${headerTag}`, q.stem];

  if (q.type === 'MC' && q.options.length > 0) {
    const answerLetter = q.answer.trim().toUpperCase();
    const answerIdx = ['A', 'B', 'C', 'D'].indexOf(answerLetter);
    lines.push('\\choice');
    q.options.slice(0, 4).forEach((opt, idx) => {
      const prefix = idx === answerIdx ? '\\True ' : '';
      lines.push(`{${prefix}${opt}}`);
    });
  } else if (q.type === 'TF' && q.options.length > 0) {
    const tokens = q.answer
      .toUpperCase()
      .replace(/[^ĐSDTF]/g, '')
      .split('');
    lines.push('\\choiceTF');
    q.options.slice(0, 4).forEach((opt, idx) => {
      const flag = tokens[idx];
      const isTrue = flag === 'Đ' || flag === 'D' || flag === 'T';
      lines.push(`{${isTrue ? '\\True ' : ''}${opt}}`);
    });
  } else if (q.type === 'SA') {
    lines.push(`\\shortans{${q.answer}}`);
  }

  if (q.explain) {
    lines.push(`\\loigiai{\n${q.explain}\n}`);
  }
  lines.push('\\end{ex}');
  return lines.join('\n');
}
