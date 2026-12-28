/**
 * TBS Math Universe — Unified `ex_test` 3.3.4 LaTeX Parser & Vietnamese Macro Normalizer
 * Unifies and hardens parsers from `tbs-stex-studio-v2` and `BANKQ-HUNGDT/extest-studio`.
 */

export type ExEnv = 'ex' | 'bt' | 'vd';
export type ExQuestionKind = 'MC' | 'TF' | 'SA' | 'ES';
export type ExLockMode = 'none' | 'khongtron' | 'giuy' | 'ghim';

export interface ParsedChoice {
  label: string;
  text: string;
  isTrue: boolean;
}

export interface ParsedExQuestion {
  index: number;
  env: ExEnv;
  idCode: string;
  tags: string[];
  lockMode: ExLockMode;
  pinnedChoices: string[];
  kind: ExQuestionKind;
  level: 'NB' | 'TH' | 'VD' | 'VDC';
  grade: number | null;
  stem: string;
  choices: ParsedChoice[];
  shortAns: string;
  solution: string;
  solutionItems: string[];
  raw: string;
  startLine: number;
  endLine: number;
}

/**
 * Reads a balanced `{...}` group starting at `startIdx` (pointing at `{`).
 */
export function readBalancedBrace(text: string, startIdx: number): { content: string; endIdx: number } | null {
  if (text[startIdx] !== '{') return null;
  let depth = 0;
  for (let i = startIdx; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\\') {
      i++; // skip escaped character
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        return { content: text.slice(startIdx + 1, i), endIdx: i };
      }
    }
  }
  return null;
}

function skipWhitespaceAndComments(text: string, idx: number): number {
  let i = idx;
  while (i < text.length) {
    if (/\s/.test(text[i]!)) {
      i++;
    } else if (text[i] === '%') {
      while (i < text.length && text[i] !== '\n') i++;
    } else {
      break;
    }
  }
  return i;
}

/**
 * Extracts consecutive `{...}` arguments after a macro like `\choice` or `\choiceTF`.
 */
function readConsecutiveGroups(text: string, startIdx: number, maxGroups = 4): { groups: string[]; nextIdx: number } {
  const groups: string[] = [];
  let i = startIdx;
  while (groups.length < maxGroups) {
    i = skipWhitespaceAndComments(text, i);
    if (text[i] !== '{') break;
    const grp = readBalancedBrace(text, i);
    if (!grp) break;
    groups.push(grp.content);
    i = grp.endIdx + 1;
  }
  return { groups, nextIdx: i };
}

function extractLevelFromId(idCode: string): 'NB' | 'TH' | 'VD' | 'VDC' {
  const upper = idCode.toUpperCase();
  if (/VDC|[-_]C\d?|\d[DHX]\dC/.test(upper)) return 'VDC';
  if (/VD|[-_]V\d?|\d[DHX]\dV/.test(upper)) return 'VD';
  if (/TH|[-_]H\d?|\d[DHX]\dH/.test(upper)) return 'TH';
  return 'NB';
}

function extractGradeFromId(idCode: string): number | null {
  const m1 = idCode.match(/^T(0?[1-9]|1[0-2])/i);
  if (m1?.[1]) return Number(m1[1]);
  const m2 = idCode.match(/^(1[0-2]|[6-9])[DHX]/i);
  if (m2?.[1]) return Number(m2[1]);
  const m3 = idCode.match(/^([012])[DHX]/i);
  if (m3?.[1]) {
    if (m3[1] === '0') return 10;
    if (m3[1] === '1') return 11;
    if (m3[1] === '2') return 12;
  }
  return null;
}

function extractSolutionItems(solution: string): string[] {
  const envMatch = solution.match(/\\begin\{itemchoice\}([\s\S]*?)\\end\{itemchoice\}/);
  if (!envMatch?.[1]) return [];
  const body = envMatch[1];
  const parts = body.split(/\\itemch\b/).slice(1);
  return parts.map((p) => p.trim());
}

/**
 * Expands Vietnamese `ex_test` macros into KaTeX-compatible LaTeX.
 */
export function expandVietnameseMathMacros(tex: string): string {
  let out = tex;
  // Convert \heva{...} and \hoac{...}
  for (const [macro, leftDelim] of [
    ['\\heva', '\\left\\{\\begin{aligned}'],
    ['\\hoac', '\\left[\\begin{aligned}'],
  ] as const) {
    let idx = out.indexOf(macro);
    while (idx !== -1) {
      const braceStart = skipWhitespaceAndComments(out, idx + macro.length);
      const grp = readBalancedBrace(out, braceStart);
      if (!grp) break;
      const inner = grp.content.replace(/&/g, '').replace(/\\\\/g, ' \\\\ ');
      const replacement = `${leftDelim}${inner}\\end{aligned}\\right.`;
      out = out.slice(0, idx) + replacement + out.slice(grp.endIdx + 1);
      idx = out.indexOf(macro, idx + replacement.length);
    }
  }

  // Convert \begin{itemchoice} ... \itemch ... \end{itemchoice} into clean a) b) c) d) lines
  out = out.replace(/\\begin\{itemchoice\}([\s\S]*?)\\end\{itemchoice\}/g, (_m, body: string) => {
    const items = body
      .split(/\\itemch\b/)
      .slice(1)
      .map((s) => s.trim())
      .filter(Boolean);
    return items.map((txt, idx) => `${String.fromCharCode(97 + idx)}) ${txt}`).join('\n');
  });

  return out
    .replace(/\\itemch\b\s*/g, '\n• ')
    .replace(/\\vect\{([^}]+)\}/g, '\\overrightarrow{$1}')
    .replace(/\\vv\{([^}]+)\}/g, '\\overrightarrow{$1}')
    .replace(/\\R\b/g, '\\mathbb{R}')
    .replace(/\\N\b/g, '\\mathbb{N}')
    .replace(/\\Z\b/g, '\\mathbb{Z}')
    .replace(/\\Q\b/g, '\\mathbb{Q}')
    .replace(/\\C\b/g, '\\mathbb{C}')
    .replace(/\\dx\b/g, '\\,\\mathrm{d}x')
    .replace(/\\tg\b/g, '\\tan')
    .replace(/\\cotg\b/g, '\\cot')
    .replace(/\\songsong\b/g, '\\parallel')
    .replace(/\\vuonggoc\b/g, '\\perp')
    .replace(/\\suyra\b/g, '\\Rightarrow')
    .replace(/\\tuongduong\b/g, '\\Leftrightarrow')
    .replace(/\\dotline\b/g, ' ........................................ ');
}

/**
 * Parses an entire `ex_test` document into structured `ParsedExQuestion[]`.
 */
export function parseExTestDocument(tex: string): ParsedExQuestion[] {
  const results: ParsedExQuestion[] = [];
  const blockRe = /\\begin\{(ex|bt|vd)\}([\s\S]*?)\\end\{\1\}/g;
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = blockRe.exec(tex)) !== null) {
    index++;
    const env = match[1] as ExEnv;
    const raw = match[0];
    const body = match[2] ?? '';
    const startLine = tex.slice(0, match.index).split('\n').length;
    const endLine = startLine + raw.split('\n').length - 1;

    // Parse header tags/IDs like %[2D1N1-1] %[khongtron] %[ghim:a,d]
    const tags: string[] = [];
    let idCode = '';
    let lockMode: ExLockMode = 'none';
    const pinnedChoices: string[] = [];

    const firstLines = body.split('\n').slice(0, 3).join('\n');
    for (const tm of firstLines.matchAll(/%\[([^\]]+)\]/g)) {
      const token = (tm[1] ?? '').trim();
      if (!token) continue;
      tags.push(token);
      const lower = token.toLowerCase();
      if (lower === 'khongtron') lockMode = 'khongtron';
      else if (lower === 'giuy') lockMode = 'giuy';
      else if (lower.startsWith('ghim:')) {
        lockMode = 'ghim';
        token
          .slice(5)
          .split(/[,;\s]+/)
          .map((c) => c.trim().toLowerCase())
          .filter(Boolean)
          .forEach((c) => pinnedChoices.push(c));
      } else if (!idCode) {
        idCode = token;
      }
    }

    // Strip comment lines
    let working = body.replace(/(^|\n)\s*%[^\n]*/g, '$1');

    // Extract \loigiai{...}
    let solution = '';
    const solIdx = working.indexOf('\\loigiai');
    if (solIdx !== -1) {
      const braceStart = skipWhitespaceAndComments(working, solIdx + '\\loigiai'.length);
      const grp = readBalancedBrace(working, braceStart);
      if (grp) {
        solution = grp.content.trim();
        working = working.slice(0, solIdx) + working.slice(grp.endIdx + 1);
      }
    }

    // Detect question kind & options
    let kind: ExQuestionKind = 'ES';
    const choices: ParsedChoice[] = [];
    let shortAns = '';

    const tfMatch = working.match(/\\choiceTFt?\b/);
    const mcMatch = working.match(/\\choice\b(?!TF)/);
    const saMatch = working.match(/\\(?:shortans|dapso)\b/);

    if (tfMatch && tfMatch.index !== undefined) {
      kind = 'TF';
      const afterMacro = tfMatch.index + tfMatch[0].length;
      // Optional [...] parameter after \choiceTF
      let scanIdx = skipWhitespaceAndComments(working, afterMacro);
      if (working[scanIdx] === '[') {
        const closeBr = working.indexOf(']', scanIdx);
        if (closeBr !== -1) scanIdx = closeBr + 1;
      }
      const { groups, nextIdx } = readConsecutiveGroups(working, scanIdx, 4);
      groups.forEach((g, idx) => {
        const isTrue = /\\True\b/.test(g);
        choices.push({
          label: String.fromCharCode(97 + idx),
          text: g.replace(/\\True\b\s*/g, '').trim(),
          isTrue,
        });
      });
      working = working.slice(0, tfMatch.index) + working.slice(nextIdx);
    } else if (mcMatch && mcMatch.index !== undefined) {
      kind = 'MC';
      const afterMacro = mcMatch.index + mcMatch[0].length;
      let scanIdx = skipWhitespaceAndComments(working, afterMacro);
      if (working[scanIdx] === '[') {
        const closeBr = working.indexOf(']', scanIdx);
        if (closeBr !== -1) scanIdx = closeBr + 1;
      }
      const { groups, nextIdx } = readConsecutiveGroups(working, scanIdx, 4);
      groups.forEach((g, idx) => {
        const isTrue = /\\True\b/.test(g);
        choices.push({
          label: String.fromCharCode(65 + idx),
          text: g.replace(/\\True\b\s*/g, '').trim(),
          isTrue,
        });
      });
      working = working.slice(0, mcMatch.index) + working.slice(nextIdx);
    } else if (saMatch && saMatch.index !== undefined) {
      kind = 'SA';
      let scanIdx = skipWhitespaceAndComments(working, saMatch.index + saMatch[0].length);
      if (working[scanIdx] === '[') {
        const closeBr = working.indexOf(']', scanIdx);
        if (closeBr !== -1) scanIdx = closeBr + 1;
      }
      const grp = readBalancedBrace(working, skipWhitespaceAndComments(working, scanIdx));
      if (grp) {
        shortAns = grp.content.trim();
        working = working.slice(0, saMatch.index) + working.slice(grp.endIdx + 1);
      }
    }

    const stem = working
      .replace(/\\motcot\b/g, '')
      .replace(/\\haicot\b/g, '')
      .replace(/\\boncot\b/g, '')
      .trim();

    results.push({
      index,
      env,
      idCode,
      tags,
      lockMode,
      pinnedChoices,
      kind,
      level: extractLevelFromId(idCode),
      grade: extractGradeFromId(idCode),
      stem,
      choices,
      shortAns,
      solution,
      solutionItems: extractSolutionItems(solution),
      raw,
      startLine,
      endLine,
    });
  }

  return results;
}

/**
 * Converts plain Vietnamese Word/Text exam copy-paste (`Câu 1: ... A. ... B. ... C. ... D. ...`)
 * into clean `ex_test` 3.3.4 LaTeX blocks.
 */
export function plainTextToExTest(rawText: string): string {
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) return '';

  const blocks = normalized
    .split(/(?=(?:^|\n)\s*(?:Câu|Bài)\s+\d+\s*[.:])/i)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks
    .map((block, idx) => {
      const withoutPrefix = block.replace(/^(?:Câu|Bài)\s+\d+\s*[.:]\s*/i, '');
      // Split inline or multiline A. B. C. D.
      const optSplit = withoutPrefix.split(/(?:^|\s+)([A-D])\.\s+/);
      if (optSplit.length >= 9) {
        const stem = (optSplit[0] ?? '').trim();
        const opts: string[] = [];
        for (let i = 1; i < optSplit.length - 1; i += 2) {
          opts.push((optSplit[i + 1] ?? '').trim());
        }
        const formattedOpts = opts
          .slice(0, 4)
          .map((o, oIdx) => {
            const marked = /^\*/.test(o);
            const clean = o.replace(/^\*\s*/, '');
            const prefix = marked || (oIdx === 0 && !opts.some((x) => /^\*/.test(x))) ? '\\True ' : '';
            return `{${prefix}${clean}}`;
          })
          .join('\n');
        return `\\begin{ex}%[T12C01B01-NB-MC-${String(idx + 1).padStart(3, '0')}]\n${stem}\n\\choice\n${formattedOpts}\n\\loigiai{\nĐang cập nhật lời giải.\n}\n\\end{ex}`;
      }
      return `\\begin{ex}%[T12C01B01-TH-SA-${String(idx + 1).padStart(3, '0')}]\n${withoutPrefix}\n\\shortans{0}\n\\loigiai{\nĐang cập nhật lời giải.\n}\n\\end{ex}`;
    })
    .join('\n\n');
}
