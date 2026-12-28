import type { ParsedExQuestion } from './exTestParser';

/**
 * TBS Math Universe — Pure-TS Safe Recursive-Descent CAS Verifier (NO eval / NO new Function)
 *
 * Evaluates arithmetic, algebraic expressions, LaTeX fractions/radicals/trig/logs,
 * and definite integrals (adaptive Simpson's rule) to:
 *  1. Check mathematical equivalence between expressions (e.g., `1/2` === `0,5`, `2\sqrt{2}` === `\sqrt{8}`, `x+1` === `1+x`)
 *  2. Detect duplicate equivalent options in `\choice`
 *  3. Cross-check `\shortans` against values concluded inside `\loigiai`
 */

type Token =
  | { type: 'num'; value: number }
  | { type: 'id'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' };

export interface CasQuestionAudit {
  status: 'verified' | 'warning' | 'error' | 'skipped';
  summary: string;
  details: string[];
}

/**
 * Converts common LaTeX math snippets into clean infix ASCII for the recursive-descent parser.
 */
export function latexExprToInfix(raw: string): string {
  let s = raw
    .replace(/\$/g, '')
    .replace(/\\left|\\right|\\displaystyle|\\,/g, '')
    .replace(/\\cdot|\\times/g, '*')
    .replace(/\\div/g, '/')
    .replace(/\\pi\b/g, 'pi')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/\\dfrac|\\tfrac/g, '\\frac')
    .trim();

  // Convert nested \frac{a}{b} -> ((a)/(b))
  let guard = 0;
  while (s.includes('\\frac') && guard++ < 20) {
    const idx = s.indexOf('\\frac');
    const a = readBrace(s, idx + 5);
    if (!a) break;
    const b = readBrace(s, a.end + 1);
    if (!b) break;
    s = `${s.slice(0, idx)}((${a.content})/(${b.content}))${s.slice(b.end + 1)}`;
  }

  // Convert \sqrt{a} -> sqrt(a)
  guard = 0;
  while (s.includes('\\sqrt') && guard++ < 20) {
    const idx = s.indexOf('\\sqrt');
    const a = readBrace(s, idx + 5);
    if (!a) break;
    s = `${s.slice(0, idx)}sqrt(${a.content})${s.slice(a.end + 1)}`;
  }

  // Convert functions \sin, \cos, \tan, \ln, \log, \exp
  s = s
    .replace(/\\(sin|cos|tan|ln|log|exp|abs)\b/g, '$1')
    .replace(/\{/g, '(')
    .replace(/\}/g, ')');

  return s;
}

function readBrace(str: string, start: number): { content: string; end: number } | null {
  let i = start;
  while (i < str.length && /\s/.test(str[i]!)) i++;
  if (str[i] !== '{') return null;
  let depth = 0;
  for (let j = i; j < str.length; j++) {
    if (str[j] === '{') depth++;
    else if (str[j] === '}') {
      depth--;
      if (depth === 0) return { content: str.slice(i + 1, j), end: j };
    }
  }
  return null;
}

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i]!;
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let j = i;
      while (j < expr.length && /[0-9.]/.test(expr[j]!)) j++;
      const num = Number(expr.slice(i, j));
      if (!Number.isFinite(num)) throw new Error('Invalid number');
      tokens.push({ type: 'num', value: num });
      i = j;
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      let j = i;
      while (j < expr.length && /[a-zA-Z]/.test(expr[j]!)) j++;
      tokens.push({ type: 'id', value: expr.slice(i, j).toLowerCase() });
      i = j;
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    throw new Error(`Unexpected char: ${ch}`);
  }

  // Insert implicit multiplication: 2x -> 2*x, 2(x) -> 2*(x), )( -> )*(, x( -> x*( (when not function)
  const fns = new Set(['sin', 'cos', 'tan', 'sqrt', 'abs', 'ln', 'log', 'exp']);
  const expanded: Token[] = [];
  for (let k = 0; k < tokens.length; k++) {
    const cur = tokens[k]!;
    const prev = expanded[expanded.length - 1];
    if (prev) {
      const prevEndsAtom =
        prev.type === 'num' ||
        prev.type === 'rparen' ||
        (prev.type === 'id' && !fns.has(prev.value));
      const curStartsAtom = cur.type === 'id' || cur.type === 'lparen' || cur.type === 'num';
      if (prevEndsAtom && curStartsAtom) {
        expanded.push({ type: 'op', value: '*' });
      }
    }
    expanded.push(cur);
  }
  return expanded;
}

/**
 * Safely evaluates a mathematical expression with variable bindings (e.g. `{ x: 2, a: 1 }`).
 * Returns `null` if expression cannot be parsed or evaluates non-finite.
 */
export function safeEvaluateMath(rawExpr: string, vars: Record<string, number> = {}): number | null {
  try {
    const infix = latexExprToInfix(rawExpr);
    if (!infix) return null;
    const tokens = tokenize(infix);
    let pos = 0;

    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseExpr(): number {
      let left = parseTerm();
      while (peek()?.type === 'op' && (peek() as { value: string }).value.match(/^[+-]$/)) {
        const op = (consume() as { value: string }).value;
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseTerm(): number {
      let left = parseUnary();
      while (peek()?.type === 'op' && (peek() as { value: string }).value.match(/^[*/]$/)) {
        const op = (consume() as { value: string }).value;
        const right = parseUnary();
        left = op === '*' ? left * right : left / right;
      }
      return left;
    }

    function parseUnary(): number {
      const tok = peek();
      if (tok?.type === 'op' && (tok.value === '+' || tok.value === '-')) {
        consume();
        const val = parseUnary();
        return tok.value === '-' ? -val : val;
      }
      return parsePower();
    }

    function parsePower(): number {
      const base = parsePrimary();
      if (peek()?.type === 'op' && (peek() as { value: string }).value === '^') {
        consume();
        const exp = parseUnary();
        return Math.pow(base, exp);
      }
      return base;
    }

    function parsePrimary(): number {
      const tok = consume();
      if (!tok) throw new Error('Unexpected end');
      if (tok.type === 'num') return tok.value;
      if (tok.type === 'lparen') {
        const val = parseExpr();
        if (consume()?.type !== 'rparen') throw new Error('Missing )');
        return val;
      }
      if (tok.type === 'id') {
        if (tok.value === 'pi') return Math.PI;
        if (tok.value === 'e') return Math.E;
        if (tok.value in vars) return vars[tok.value]!;
        // Function call
        if (peek()?.type === 'lparen') {
          consume();
          const arg = parseExpr();
          if (consume()?.type !== 'rparen') throw new Error('Missing )');
          switch (tok.value) {
            case 'sin':
              return Math.sin(arg);
            case 'cos':
              return Math.cos(arg);
            case 'tan':
              return Math.tan(arg);
            case 'sqrt':
              return Math.sqrt(arg);
            case 'abs':
              return Math.abs(arg);
            case 'ln':
              return Math.log(arg);
            case 'log':
              return Math.log10(arg);
            case 'exp':
              return Math.exp(arg);
            default:
              throw new Error(`Unknown fn: ${tok.value}`);
          }
        }
        // Single-char unknown variable not in vars -> cannot evaluate
        throw new Error(`Unbound var: ${tok.value}`);
      }
      throw new Error('Unexpected token');
    }

    const result = parseExpr();
    if (pos !== tokens.length || !Number.isFinite(result)) return null;
    return result;
  } catch {
    return null;
  }
}

/**
 * Checks whether two numeric or single-variable (`x`) math expressions are mathematically equivalent.
 */
export function areMathExpressionsEquivalent(exprA: string, exprB: string, tol = 1e-6): boolean {
  const numA = safeEvaluateMath(exprA);
  const numB = safeEvaluateMath(exprB);
  if (numA !== null && numB !== null) {
    return Math.abs(numA - numB) <= tol * Math.max(1, Math.abs(numA), Math.abs(numB));
  }

  // Try symbolic equivalence across sample x points
  const samplePoints = [-2.3, -0.7, 0.4, 1.5, 2.8];
  let matchedCount = 0;
  for (const x of samplePoints) {
    const va = safeEvaluateMath(exprA, { x });
    const vb = safeEvaluateMath(exprB, { x });
    if (va === null || vb === null) continue;
    if (Math.abs(va - vb) > tol * Math.max(1, Math.abs(va), Math.abs(vb))) return false;
    matchedCount++;
  }
  return matchedCount >= 3;
}

/**
 * Simpson's rule numerical definite integral for verifying integral questions.
 */
export function integrateDefinite(expr: string, a: number, b: number, n = 200): number | null {
  const steps = n % 2 === 0 ? n : n + 1;
  const h = (b - a) / steps;
  const fa = safeEvaluateMath(expr, { x: a });
  const fb = safeEvaluateMath(expr, { x: b });
  if (fa === null || fb === null) return null;
  let sum = fa + fb;
  for (let i = 1; i < steps; i++) {
    const val = safeEvaluateMath(expr, { x: a + i * h });
    if (val === null) return null;
    sum += (i % 2 === 0 ? 2 : 4) * val;
  }
  return (sum * h) / 3;
}

/**
 * Runs deterministic CAS audit on a parsed `ex_test` question.
 */
export function verifyQuestionWithCas(q: ParsedExQuestion): CasQuestionAudit {
  const details: string[] = [];

  if (q.kind === 'MC') {
    const trueChoices = q.choices.filter((c) => c.isTrue);
    if (trueChoices.length !== 1) {
      return {
        status: 'error',
        summary: `CAS ✗ (${trueChoices.length} đáp án \\True)`,
        details: ['Trắc nghiệm phải có duy nhất 1 phương án gắn \\True.'],
      };
    }

    // Check pairwise mathematical equivalence among the 4 choices
    for (let i = 0; i < q.choices.length; i++) {
      for (let j = i + 1; j < q.choices.length; j++) {
        const a = q.choices[i]!;
        const b = q.choices[j]!;
        if (areMathExpressionsEquivalent(a.text, b.text)) {
          details.push(`Phương án ${a.label} và ${b.label} tương đương toán học!`);
        }
      }
    }
    if (details.length > 0) {
      return {
        status: 'error',
        summary: 'CAS ✗ Trùng phương án',
        details,
      };
    }
    return {
      status: 'verified',
      summary: 'CAS ✓',
      details: ['4 phương án phân biệt rõ ràng, duy nhất 1 đáp án đúng.'],
    };
  }

  if (q.kind === 'SA') {
    const ansVal = safeEvaluateMath(q.shortAns);
    if (ansVal === null) {
      return {
        status: 'warning',
        summary: 'CAS ⚠ Không định trị được',
        details: [`Đáp số "${q.shortAns}" không phải số thực chuẩn.`],
      };
    }
    // Check if the solution mentions an explicit concluding value like `= 2` or `Đáp số: 2`
    const solEquals = Array.from(q.solution.matchAll(/=\s*(-?\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?)/g));
    if (solEquals.length > 0) {
      const lastMention = solEquals[solEquals.length - 1]?.[1];
      if (lastMention && !areMathExpressionsEquivalent(q.shortAns, lastMention, 1e-2)) {
        return {
          status: 'warning',
          summary: 'CAS ⚠ Kiểm tra khớp lời giải',
          details: [
            `Đáp số \\shortans{${q.shortAns}} (${ansVal}) khác giá trị cuối trong lời giải (${lastMention}).`,
          ],
        };
      }
    }
    return {
      status: 'verified',
      summary: `CAS ✓ (${ansVal})`,
      details: [`Đáp số hợp lệ theo chuẩn số học: ${ansVal}.`],
    };
  }

  if (q.kind === 'TF') {
    if (q.choices.length !== 4) {
      return {
        status: 'error',
        summary: 'CAS ✗ Thiếu ý Đ/S',
        details: [`Cần 4 mệnh đề Đ/S, hiện có ${q.choices.length}.`],
      };
    }
    return {
      status: 'verified',
      summary: 'CAS ✓ (4 ý Đ/S)',
      details: [`Cấu trúc 4 mệnh đề Đ/S hợp lệ (${q.choices.filter((c) => c.isTrue).length} Đúng).`],
    };
  }

  return {
    status: 'skipped',
    summary: 'Tự luận',
    details: ['Câu tự luận — kiểm tra theo Rubric bước giải.'],
  };
}
