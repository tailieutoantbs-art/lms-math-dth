#!/usr/bin/env node
/**
 * TBS Math Universe — Legacy RTDB Export Migration Tool (cosodulieu-cf6ba -> tpn123-cb59c)
 *
 * Usage:
 *   node scripts/migrate-rtdb-export.mjs <input-legacy-rtdb.json> <output-sanitized-v4.json>
 *
 * Security actions performed automatically:
 *  1. Strips ALL legacy client-side password hashes & hardcoded admin accounts
 *     (users authenticate exclusively via Firebase Authentication + /user_roles/{uid}).
 *  2. Maps legacy `tbs_app/campaigns` into hardened `/campaigns/{gradeKey}`.
 *  3. Converts `tbs_app/playLogs` into normalized Student 360 activity entries.
 */
import fs from 'node:fs';
import path from 'node:path';

const [, , inputPath, outputPath] = process.argv;

if (!inputPath || !outputPath) {
  console.log('Usage: node scripts/migrate-rtdb-export.mjs <legacy-rtdb.json> <output-v4.json>');
  process.exit(0);
}

const raw = JSON.parse(fs.readFileSync(path.resolve(inputPath), 'utf8'));
const legacyApp = raw.tbs_app || raw;
const now = Date.now();

const migrated = {
  schema: 'tbs-rtdb-migration/v4',
  migratedAt: new Date(now).toISOString(),
  securityNote:
    'Legacy passwordHash fields and hardcoded admin credentials were intentionally stripped. Re-provision roles via Firebase Auth + /user_roles/{uid}.',
  campaigns: {},
  studentRosterPreview: [],
  playLogs: [],
};

if (legacyApp.campaigns && typeof legacyApp.campaigns === 'object') {
  for (const [gradeKey, camp] of Object.entries(legacyApp.campaigns)) {
    migrated.campaigns[gradeKey] = {
      ...camp,
      grade: gradeKey,
      ownerUid: 'REPLACE_WITH_FIREBASE_AUTH_ADMIN_UID',
      updatedAt: now,
    };
  }
}

if (legacyApp.accounts && typeof legacyApp.accounts === 'object') {
  for (const acc of Object.values(legacyApp.accounts)) {
    if (!acc || typeof acc !== 'object') continue;
    // Intentionally omit passwordHash!
    migrated.studentRosterPreview.push({
      username: String(acc.username || ''),
      fullName: String(acc.fullName || ''),
      role: acc.role === 'admin' ? 'super_admin' : acc.role || 'student',
      className: String(acc.className || ''),
      active: acc.status !== 'locked',
    });
  }
}

if (legacyApp.playLogs && typeof legacyApp.playLogs === 'object') {
  for (const log of Object.values(legacyApp.playLogs)) {
    if (!log || typeof log !== 'object') continue;
    migrated.playLogs.push({
      sessionId: String(log.sessionId || ''),
      studentName: String(log.studentName || ''),
      className: String(log.className || ''),
      gameName: String(log.gameName || ''),
      score: Number(log.score || 0),
      correct: Number(log.correct || 0),
      total: Number(log.total || 0),
      accuracyPct: Number(log.accuracyPct || 0),
      maxCombo: Number(log.maxCombo || 0),
      durationSec: Number(log.durationSec || 0),
      timestamp: log.timestamp || new Date(now).toISOString(),
    });
  }
}

fs.writeFileSync(path.resolve(outputPath), JSON.stringify(migrated, null, 2), 'utf8');
console.log(
  `Migrated ${Object.keys(migrated.campaigns).length} campaigns, ${migrated.studentRosterPreview.length} sanitized accounts, ${migrated.playLogs.length} play logs -> ${outputPath}`
);
