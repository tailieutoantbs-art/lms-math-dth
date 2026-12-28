import type { FsrsCard } from '@core/schemas';

/**
 * TBS Math Universe — FSRS (Free Spaced Repetition Scheduler) Error Notebook Engine
 *
 * Replaces static 2-streak lists with scientifically spaced memory scheduling
 * (1d -> 3d -> 7d -> 21d) so mistakes from Exams, OMR, Drills, and 3D Games
 * stay permanently mastered.
 */

export type FsrsRating = 'again' | 'hard' | 'good' | 'easy';

const DAY_MS = 24 * 60 * 60 * 1000;

export function createFsrsErrorCard(params: {
  questionId: string;
  skillId?: string;
  source: FsrsCard['source'];
  now?: number;
}): FsrsCard {
  const now = params.now ?? Date.now();
  return {
    questionId: params.questionId,
    skillId: params.skillId ?? '',
    source: params.source,
    stabilityDays: 0.5,
    difficulty: 6.0,
    streak: 0,
    targetStreak: 2,
    lapses: 0,
    nextReviewAt: now, // due immediately!
    lastReviewedAt: now,
    mastered: false,
  };
}

/**
 * Estimates current memory retrievability R(t) in [0, 1] using FSRS power-law forgetting curve:
 *   R(t) = (1 + t / (9 * S))^-1
 */
export function getFsrsRetention(card: FsrsCard, now = Date.now()): number {
  const elapsedDays = Math.max(0, (now - card.lastReviewedAt) / DAY_MS);
  const stability = Math.max(0.1, card.stabilityDays);
  const r = Math.pow(1 + elapsedDays / (9 * stability), -1);
  return Math.round(r * 100) / 100;
}

/**
 * Updates an FSRS Error Notebook card after a student review attempt.
 */
export function reviewFsrsCard(card: FsrsCard, rating: FsrsRating, now = Date.now()): FsrsCard {
  let stability = Math.max(0.25, card.stabilityDays);
  let difficulty = card.difficulty;
  let streak = card.streak;
  let lapses = card.lapses;

  if (rating === 'again') {
    stability = 0.5;
    difficulty = Math.min(10, difficulty + 1.1);
    streak = 0;
    lapses += 1;
  } else if (rating === 'hard') {
    stability = Math.max(1, stability * 1.4);
    difficulty = Math.min(10, difficulty + 0.3);
    streak += 1;
  } else if (rating === 'good') {
    stability = stability < 1 ? 1.5 : stability * (2.6 - difficulty * 0.08);
    difficulty = Math.max(1, difficulty - 0.15);
    streak += 1;
  } else {
    // easy
    stability = stability < 1 ? 3.5 : stability * (3.4 - difficulty * 0.08);
    difficulty = Math.max(1, difficulty - 0.45);
    streak += 1;
  }

  stability = Math.round(Math.min(180, stability) * 10) / 10;
  difficulty = Math.round(difficulty * 10) / 10;

  const intervalMs = Math.max(4 * 60 * 60 * 1000, Math.round(stability * DAY_MS));
  const mastered = streak >= card.targetStreak && stability >= 6.0;

  return {
    ...card,
    stabilityDays: stability,
    difficulty,
    streak,
    lapses,
    lastReviewedAt: now,
    nextReviewAt: now + intervalMs,
    mastered,
  };
}

export function getDueFsrsCards(cards: FsrsCard[], now = Date.now()): FsrsCard[] {
  return cards
    .filter((c) => !c.mastered && c.nextReviewAt <= now)
    .sort((a, b) => a.nextReviewAt - b.nextReviewAt);
}

/**
 * Merges newly missed exam/OMR/drill items into an existing FSRS notebook without duplicates.
 */
export function mergeMissedItemsIntoNotebook(
  existing: FsrsCard[],
  missed: Array<{ questionId: string; skillId?: string; source: FsrsCard['source'] }>,
  now = Date.now()
): FsrsCard[] {
  const byId = new Map(existing.map((c) => [c.questionId, c]));
  for (const item of missed) {
    const prev = byId.get(item.questionId);
    if (prev) {
      // Missed again -> reset streak & schedule immediately
      byId.set(item.questionId, {
        ...prev,
        streak: 0,
        lapses: prev.lapses + 1,
        stabilityDays: 0.5,
        mastered: false,
        nextReviewAt: now,
      });
    } else {
      byId.set(item.questionId, createFsrsErrorCard({ ...item, now }));
    }
  }
  return Array.from(byId.values());
}
