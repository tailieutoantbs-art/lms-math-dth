import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MULTIVERSE_3D_WORLDS, PRIMARY_TROPHIES } from '@core/game/worldCatalog';
import {
  applyBattleReward,
  calcEvolutionTier,
  calcHunterRank,
  calcLevelFromXp,
  createDefaultRpgProfile,
} from '@core/game/rpgEngine';
import { disposeThreeHierarchy } from '@core/game/threeStage';
import { createInitialArenaState } from '@core/game/arenaRealtimeService';

const ROOT = path.resolve(__dirname, '..', '..', '..');

describe('Phase 5 — Phân khu 4: Vũ trụ Gamification 3D K1–K12 & Game Show', () => {
  it('defines all 8 Multiverse 3D worlds covering grades K5 through K12 with distinct worlds', () => {
    expect(MULTIVERSE_3D_WORLDS).toHaveLength(8);
    const grades = MULTIVERSE_3D_WORLDS.map((w) => w.grade).sort((a, b) => a - b);
    expect(grades).toEqual([5, 6, 7, 8, 9, 10, 11, 12]);
    expect(PRIMARY_TROPHIES.length).toBeGreaterThanOrEqual(4);
  });

  it('fills K2–K4 BankQ content gaps with valid questions across all 12 grades', () => {
    for (const g of [2, 3, 4]) {
      const packPath = path.join(ROOT, 'public', 'data', `bankq-k${g}.json`);
      const pack = JSON.parse(fs.readFileSync(packPath, 'utf8')) as { count: number; questions: Array<{ grade: number }> };
      expect(pack.count).toBeGreaterThanOrEqual(12);
      expect(pack.questions.every((q) => q.grade === g)).toBe(true);
    }
  });

  it('computes RPG level, evolution tier 1..4, hunter rank E..S-RANK and isolates profiles by UID', () => {
    const p1 = createDefaultRpgProfile('student_A');
    const p2 = createDefaultRpgProfile('student_B');
    expect(p1.uid).toBe('student_A');
    expect(p2.uid).toBe('student_B');

    expect(calcLevelFromXp(0)).toBe(1);
    expect(calcEvolutionTier(1)).toBe(1);
    expect(calcEvolutionTier(3)).toBe(2);
    expect(calcEvolutionTier(6)).toBe(3);
    expect(calcEvolutionTier(10)).toBe(4);
    expect(calcHunterRank(100)).toBe('E');
    expect(calcHunterRank(2600)).toBe('S-RANK');

    const rewarded = applyBattleReward(p1, {
      worldId: 'k12-god-killer',
      xpGained: 2450,
      starsEarned: 3,
      maxCombo: 7,
    });
    expect(rewarded.xp).toBe(p1.xp + 2450);
    expect(rewarded.hunterRank).toBe('S-RANK');
    expect(rewarded.completedWorldStages['k12-god-killer']).toBe(3);
    expect(rewarded.bestCombo).toBe(7);
    expect(p2.xp).toBe(120); // strictly isolated
  });

  it('disposes all Three.js geometries and materials recursively to prevent WebGL GPU memory leaks', () => {
    const group = new THREE.Group();
    const mesh1 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    const mesh2 = new THREE.Mesh(
      new THREE.SphereGeometry(1, 8, 8),
      [new THREE.MeshBasicMaterial(), new THREE.MeshStandardMaterial()]
    );
    group.add(mesh1, mesh2);

    const disposed = disposeThreeHierarchy(group);
    // 2 geometries + 3 materials = 5 GPU resources
    expect(disposed).toBe(5);
  });

  it('creates valid initial Game Show 4-team + Class Boss Raid state', () => {
    const arena = createInitialArenaState('TBS-TEST-99');
    expect(arena.roomId).toBe('TBS-TEST-99');
    expect(arena.teams).toHaveLength(4);
    expect(arena.audienceVotes).toEqual([0, 0, 0, 0]);
    expect(arena.bossHp).toBe(arena.bossMaxHp);
    expect(arena.bossHp).toBeGreaterThan(0);
  });
});
