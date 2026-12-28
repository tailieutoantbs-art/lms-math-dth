#!/usr/bin/env node
/**
 * TBS Math Universe — BankQ & Taxonomy K1–12 Migration Script (Phase 0)
 *
 * Reads legacy BankQ snapshot (`VUI_HOC_TOAN_TBS/data/bankq-hung.json`, 1,285 questions)
 * and KNTT K1–12 taxonomy (`VUI_HOC_TOAN_TBS/data/toan-1-12-taxonomy.json`, 105 chapters / 385 lessons),
 * transforms them cleanly into Unified Schema v4 (`tbs-question/v4`),
 * and emits Layer-2 Static CDN JSON packs into `public/data/`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(PROJECT_ROOT, '..');

const SOURCE_BANKQ = path.join(WORKSPACE_ROOT, 'VUI_HOC_TOAN_TBS', 'data', 'bankq-hung.json');
const SOURCE_TAXONOMY = path.join(WORKSPACE_ROOT, 'VUI_HOC_TOAN_TBS', 'data', 'toan-1-12-taxonomy.json');
const OUT_DIR = path.join(PROJECT_ROOT, 'public', 'data');

function computeHash(stem, options = []) {
  const normalized = [stem, ...options]
    .join('\n')
    .toLowerCase()
    .replace(/\\(dfrac|tfrac)\b/g, '\\frac')
    .replace(/\\(left|right|displaystyle)\b/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\$\s+/g, '$')
    .replace(/\s+\$/g, '$')
    .trim();
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < normalized.length; i++) {
    const c = normalized.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c ^ (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

function inferSkillIds(chapter = '', topic = '', stem = '') {
  const hay = `${chapter} ${topic} ${stem}`.toLowerCase();
  const skills = [];
  const rules = [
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
  for (const [id, re] of rules) {
    if (re.test(hay)) skills.push(id);
  }
  return skills.slice(0, 3);
}

function extractMedia(text = '', imageIds = []) {
  const media = [];
  const seen = new Set();

  if (Array.isArray(imageIds)) {
    for (const id of imageIds) {
      const clean = String(id || '').trim();
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        media.push({ kind: 'image-drive', ref: clean });
      }
    }
  }

  const imgRe = /\[Hình:\s*([^\]]+)\]/gi;
  for (const m of text.matchAll(imgRe)) {
    const ref = m[1]?.trim();
    if (ref && !seen.has(ref)) {
      seen.add(ref);
      media.push({ kind: 'image-drive', ref });
    }
  }

  const svgRe = /\[SVG:\s*(<svg[\s\S]*?<\/svg>)\]/gi;
  for (const m of text.matchAll(svgRe)) {
    const ref = m[1]?.trim();
    if (ref && !seen.has(ref)) {
      seen.add(ref);
      media.push({ kind: 'svg-inline', ref });
    }
  }

  const ytRe = /\[(?:Video|YouTube):\s*([^\]]+)\]/gi;
  for (const m of text.matchAll(ytRe)) {
    const ref = m[1]?.trim();
    if (ref && !seen.has(ref)) {
      seen.add(ref);
      media.push({ kind: 'youtube', ref });
    }
  }

  return media;
}

function normalizeType(rawType) {
  const t = String(rawType || 'MC').trim().toUpperCase();
  if (t === 'MC' || t === 'TN') return 'MC';
  if (t === 'TF' || t === 'DS' || t === 'ĐS') return 'TF';
  if (t === 'SA' || t === 'TLN') return 'SA';
  if (t === 'ES' || t === 'TL') return 'ES';
  return 'MC';
}

function normalizeLevel(rawLevel) {
  const l = String(rawLevel || 'NB').trim().toUpperCase();
  if (l === 'NB' || l === 'N' || l === 'B') return 'NB';
  if (l === 'TH' || l === 'H') return 'TH';
  if (l === 'VD' || l === 'V') return 'VD';
  if (l === 'VDC' || l === 'C') return 'VDC';
  return 'NB';
}

function main() {
  if (!fs.existsSync(SOURCE_BANKQ)) {
    console.error(`[ERROR] Missing source BankQ file: ${SOURCE_BANKQ}`);
    process.exit(1);
  }
  if (!fs.existsSync(SOURCE_TAXONOMY)) {
    console.error(`[ERROR] Missing source Taxonomy file: ${SOURCE_TAXONOMY}`);
    process.exit(1);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const rawBank = JSON.parse(fs.readFileSync(SOURCE_BANKQ, 'utf8'));
  const rawTax = JSON.parse(fs.readFileSync(SOURCE_TAXONOMY, 'utf8'));
  const now = Date.now();

  // 1. Migrate K1-K12 Taxonomy
  const taxonomyGrades = [];
  let chaptersCount = 0;
  let lessonsCount = 0;

  for (let g = 1; g <= 12; g++) {
    const entry = rawTax[String(g)];
    if (!entry || !Array.isArray(entry.chapters)) continue;
    const chapters = entry.chapters.map((ch) => {
      chaptersCount++;
      const lessons = (ch.lessons || []).map((ls) => {
        lessonsCount++;
        return {
          code: ls.code || '',
          name: ls.name || ls.label || '',
          lessonNumber: typeof ls.num === 'number' ? ls.num : undefined,
        };
      });
      return {
        code: ch.code || '',
        name: ch.name || ch.label || '',
        chapterNumber: typeof ch.num === 'number' ? ch.num : undefined,
        lessons,
      };
    });
    taxonomyGrades.push({
      grade: g,
      textbook: 'KNTT',
      chapters,
    });
  }

  const taxFile = path.join(OUT_DIR, 'taxonomy-k1-12.json');
  fs.writeFileSync(
    taxFile,
    JSON.stringify(
      {
        schema: 'tbs-taxonomy/v4',
        generatedAt: new Date(now).toISOString(),
        gradesCount: taxonomyGrades.length,
        chaptersCount,
        lessonsCount,
        grades: taxonomyGrades,
      },
      null,
      2
    ),
    'utf8'
  );

  // 2. Migrate & split 1,285 questions by grade (K1..K12)
  const buckets = new Map();
  for (let g = 1; g <= 12; g++) buckets.set(g, []);

  const seenHashes = new Set();
  let duplicatesSkipped = 0;
  let totalMigrated = 0;

  for (const q of rawBank.questions || []) {
    const grade = Number(q.grade);
    if (!Number.isInteger(grade) || grade < 1 || grade > 12) continue;

    const stem = String(q.question || '').trim();
    if (!stem) continue;

    const options = Array.isArray(q.options)
      ? q.options.map((o) => String(o ?? '').trim()).filter((o) => o.length > 0)
      : [];

    const contentHash = computeHash(stem, options);
    if (seenHashes.has(contentHash)) {
      duplicatesSkipped++;
    }
    seenHashes.add(contentHash);

    const type = normalizeType(q.type);
    const level = normalizeLevel(q.level);
    const chapter = String(q.chapter || '').trim();
    const topic = String(q.topic || '').trim();
    const explain = String(q.explain || '').trim();

    const unified = {
      schemaVersion: 'tbs-question/v4',
      id: String(q.id || `T${String(grade).padStart(2, '0')}-${contentHash.slice(0, 8)}`),
      contentHash,
      type,
      level,
      grade,
      textbook: 'KNTT',
      subject: String(q.subject || 'Toán').trim() || 'Toán',
      chapter,
      topic,
      idCode: String(q.id || '').split('-')[0] || '',
      stem,
      options,
      answer: String(q.answer ?? '').trim(),
      explain,
      hints: [],
      skillIds: inferSkillIds(chapter, topic, stem),
      competencies: [],
      misconceptions: [],
      media: extractMedia(`${stem}\n${explain}`, q.imageIds),
      tags: [],
      auditStatus: 'approved',
      casVerified: false,
      psychometrics: {
        attempts: 0,
        pValue: null,
        discriminationD: null,
        calibratedLevel: null,
        lastCalibratedAt: null,
      },
      usageCount: 0,
      source: 'BankQ-Hung (Migrated v3->v4)',
      createdAt: now,
      updatedAt: now,
    };

    buckets.get(grade).push(unified);
    totalMigrated++;
  }

  const manifestGrades = {};

  for (let g = 1; g <= 12; g++) {
    const items = buckets.get(g);
    const byType = { MC: 0, TF: 0, SA: 0, ES: 0 };
    const byLevel = { NB: 0, TH: 0, VD: 0, VDC: 0 };
    for (const item of items) {
      byType[item.type] = (byType[item.type] || 0) + 1;
      byLevel[item.level] = (byLevel[item.level] || 0) + 1;
    }

    const fileName = `bankq-k${g}.json`;
    const filePath = path.join(OUT_DIR, fileName);
    const payload = JSON.stringify({
      schema: 'tbs-bankq-grade-pack/v4',
      grade: g,
      textbook: 'KNTT',
      generatedAt: new Date(now).toISOString(),
      count: items.length,
      questions: items,
    });
    fs.writeFileSync(filePath, payload, 'utf8');

    manifestGrades[String(g)] = {
      grade: g,
      count: items.length,
      byType,
      byLevel,
      file: `/data/${fileName}`,
      bytes: Buffer.byteLength(payload, 'utf8'),
    };
  }

  const manifest = {
    schema: 'tbs-bankq-static-manifest/v4',
    generatedAt: new Date(now).toISOString(),
    totalQuestions: totalMigrated,
    grades: manifestGrades,
    taxonomy: {
      gradesCount: taxonomyGrades.length,
      chaptersCount,
      lessonsCount,
      file: '/data/taxonomy-k1-12.json',
    },
  };

  fs.writeFileSync(path.join(OUT_DIR, 'bankq-manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

  console.log('=== TBS Math Universe — BankQ Migration Summary ===');
  console.log(`Total questions migrated : ${totalMigrated}`);
  console.log(`Exact-hash duplicates    : ${duplicatesSkipped} (flagged, preserved for review)`);
  console.log(`Taxonomy                 : ${taxonomyGrades.length} grades, ${chaptersCount} chapters, ${lessonsCount} lessons`);
  for (let g = 1; g <= 12; g++) {
    const info = manifestGrades[String(g)];
    const kb = (info.bytes / 1024).toFixed(1);
    const warn = info.count === 0 ? '  [CONTENT GAP]' : '';
    console.log(`  Khối ${String(g).padStart(2, ' ')}: ${String(info.count).padStart(4, ' ')} câu (${kb} KB)${warn}`);
  }
  console.log(`Output written to        : ${OUT_DIR}`);
}

main();
