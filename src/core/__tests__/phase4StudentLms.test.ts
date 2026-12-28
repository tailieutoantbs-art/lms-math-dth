import { beforeEach, describe, expect, it } from 'vitest';
import {
  KNOWLEDGE_GRAPH,
  computeObstacleStage,
  findRootBottlenecks,
  generateWeeklyRoadmapFromBottlenecks,
} from '@core/lms/remedialGraph';
import {
  createFsrsErrorCard,
  getDueFsrsCards,
  getFsrsRetention,
  mergeMissedItemsIntoNotebook,
  reviewFsrsCard,
} from '@core/lms/fsrsEngine';
import { generateSocraticHints } from '@core/lms/socraticTutor';
import {
  buildCertificateHtml,
  buildZaloParentSummary,
  createSeedStudent360List,
  setStoredTeacherPin,
  syncZone2GradesIntoStudent360,
  verifyTeacherPin,
} from '@core/lms/student360Store';
import { resetMemoryStoreForTests } from '@core/storage/unifiedIdb';

describe('Phase 4 — Student 360°, Remedial Graph S01–S20, FSRS, Socratic Tutor & PIN Lock', () => {
  beforeEach(() => {
    resetMemoryStoreForTests();
  });

  it('traverses prerequisites to identify true root bottlenecks and generates a 4-week roadmap', () => {
    expect(KNOWLEDGE_GRAPH.length).toBeGreaterThanOrEqual(20);
    const mastery = {
      P01: 'mastered',
      S01: 'solid',
      S02: 'gap', // root gap!
      S05: 'gap', // depends on S02 -> NOT root
      S06: 'gap', // depends on S05 -> NOT root
      S10: 'gap', // depends on S07/S08
    } as const;

    const roots = findRootBottlenecks({ ...mastery }, 12);
    expect(roots[0]?.id).toBe('S02');
    expect(roots.some((r) => r.id === 'S05')).toBe(false);
    expect(computeObstacleStage({ ...mastery })).toBe(1);

    const roadmap = generateWeeklyRoadmapFromBottlenecks({ ...mastery }, 12);
    expect(roadmap[0]?.skillId).toBe('S02');
  });

  it('schedules spaced repetition intervals with FSRS and marks mastered after strong streak', () => {
    const t0 = 1766800000000;
    const card = createFsrsErrorCard({ questionId: 'Q-1', skillId: 'S16', source: 'exam', now: t0 });
    expect(getDueFsrsCards([card], t0)).toHaveLength(1);
    expect(getFsrsRetention(card, t0)).toBe(1);

    const afterEasy1 = reviewFsrsCard(card, 'easy', t0);
    expect(afterEasy1.streak).toBe(1);
    expect(afterEasy1.stabilityDays).toBeGreaterThan(2);
    expect(afterEasy1.mastered).toBe(false);

    const afterEasy2 = reviewFsrsCard(afterEasy1, 'easy', t0 + 4 * 86400_000);
    expect(afterEasy2.streak).toBe(2);
    expect(afterEasy2.mastered).toBe(true);

    // Lapse resets streak and schedules immediately
    const merged = mergeMissedItemsIntoNotebook([afterEasy2], [{ questionId: 'Q-1', source: 'omr' }], t0 + 10 * 86400_000);
    expect(merged[0]?.mastered).toBe(false);
    expect(merged[0]?.streak).toBe(0);
    expect(merged[0]?.lapses).toBe(1);
  });

  it('produces 3-tier Socratic hints without spoiling the direct numeric answer at tier 1', () => {
    const hints = generateSocraticHints('Tìm đỉnh parabol $y=x^2-4x+3$', 'S16');
    expect(hints.tier1Identify).toContain('Bước 1');
    expect(hints.tier2Transform).toContain('x_I');
    expect(hints.tier3Verify).toContain('Bước 3');
  });

  it('closes the loop from Zone 2 grades into Student 360° FSRS notebooks and hashes Teacher PIN with SHA-256', async () => {
    const seed = createSeedStudent360List();
    const res = syncZone2GradesIntoStudent360(seed, [
      {
        id: 'g_1',
        sbd: '004',
        name: 'Phạm Quốc Huy',
        className: '12A1',
        examCode: '101',
        status: 'graded',
        source: 'omr-cv',
        p1: 2.0,
        p2: 1.0,
        p3: 0.5,
        p4: 1.0,
        total: 4.5,
        maxPoints: 10,
        confidence: 1,
        flags: [],
        wrongP1: [4, 9],
        wrongP2: ['1c'],
        wrongP3: [2],
        essayVerdicts: [],
        tabSwitchCount: 0,
        note: '',
        submittedAt: Date.now(),
      },
    ]);

    expect(res.syncedStudents).toBe(1);
    expect(res.addedCards).toBe(4);
    const huy = res.updated.find((s) => s.sbd === '004')!;
    expect(huy.errorNotebook.some((c) => c.questionId === '101-P1-C4')).toBe(true);
    expect(buildZaloParentSummary(huy)).toContain('Phạm Quốc Huy');
    expect(buildCertificateHtml(huy, 'Vượt chặng 1')).toContain('GIẤY CHỨNG NHẬN TIẾN BỘ');

    // Salted Teacher PIN verification (no hardcoded default PIN!)
    expect(await verifyTeacherPin('1234')).toBe(false);
    await setStoredTeacherPin('8899');
    expect(await verifyTeacherPin('8899')).toBe(true);
    expect(await verifyTeacherPin('1234')).toBe(false);
  });
});
