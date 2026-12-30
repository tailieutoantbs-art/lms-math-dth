import type { TaxonomyGrade, UnifiedQuestion } from '@core/schemas';

type TaxonomyChapter = TaxonomyGrade['chapters'][number];
type TaxonomyLesson = TaxonomyChapter['lessons'][number];

export interface ResolvedQuestionTaxonomy {
  chapterKey: string;
  chapterLabel: string;
  lessonKey: string;
  lessonLabel: string;
}

export interface LessonFilterOption {
  key: string;
  label: string;
  chapterKey: string;
  count: number;
  order: number;
}

export interface ChapterFilterOption {
  key: string;
  label: string;
  count: number;
  order: number;
  lessons: LessonFilterOption[];
}

const STOP_WORDS = new Set([
  'va', 'cua', 'cac', 'trong', 'mot', 'hai', 'ba', 'cho', 've', 'theo', 'tren',
  'voi', 'bang', 'so', 'toan', 'chuong', 'bai', 'on', 'tap', 'luyen', 'phan',
]);

function normalizeText(input: string): string {
  return (input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripChapterPrefix(raw: string): string {
  return (raw || '').replace(/^\s*ch[uươ]ơ?ng\s*(\d+|[ivx]+)\s*[:.\-–—]?\s*/i, '').trim();
}

function stripLessonPrefix(raw: string): string {
  return (raw || '').replace(/^\s*b[aà]i\s*(\d+)\s*[:.\-–—]?\s*/i, '').trim();
}

function tokenizeMeaningful(raw: string): string[] {
  return normalizeText(raw)
    .split(' ')
    .filter((tok) => tok.length >= 2 && !STOP_WORDS.has(tok));
}

function formatChapterLabel(ch: TaxonomyChapter, idx: number): string {
  const num = ch.chapterNumber ?? idx + 1;
  const clean = stripChapterPrefix(ch.name) || ch.name;
  return `Chương ${num}: ${clean}`;
}

function formatLessonLabel(ls: TaxonomyLesson, idx: number): string {
  const num = ls.lessonNumber ?? idx + 1;
  const clean = stripLessonPrefix(ls.name) || ls.name;
  return num > 0 ? `Bài ${num}: ${clean}` : clean;
}

/**
 * Matches a raw question against the canonical SGK KNTT chapter & lesson tree
 * so messy legacy chapter aliases (e.g. "Lượng giác", "Chương 1: ...", "Dãy số - CSC - CSN")
 * collapse cleanly into the exact textbook chapters and lessons without duplicates.
 */
export function resolveQuestionTaxonomy(
  q: UnifiedQuestion,
  gradeTax?: TaxonomyGrade
): ResolvedQuestionTaxonomy {
  const chapters = gradeTax?.chapters ?? [];
  const codeSource = (q.idCode || q.id || '').toUpperCase();
  const codeMatch = codeSource.match(/^T(\d{1,2})C(\d{2})(?:B(\d{2}))?/);

  let matchedChapter: TaxonomyChapter | undefined;
  let matchedChapterIdx = -1;

  // 1. Exact ID code match (T11C04B11 -> chapter code T11C04)
  if (codeMatch && chapters.length > 0) {
    const gNum = Number.parseInt(codeMatch[1]!, 10);
    const chNum = Number.parseInt(codeMatch[2]!, 10);
    const paddedCode = `T${String(gNum).padStart(2, '0')}C${codeMatch[2]}`;
    const unpaddedCode = `T${gNum}C${codeMatch[2]}`;
    matchedChapterIdx = chapters.findIndex(
      (c, i) =>
        c.code.toUpperCase() === paddedCode ||
        c.code.toUpperCase() === unpaddedCode ||
        (c.chapterNumber ?? i + 1) === chNum
    );
    if (matchedChapterIdx >= 0) matchedChapter = chapters[matchedChapterIdx];
  }

  // 2. Semantic match against canonical taxonomy chapter names
  const rawChapterClean = stripChapterPrefix(q.chapter);
  const normRawChapter = normalizeText(rawChapterClean);
  const normRawTopic = normalizeText(stripLessonPrefix(q.topic));

  if (!matchedChapter && chapters.length > 0 && (normRawChapter || normRawTopic)) {
    // 2a. Explicit chapter number in raw chapter text ("Chương 4: ...")
    const numInRaw = (q.chapter || '').match(/ch[uươ]ơ?ng\s*(\d+)/i);
    if (numInRaw) {
      const chNum = Number.parseInt(numInRaw[1]!, 10);
      matchedChapterIdx = chapters.findIndex((c, i) => (c.chapterNumber ?? i + 1) === chNum);
      if (matchedChapterIdx >= 0) matchedChapter = chapters[matchedChapterIdx];
    }

    // 2b. Exact / substring normalized match on chapter name
    if (!matchedChapter && normRawChapter) {
      matchedChapterIdx = chapters.findIndex((c) => {
        const nc = normalizeText(stripChapterPrefix(c.name));
        return nc === normRawChapter || nc.includes(normRawChapter) || normRawChapter.includes(nc);
      });
      if (matchedChapterIdx >= 0) matchedChapter = chapters[matchedChapterIdx];
    }

    // 2c. Best token overlap across chapter name + its lesson names
    if (!matchedChapter) {
      const queryTokens = Array.from(new Set([...tokenizeMeaningful(rawChapterClean), ...tokenizeMeaningful(q.topic)]));
      let bestIdx = -1;
      let bestScore = 0;
      chapters.forEach((c, idx) => {
        const chTokens = new Set(tokenizeMeaningful(c.name));
        const lessonTokens = new Set(c.lessons.flatMap((l) => tokenizeMeaningful(l.name)));
        let score = 0;
        for (const tok of queryTokens) {
          if (chTokens.has(tok)) score += 3;
          else if (lessonTokens.has(tok)) score += 1.5;
        }
        if (score > bestScore) {
          bestScore = score;
          bestIdx = idx;
        }
      });
      if (bestIdx >= 0 && bestScore >= 2) {
        matchedChapterIdx = bestIdx;
        matchedChapter = chapters[bestIdx];
      }
    }
  }

  // Resolve Chapter key & label
  const chapterKey = matchedChapter
    ? matchedChapter.code
    : normRawChapter
      ? `custom_ch:${normRawChapter}`
      : 'uncategorized_ch';
  const chapterLabel = matchedChapter
    ? formatChapterLabel(matchedChapter, matchedChapterIdx)
    : rawChapterClean
      ? rawChapterClean
      : `Khác · Khối ${q.grade}`;

  // Resolve Lesson within matched chapter (or fallback to q.topic)
  let matchedLesson: TaxonomyLesson | undefined;
  let matchedLessonIdx = -1;

  if (matchedChapter && matchedChapter.lessons.length > 0) {
    // 1. Exact lesson code / lesson number from idCode (e.g., T11C04B11)
    if (codeMatch && codeMatch[3]) {
      const bNum = Number.parseInt(codeMatch[3], 10);
      const fullCode = `${matchedChapter.code}B${codeMatch[3]}`;
      matchedLessonIdx = matchedChapter.lessons.findIndex(
        (l) => l.code.toUpperCase() === fullCode.toUpperCase() || l.lessonNumber === bNum
      );
      if (matchedLessonIdx >= 0) matchedLesson = matchedChapter.lessons[matchedLessonIdx];
    }

    // 2. Explicit "Bài X" in q.topic
    if (!matchedLesson && q.topic) {
      const bMatch = q.topic.match(/b[aà]i\s*(\d+)/i);
      if (bMatch) {
        const bNum = Number.parseInt(bMatch[1]!, 10);
        matchedLessonIdx = matchedChapter.lessons.findIndex((l) => l.lessonNumber === bNum);
        if (matchedLessonIdx >= 0) matchedLesson = matchedChapter.lessons[matchedLessonIdx];
      }
    }

    // 3. Normalized substring or token overlap on lesson names inside matchedChapter
    if (!matchedLesson && normRawTopic) {
      matchedLessonIdx = matchedChapter.lessons.findIndex((l) => {
        const nl = normalizeText(stripLessonPrefix(l.name));
        return nl === normRawTopic || nl.includes(normRawTopic) || normRawTopic.includes(nl);
      });
      if (matchedLessonIdx >= 0) {
        matchedLesson = matchedChapter.lessons[matchedLessonIdx];
      } else {
        const qToks = tokenizeMeaningful(q.topic);
        let bestIdx = -1;
        let bestScore = 0;
        matchedChapter.lessons.forEach((l, idx) => {
          const lToks = new Set(tokenizeMeaningful(l.name));
          let score = 0;
          for (const t of qToks) {
            if (lToks.has(t)) score += 2;
          }
          if (score > bestScore) {
            bestScore = score;
            bestIdx = idx;
          }
        });
        if (bestIdx >= 0 && bestScore >= 2) {
          matchedLessonIdx = bestIdx;
          matchedLesson = matchedChapter.lessons[bestIdx];
        }
      }
    }
  }

  const rawTopicClean = (q.topic || '').trim();
  const lessonKey = matchedLesson
    ? matchedLesson.code
    : rawTopicClean
      ? `${chapterKey}::topic:${normalizeText(stripLessonPrefix(rawTopicClean)) || normalizeText(rawTopicClean)}`
      : `${chapterKey}::general`;

  const lessonLabel = matchedLesson
    ? formatLessonLabel(matchedLesson, matchedLessonIdx)
    : rawTopicClean || 'Tổng hợp / Chung của chương';

  return { chapterKey, chapterLabel, lessonKey, lessonLabel };
}

/**
 * Builds clean, ordered Chapter & cascading Lesson options with accurate question counts.
 */
export function buildChapterLessonTree(
  questions: UnifiedQuestion[],
  gradeTax?: TaxonomyGrade
): {
  chapters: ChapterFilterOption[];
  resolvedById: Map<string, ResolvedQuestionTaxonomy>;
} {
  const chapterMap = new Map<string, ChapterFilterOption>();
  const lessonMaps = new Map<string, Map<string, LessonFilterOption>>();

  // Seed canonical chapters & lessons from SGK taxonomy in exact textbook order
  (gradeTax?.chapters ?? []).forEach((ch, chIdx) => {
    const chLabel = formatChapterLabel(ch, chIdx);
    const lMap = new Map<string, LessonFilterOption>();
    ch.lessons.forEach((ls, lsIdx) => {
      lMap.set(ls.code, {
        key: ls.code,
        label: formatLessonLabel(ls, lsIdx),
        chapterKey: ch.code,
        count: 0,
        order: ls.lessonNumber ?? lsIdx + 1,
      });
    });
    lessonMaps.set(ch.code, lMap);
    chapterMap.set(ch.code, {
      key: ch.code,
      label: chLabel,
      count: 0,
      order: ch.chapterNumber ?? chIdx + 1,
      lessons: [],
    });
  });

  const resolvedById = new Map<string, ResolvedQuestionTaxonomy>();

  for (const q of questions) {
    const res = resolveQuestionTaxonomy(q, gradeTax);
    resolvedById.set(q.id, res);

    if (!chapterMap.has(res.chapterKey)) {
      chapterMap.set(res.chapterKey, {
        key: res.chapterKey,
        label: res.chapterLabel,
        count: 0,
        order: 900 + chapterMap.size,
        lessons: [],
      });
      lessonMaps.set(res.chapterKey, new Map());
    }

    const chEntry = chapterMap.get(res.chapterKey)!;
    chEntry.count += 1;

    const lMap = lessonMaps.get(res.chapterKey)!;
    if (!lMap.has(res.lessonKey)) {
      lMap.set(res.lessonKey, {
        key: res.lessonKey,
        label: res.lessonLabel,
        chapterKey: res.chapterKey,
        count: 0,
        order: 900 + lMap.size,
      });
    }
    lMap.get(res.lessonKey)!.count += 1;
  }

  const chapters = Array.from(chapterMap.values())
    .sort((a, b) => a.order - b.order)
    .map((ch) => {
      const lMap = lessonMaps.get(ch.key)!;
      const lessons = Array.from(lMap.values()).sort((a, b) => a.order - b.order);
      return { ...ch, lessons };
    });

  return { chapters, resolvedById };
}
