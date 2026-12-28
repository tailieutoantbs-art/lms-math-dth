import { parseExTestDocument, type ParsedExQuestion } from './exTestParser';

export interface MixOptions {
  seedKeyword: string;
  examCodes: string[];
  shuffleQuestions: boolean;
  shuffleMcChoices: boolean;
  balanceAbcd: boolean;
  tfShuffleMode: 'smart' | 'all' | 'keep';
  groupByCv7991Parts: boolean;
}

export interface MixedQuestionKey {
  orderNumber: number;
  originalIndex: number;
  idCode: string;
  kind: ParsedExQuestion['kind'];
  answerKey: string;
}

export interface MixedExamVariant {
  code: string;
  tex: string;
  keys: MixedQuestionKey[];
  mcDistribution: Record<'A' | 'B' | 'C' | 'D', number>;
}

/**
 * Deterministic 32-bit FNV-1a string hash -> Mulberry32 PRNG.
 */
function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(arr: T[], rng: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i]!;
    out[i] = out[j]!;
    out[j] = tmp;
  }
  return out;
}

/**
 * Expands code range expressions like `101-104` or `101, 102, 201` (max 50 codes).
 */
export function parseExamCodeSpec(spec: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const part of spec.split(/[,;\s]+/).filter(Boolean)) {
    const range = part.match(/^(\d+)-(\d+)$/);
    if (range?.[1] && range[2]) {
      const start = Number(range[1]);
      const end = Number(range[2]);
      const step = start <= end ? 1 : -1;
      for (let n = start; step > 0 ? n <= end : n >= end; n += step) {
        const code = String(n);
        if (!seen.has(code) && out.length < 50) {
          seen.add(code);
          out.push(code);
        }
      }
    } else if (!seen.has(part) && out.length < 50) {
      seen.add(part);
      out.push(part);
    }
  }
  return out.length > 0 ? out : ['101'];
}

function rebuildQuestionTex(
  q: ParsedExQuestion,
  permIndices: number[] | null
): { tex: string; answerKey: string } {
  const headerTag = q.tags.map((t) => `%[${t}]`).join(' ');
  const lines: string[] = [`\\begin{${q.env}}${headerTag}`, q.stem];
  let answerKey = '';

  if (q.kind === 'MC') {
    const ordered = permIndices ? permIndices.map((i) => q.choices[i]!) : q.choices;
    lines.push('\\choice');
    ordered.forEach((c, idx) => {
      lines.push(`{${c.isTrue ? '\\True ' : ''}${c.text}}`);
      if (c.isTrue) answerKey = String.fromCharCode(65 + idx);
    });
  } else if (q.kind === 'TF') {
    const ordered = permIndices ? permIndices.map((i) => q.choices[i]!) : q.choices;
    lines.push('\\choiceTF');
    const flags: string[] = [];
    ordered.forEach((c) => {
      lines.push(`{${c.isTrue ? '\\True ' : ''}${c.text}}`);
      flags.push(c.isTrue ? 'Đ' : 'S');
    });
    answerKey = flags.join('');
  } else if (q.kind === 'SA') {
    lines.push(`\\shortans{${q.shortAns}}`);
    answerKey = q.shortAns;
  } else {
    answerKey = 'TL';
  }

  // Synchronize \itemch order inside \loigiai when \choiceTF is shuffled!
  if (q.solution) {
    let sol = q.solution;
    if (q.kind === 'TF' && permIndices && q.solutionItems.length === q.choices.length) {
      const reorderedItems = permIndices.map((i) => `\\itemch ${q.solutionItems[i] ?? ''}`).join('\n');
      sol = sol.replace(
        /\\begin\{itemchoice\}[\s\S]*?\\end\{itemchoice\}/,
        `\\begin{itemchoice}\n${reorderedItems}\n\\end{itemchoice}`
      );
    }
    lines.push(`\\loigiai{\n${sol}\n}`);
  }

  lines.push(`\\end{${q.env}}`);
  return { tex: lines.join('\n'), answerKey };
}

/**
 * Generates deterministic multi-code exam variants with CV 7991 part grouping,
 * A/B/C/D answer-key balancing, lock preservation, and synchronized `\itemch` solution reordering.
 */
export function mixExTestExam(tex: string, options: MixOptions): MixedExamVariant[] {
  const parsed = parseExTestDocument(tex);
  if (parsed.length === 0) return [];

  return options.examCodes.map((code) => {
    const rng = mulberry32(hashSeed(`${options.seedKeyword}::${code}`));

    // Group into CV 7991 sections if requested
    const groups: ParsedExQuestion[][] = options.groupByCv7991Parts
      ? [
          parsed.filter((q) => q.kind === 'MC'),
          parsed.filter((q) => q.kind === 'TF'),
          parsed.filter((q) => q.kind === 'SA'),
          parsed.filter((q) => q.kind === 'ES'),
        ].filter((g) => g.length > 0)
      : [parsed];

    const orderedQuestions: ParsedExQuestion[] = [];
    for (const grp of groups) {
      if (!options.shuffleQuestions) {
        orderedQuestions.push(...grp);
        continue;
      }
      // Keep `%[khongtron]` questions pinned at their relative indices
      const lockedSlots = new Map<number, ParsedExQuestion>();
      const movable: ParsedExQuestion[] = [];
      grp.forEach((q, idx) => {
        if (q.lockMode === 'khongtron') lockedSlots.set(idx, q);
        else movable.push(q);
      });
      const shuffledMovable = shuffleWithRng(movable, rng);
      let mPtr = 0;
      for (let i = 0; i < grp.length; i++) {
        orderedQuestions.push(lockedSlots.get(i) ?? shuffledMovable[mPtr++]!);
      }
    }

    // Build balanced A/B/C/D targets for movable MC questions
    const movableMcIds = new Set(
      orderedQuestions
        .filter((q) => q.kind === 'MC' && q.lockMode === 'none' && q.choices.length === 4)
        .map((q) => q.index)
    );
    const balancedTargets: number[] = [];
    if (options.balanceAbcd && options.shuffleMcChoices && movableMcIds.size > 0) {
      for (let i = 0; i < movableMcIds.size; i++) {
        balancedTargets.push(i % 4);
      }
    }
    const shuffledTargets = shuffleWithRng(balancedTargets, rng);
    let targetPtr = 0;

    const mcDistribution: Record<'A' | 'B' | 'C' | 'D', number> = { A: 0, B: 0, C: 0, D: 0 };
    const keys: MixedQuestionKey[] = [];
    const blocks: string[] = [`% === MÃ ĐỀ ${code} (Seed: ${options.seedKeyword}) ===`];

    orderedQuestions.forEach((q, idx) => {
      let perm: number[] | null = null;

      if (q.kind === 'MC' && q.choices.length === 4 && options.shuffleMcChoices && q.lockMode !== 'giuy' && q.lockMode !== 'khongtron') {
        const baseIndices = [0, 1, 2, 3];
        if (options.balanceAbcd && movableMcIds.has(q.index)) {
          const desiredTrueSlot = shuffledTargets[targetPtr++] ?? 0;
          const origTrueIdx = q.choices.findIndex((c) => c.isTrue);
          const wrongIndices = shuffleWithRng(
            baseIndices.filter((i) => i !== origTrueIdx),
            rng
          );
          const built: number[] = [];
          let wPtr = 0;
          for (let slot = 0; slot < 4; slot++) {
            built.push(slot === desiredTrueSlot ? origTrueIdx : wrongIndices[wPtr++]!);
          }
          perm = built;
        } else {
          perm = shuffleWithRng(baseIndices, rng);
        }
      } else if (
        q.kind === 'TF' &&
        q.choices.length === 4 &&
        options.tfShuffleMode !== 'keep' &&
        q.lockMode !== 'giuy' &&
        q.lockMode !== 'khongtron'
      ) {
        const pinnedSet = new Set(
          q.pinnedChoices.map((ch) => ch.charCodeAt(0) - 97).filter((n) => n >= 0 && n < 4)
        );
        const freeIndices = [0, 1, 2, 3].filter((i) => !pinnedSet.has(i));
        const shuffledFree = shuffleWithRng(freeIndices, rng);
        let fPtr = 0;
        perm = [0, 1, 2, 3].map((slot) => (pinnedSet.has(slot) ? slot : shuffledFree[fPtr++]!));
      }

      const rebuilt = rebuildQuestionTex(q, perm);
      blocks.push(rebuilt.tex);
      if (q.kind === 'MC' && (rebuilt.answerKey === 'A' || rebuilt.answerKey === 'B' || rebuilt.answerKey === 'C' || rebuilt.answerKey === 'D')) {
        mcDistribution[rebuilt.answerKey]++;
      }
      keys.push({
        orderNumber: idx + 1,
        originalIndex: q.index,
        idCode: q.idCode,
        kind: q.kind,
        answerKey: rebuilt.answerKey,
      });
    });

    return {
      code,
      tex: blocks.join('\n\n'),
      keys,
      mcDistribution,
    };
  });
}

export function buildAnswerKeysCsv(variants: MixedExamVariant[]): string {
  if (variants.length === 0) return '';
  const maxQ = Math.max(...variants.map((v) => v.keys.length));
  const header = ['Câu', 'Dạng', ...variants.map((v) => `Mã ${v.code}`)].join(',');
  const rows: string[] = [header];
  for (let i = 0; i < maxQ; i++) {
    const kind = variants[0]?.keys[i]?.kind ?? '';
    const cells = [String(i + 1), kind, ...variants.map((v) => `"${(v.keys[i]?.answerKey ?? '').replace(/"/g, '""')}"`)];
    rows.push(cells.join(','));
  }
  return '\uFEFF' + rows.join('\n');
}

export function buildSmKeyString(variants: MixedExamVariant[]): string {
  return variants
    .map((v) => {
      const items = v.keys.map((k) => `${k.orderNumber}:${k.kind.toLowerCase()}=${k.answerKey}`).join(' ');
      return `${v.code}\t${items}`;
    })
    .join('\n');
}
