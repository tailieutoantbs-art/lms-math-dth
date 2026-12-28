import { describe, expect, it } from 'vitest';
import {
  SEED_COMMUNITY_RESOURCES,
  SEED_QA_POSTS,
  SEASONAL_MOCK_EXAMS,
  SEASON_LEADERBOARD,
  incrementCloneCount,
  rateResource,
} from '@core/community/communityStore';
import {
  OXYZ_PRESETS,
  computeOxyzAnalytics,
  crossProduct3D,
  distancePointToPlane,
  exportOxyzToLatexSnippet,
  projectPointOntoPlane,
} from '@core/community/oxyzLabEngine';
import { ALL_ZONES, ROADMAP_PHASES } from '@core/navigation/zones';

describe('Phase 7 — Phân khu 6: Cộng đồng Toán học, Lab 3D Oxyz & Nghiệm thu Toàn hệ thống', () => {
  it('provides seeded Open Math Library with rating & clone tracking across all 3 textbooks', () => {
    expect(SEED_COMMUNITY_RESOURCES.length).toBeGreaterThanOrEqual(4);
    const books = new Set(SEED_COMMUNITY_RESOURCES.map((r) => r.textbook));
    expect(books.has('KNTT')).toBe(true);
    expect(books.has('CTST')).toBe(true);
    expect(books.has('CD')).toBe(true);

    const target = SEED_COMMUNITY_RESOURCES[0]!;
    const rated = rateResource(SEED_COMMUNITY_RESOURCES, target.id, 5);
    expect(rated[0]?.ratingCount).toBe(target.ratingCount + 1);
    expect(rated[0]?.ratingSum).toBe(target.ratingSum + 5);

    const cloned = incrementCloneCount(rated, target.id);
    expect(cloned[0]?.cloneCount).toBe(target.cloneCount + 1);
  });

  it('provides Q&A threads with Socratic hints, Teacher Verified answers, and Seasonal Mock Exams', () => {
    expect(SEED_QA_POSTS.length).toBeGreaterThanOrEqual(2);
    expect(SEED_QA_POSTS[0]?.answers.some((a) => a.teacherVerified && Boolean(a.socraticHint))).toBe(true);
    expect(SEASONAL_MOCK_EXAMS.length).toBeGreaterThanOrEqual(3);
    expect(SEASON_LEADERBOARD.length).toBeGreaterThanOrEqual(5);
  });

  it('computes exact 3D Oxyz analytic geometry (cross product, point-plane distance, sphere-plane circle)', () => {
    // Cross product i x j = k
    expect(crossProduct3D({ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 })).toEqual({ x: 0, y: 0, z: 1 });

    // Distance from M(1,-2,3) to (P): 2x - y + 2z - 6 = 0 is |2+2+6-6|/3 = 4/3
    const d = distancePointToPlane({ x: 1, y: -2, z: 3 }, { a: 2, b: -1, c: 2, d: -6 });
    expect(d).toBeCloseTo(4 / 3, 5);

    // Projection of (1, 5, 2) onto y = 1 (0x + 1y + 0z - 1 = 0) is (1, 1, 2)
    expect(projectPointOntoPlane({ x: 1, y: 5, z: 2 }, { a: 0, b: 1, c: 0, d: -1 })).toEqual({
      x: 1,
      y: 1,
      z: 2,
    });

    // Sphere R = 2.5 centered at O cut by y = 1 => intersection circle radius r = sqrt(6.25 - 1) = sqrt(5.25)
    const stats = computeOxyzAnalytics(OXYZ_PRESETS['sphere-plane'].config);
    expect(stats.spherePlaneRelation).toBe('cut');
    expect(stats.intersectionRadius).toBeCloseTo(Math.sqrt(5.25), 5);
    expect(stats.intersectionCenter).toEqual({ x: 0, y: 1, z: 0 });

    const tex = exportOxyzToLatexSnippet(OXYZ_PRESETS['sphere-plane'].config, stats);
    expect(tex).toContain('\\begin{ex}');
    expect(tex).toContain('\\shortans{');
  });

  it('completes all 8 phases (GĐ 0 → GĐ 7) across all 8 navigation zones', () => {
    expect(ALL_ZONES).toHaveLength(8);
    expect(ROADMAP_PHASES).toHaveLength(8);
    expect(ROADMAP_PHASES.every((p) => p.status === 'done')).toBe(true);
  });
});
