import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BankQStaticManifestSchema, UnifiedQuestionSchema } from '@core/schemas';

const ROOT = path.resolve(__dirname, '..', '..', '..');

function walkFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '__tests__') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, acc);
    else acc.push(full);
  }
  return acc;
}

describe('Phase 0 — Security Invariants & Migrated Data Integrity', () => {
  it('contains ZERO hardcoded legacy admin passwords in src/', () => {
    const srcFiles = walkFiles(path.join(ROOT, 'src'));
    const forbiddenTokens = ['Tbs@gv2026', 'ADMIN_PASS'];
    for (const file of srcFiles) {
      const content = fs.readFileSync(file, 'utf8');
      for (const token of forbiddenTokens) {
        expect(content, `Forbidden secret token "${token}" found in ${file}`).not.toContain(token);
      }
    }
  });

  it('enforces hardened Firebase RTDB rules (default deny, split answer_key, auth-gated writes)', () => {
    const rtdbRules = JSON.parse(fs.readFileSync(path.join(ROOT, 'database.rules.json'), 'utf8'));
    expect(rtdbRules.rules['.read']).toBe(false);
    expect(rtdbRules.rules['.write']).toBe(false);
    expect(rtdbRules.rules.exam_rooms.$roomCode.public_exam).toBeDefined();
    expect(rtdbRules.rules.exam_rooms.$roomCode.answer_key).toBeDefined();
    expect(rtdbRules.rules.exam_rooms.$roomCode.answer_key['.read']).toContain('ownerUid');
    expect(rtdbRules.rules.exam_rooms.$roomCode.submissions.$subId['.write']).toContain('!data.exists()');
    expect(rtdbRules.rules.arena_rooms.$roomId.boss_raid.hits.$hitId['.write']).toContain('auth != null');
  });

  it('enforces hardened Firestore rules (invites subcollection, no plaintext inviteCode on shared_banks)', () => {
    const rulesPath = path.join(ROOT, 'firestore.rules');
    expect(fs.existsSync(rulesPath)).toBe(true);
    const rules = fs.readFileSync(rulesPath, 'utf8');
    expect(rules).toContain("rules_version = '2';");
    expect(rules).toContain('/user_roles/{uid}');
    expect(rules).toContain('/shared_banks/{teamId}/invites/{inviteCode}');
    expect(rules).toContain('allow read, write: if false');
  });

  it('validates all 1,647 deduplicated BankQ questions across ALL 12/12 grades K1–K12 against UnifiedQuestionSchema v4', () => {
    const manifestPath = path.join(ROOT, 'public', 'data', 'bankq-manifest.json');
    expect(fs.existsSync(manifestPath)).toBe(true);
    const manifest = BankQStaticManifestSchema.parse(JSON.parse(fs.readFileSync(manifestPath, 'utf8')));
    expect(manifest.totalQuestions).toBe(1647);
    expect(manifest.taxonomy.gradesCount).toBe(12);
    expect(manifest.taxonomy.chaptersCount).toBe(105);
    expect(manifest.taxonomy.lessonsCount).toBe(385);

    let validatedCount = 0;
    for (let g = 1; g <= 12; g++) {
      expect(manifest.grades[String(g)]?.count ?? 0, `Khối ${g} must have questions (no content gap)`).toBeGreaterThan(0);
      const packPath = path.join(ROOT, 'public', 'data', `bankq-k${g}.json`);
      const pack = JSON.parse(fs.readFileSync(packPath, 'utf8')) as { questions: Array<{ contentHash: string }> };
      expect(pack.questions.length).toBeGreaterThan(0);
      const hashes = new Set<string>();
      for (const rawQ of pack.questions) {
        const res = UnifiedQuestionSchema.safeParse(rawQ);
        expect(res.success, `Invalid question in Khối ${g}: ${JSON.stringify(res)}`).toBe(true);
        expect(hashes.has(rawQ.contentHash), `Duplicate question hash found in Khối ${g}`).toBe(false);
        hashes.add(rawQ.contentHash);
        validatedCount++;
      }
    }
    expect(validatedCount).toBe(1647);
  });
});
