import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'public', 'data');
const V4_DATA = 'D:/TONG HOP HUNGDT/v4-unified/src/data/datasets';

function normalizeMathForHash(input) {
  return String(input || '')
    .toLowerCase()
    .replace(/\\(dfrac|tfrac)\b/g, '\\frac')
    .replace(/\s*\$\s*/g, '$')
    .replace(/\s+/g, ' ')
    .replace(/[.,;:!?]+$/g, '')
    .trim();
}

function computeCanonicalQuestionHash(stem, options = []) {
  const canonical = `${normalizeMathForHash(stem)}||${options.map(normalizeMathForHash).join('|')}`;
  let h1 = 0xdeadbeef ^ canonical.length;
  let h2 = 0x41c6ce57 ^ canonical.length;
  for (let i = 0; i < canonical.length; i++) {
    const ch = canonical.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

function normalizeLevel(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'vdc' || s.includes('vận dụng cao')) return 'VDC';
  if (s === 'vd' || s.includes('vận dụng')) return 'VD';
  if (s === 'th' || s.includes('thông hiểu')) return 'TH';
  return 'NB';
}

function normalizeType(raw) {
  const s = String(raw || '').trim().toUpperCase();
  if (s === 'MC' || s === 'TF' || s === 'SA' || s === 'ES') return s;
  if (s === 'LA' || s === 'ESSAY') return 'ES';
  return 'MC';
}

function normalizeOptions(rawOpts, type) {
  if (!rawOpts) return [];
  if (Array.isArray(rawOpts)) return rawOpts.map((x) => String(x || '').trim()).filter(Boolean);
  if (typeof rawOpts === 'object') {
    const keys = type === 'TF' ? ['a', 'b', 'c', 'd', 'A', 'B', 'C', 'D'] : ['A', 'B', 'C', 'D', 'a', 'b', 'c', 'd'];
    const out = [];
    for (const k of keys) {
      if (rawOpts[k] !== undefined && String(rawOpts[k]).trim()) {
        out.push(String(rawOpts[k]).trim());
        if (out.length === 4) break;
      }
    }
    return out;
  }
  return [];
}

function normalizeAnswer(rawAns, type) {
  const s = String(rawAns ?? '').trim();
  if (type === 'TF') {
    const chars = s.toUpperCase().replace(/[^DSĐ]/g, '').split('');
    if (chars.length === 4) {
      return chars.map((c) => (c === 'D' || c === 'Đ' ? 'Đ' : 'S')).join('-');
    }
  }
  return s;
}

const now = Date.now();
const manifestPath = path.join(DATA_DIR, 'bankq-manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

// Load all existing packs and build dedup index
const packs = {};
const seenHashes = new Set();
const seenStems = new Set();
const seenIds = new Set();

for (let g = 1; g <= 12; g++) {
  const p = path.join(DATA_DIR, `bankq-k${g}.json`);
  const data = JSON.parse(fs.readFileSync(p, 'utf8'));
  packs[g] = data;
  for (const q of data.questions) {
    seenHashes.add(q.contentHash);
    seenStems.add(normalizeMathForHash(q.stem));
    seenIds.add(q.id);
  }
}

// Collect candidates from v4-unified datasets (offline-bank, default-math-decks, sample-game, sample-exam)
const ob = JSON.parse(fs.readFileSync(path.join(V4_DATA, 'offline-bank.json'), 'utf8'));
const dd = JSON.parse(fs.readFileSync(path.join(V4_DATA, 'default-math-decks.json'), 'utf8'));
const sg = JSON.parse(fs.readFileSync(path.join(V4_DATA, 'sample-game.json'), 'utf8'));
const se = JSON.parse(fs.readFileSync(path.join(V4_DATA, 'sample-exam.json'), 'utf8'));

const candidates = [];
for (const q of ob.questions || []) {
  candidates.push({ raw: q, source: 'EDUMATH v4-unified (Offline Bank)' });
}
for (const [gKey, decksObj] of Object.entries(dd.grades || {})) {
  for (const [gameKey, qList] of Object.entries(decksObj || {})) {
    for (const q of qList || []) {
      candidates.push({
        raw: { ...q, Grade: q.Grade || gKey },
        source: `EDUMATH v4-unified (Deck ${gameKey})`,
      });
    }
  }
}
for (const q of sg.questions || []) {
  const fixedQ = {
    ...q,
    Question: String(q.Question || '').replace(/(<svg[\s\S]*?<\/svg>)/i, '[SVG: $1]'),
    Grade: q.Grade || sg.grade || '12',
  };
  candidates.push({ raw: fixedQ, source: 'EDUMATH v4-unified (Sample Game)' });
}
for (const q of se.round1 || []) {
  const opts = (q.options || []).map((o) => String(o).replace(/^[A-D]\.\s*/i, '').trim());
  const ansLetter = String(q.answer || 'A').trim().charAt(0).toUpperCase();
  candidates.push({
    raw: {
      Id: `SE-R1-${q.id}`,
      Type: 'MC',
      Level: q.level || 'TH',
      Grade: se.meta?.grade || '12',
      Chapter: q.topic || 'Toán 12',
      Question: q.text,
      Options: opts,
      CorrectAnswer: ansLetter,
      Explain: q.explanation || '',
      Hints: q.hints || [],
    },
    source: 'EDUMATH v4-unified (Sample Exam CV7991)',
  });
}
for (const q of se.round2 || []) {
  const subs = q.subQuestions || q.items || [];
  if (subs.length >= 2) {
    candidates.push({
      raw: {
        Id: `SE-R2-${q.id}`,
        Type: 'TF',
        Level: q.level || 'VD',
        Grade: se.meta?.grade || '12',
        Chapter: q.topic || 'Toán 12',
        Question: q.text,
        Options: subs.map((s) => s.text || s.label || String(s)),
        CorrectAnswer: subs.map((s) => (s.answer === true || s.isTrue ? 'Đ' : 'S')).join('-'),
        Explain: q.explanation || '',
        Hints: q.hints || [],
      },
      source: 'EDUMATH v4-unified (Sample Exam CV7991)',
    });
  }
}
for (const q of se.round3 || []) {
  candidates.push({
    raw: {
      Id: `SE-R3-${q.id}`,
      Type: 'SA',
      Level: q.level || 'VDC',
      Grade: se.meta?.grade || '12',
      Chapter: q.topic || 'Toán 12',
      Question: q.text,
      Options: [],
      CorrectAnswer: String(q.answer ?? ''),
      Explain: q.explanation || '',
      Hints: q.hints || [],
    },
    source: 'EDUMATH v4-unified (Sample Exam CV7991)',
  });
}

let addedTotal = 0;
let skippedDup = 0;
let skippedInvalid = 0;
const addedByGrade = {};

for (const { raw, source } of candidates) {
  const grade = Number.parseInt(String(raw.Grade || raw.grade || '0'), 10);
  if (!Number.isInteger(grade) || grade < 1 || grade > 12) {
    skippedInvalid++;
    continue;
  }
  const type = normalizeType(raw.Type || raw.type);
  const stem = String(raw.Question || raw.question || raw.stem || '').trim();
  if (!stem || stem.length < 4) {
    skippedInvalid++;
    continue;
  }
  const options = normalizeOptions(raw.Options || raw.options, type);
  if ((type === 'MC' || type === 'TF') && options.length < 2) {
    skippedInvalid++;
    continue;
  }
  const hash = computeCanonicalQuestionHash(stem, options);
  const normStem = normalizeMathForHash(stem);
  if (seenHashes.has(hash) || seenStems.has(normStem)) {
    skippedDup++;
    continue;
  }

  let id = String(raw.Id || raw.id || `V4K${String(grade).padStart(2, '0')}-${addedTotal + 1}`).trim();
  if (seenIds.has(id)) {
    id = `${id}-V4-${addedTotal + 1}`;
  }

  const unified = {
    schemaVersion: 'tbs-question/v4',
    id,
    contentHash: hash,
    type,
    level: normalizeLevel(raw.Level || raw.level),
    grade,
    textbook: 'KNTT',
    subject: 'Toán',
    chapter: String(raw.Chapter || raw.chapter || `Toán ${grade}`).trim(),
    topic: String(raw.Topic || raw.topic || '').trim(),
    idCode: String(raw.IdCode || raw.idCode || id).trim(),
    stem,
    options,
    answer: normalizeAnswer(raw.CorrectAnswer ?? raw.answer ?? '', type),
    explain: String(raw.Explain || raw.explain || '').trim(),
    hints: Array.isArray(raw.Hints) ? raw.Hints.map(String) : [],
    skillIds: [],
    competencies: [],
    misconceptions: [],
    media: [],
    tags: ['v4-unified'],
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
    source,
    createdAt: now,
    updatedAt: now,
  };

  packs[grade].questions.push(unified);
  seenHashes.add(hash);
  seenStems.add(normStem);
  seenIds.add(id);
  addedTotal++;
  addedByGrade[grade] = (addedByGrade[grade] || 0) + 1;
}

// Save updated packs & manifest (with full byType, byLevel & bytes metadata)
let grandTotal = 0;
for (let g = 1; g <= 12; g++) {
  const pack = packs[g];
  pack.count = pack.questions.length;
  pack.generatedAt = new Date(now).toISOString();
  const serialized = JSON.stringify(pack);
  fs.writeFileSync(path.join(DATA_DIR, `bankq-k${g}.json`), serialized, 'utf8');

  const byType = {};
  const byLevel = {};
  for (const q of pack.questions) {
    byType[q.type] = (byType[q.type] || 0) + 1;
    byLevel[q.level] = (byLevel[q.level] || 0) + 1;
  }

  manifest.grades[String(g)] = {
    grade: g,
    count: pack.count,
    file: `/data/bankq-k${g}.json`,
    byType,
    byLevel,
    bytes: Buffer.byteLength(serialized, 'utf8'),
  };
  grandTotal += pack.count;
}

manifest.totalQuestions = grandTotal;
manifest.generatedAt = new Date(now).toISOString();
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');

console.log(JSON.stringify({
  candidatesChecked: candidates.length,
  addedUnique: addedTotal,
  skippedDuplicates: skippedDup,
  skippedInvalid,
  addedByGrade,
  newGrandTotal: grandTotal,
}, null, 2));
