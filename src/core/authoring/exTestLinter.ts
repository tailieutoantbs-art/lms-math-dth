import { parseExTestDocument } from './exTestParser';

export type LintSeverity = 'error' | 'warning' | 'info';

export interface ExTestLintIssue {
  id: string;
  line: number;
  severity: LintSeverity;
  code: string;
  message: string;
  quickFixLabel?: string;
}

/**
 * GDPT 2018 & OMR 2025 Semantic + Syntax Linter for `ex_test` 3.3.4 LaTeX.
 */
export function lintExTestDocument(tex: string): ExTestLintIssue[] {
  const issues: ExTestLintIssue[] = [];
  const lines = tex.split('\n');

  // 1. Check balanced environments
  const envStack: Array<{ name: string; line: number }> = [];
  const trackedEnvs = new Set([
    'ex',
    'bt',
    'vd',
    'itemchoice',
    'enumerate',
    'itemize',
    'aligned',
    'cases',
    'tabular',
    'array',
    'center',
    'tikzpicture',
  ]);

  lines.forEach((line, i) => {
    const lineNo = i + 1;
    const stripped = line.replace(/(^|[^\\])%.*/, '$1');

    // Check unbalanced unescaped `$` on a single line
    const dollarMatches = stripped.replace(/\$\$/g, '').match(/(^|[^\\])\$/g);
    if (dollarMatches && dollarMatches.length % 2 !== 0) {
      issues.push({
        id: `dollar-${lineNo}`,
        line: lineNo,
        severity: 'error',
        code: 'UNBALANCED_DOLLAR',
        message: 'Số dấu `$` mở/đóng trên dòng không khớp.',
      });
    }

    for (const m of stripped.matchAll(/\\(begin|end)\{([a-zA-Z*]+)\}/g)) {
      const kind = m[1];
      const name = m[2] ?? '';
      if (!trackedEnvs.has(name)) continue;
      if (kind === 'begin') {
        envStack.push({ name, line: lineNo });
      } else {
        const top = envStack.pop();
        if (!top || top.name !== name) {
          issues.push({
            id: `env-mismatch-${lineNo}-${name}`,
            line: lineNo,
            severity: 'error',
            code: 'ENV_MISMATCH',
            message: `Thẻ \\end{${name}} không khớp với môi trường đang mở${top ? ` (\\begin{${top.name}} dòng ${top.line})` : ''}.`,
          });
        }
      }
    }
  });

  for (const unclosed of envStack) {
    issues.push({
      id: `env-unclosed-${unclosed.line}-${unclosed.name}`,
      line: unclosed.line,
      severity: 'error',
      code: 'ENV_UNCLOSED',
      message: `Môi trường \\begin{${unclosed.name}} chưa có \\end{${unclosed.name}}.`,
    });
  }

  // 2. Per-question CV 7991 & OMR 2025 checks
  const questions = parseExTestDocument(tex);
  questions.forEach((q) => {
    if (!q.idCode) {
      issues.push({
        id: `missing-id-${q.index}`,
        line: q.startLine,
        severity: 'info',
        code: 'MISSING_ID',
        message: `Câu ${q.index} chưa có mã ID GDPT 2018 (vd: %[T12C01B01-NB-MC-001]).`,
        quickFixLabel: 'Tự gắn mã ID',
      });
    }

    if (q.kind === 'MC') {
      if (q.choices.length !== 4) {
        issues.push({
          id: `mc-count-${q.index}`,
          line: q.startLine,
          severity: 'error',
          code: 'MC_OPTION_COUNT',
          message: `Câu ${q.index} (Trắc nghiệm) có ${q.choices.length} phương án (chuẩn là 4 phương án A/B/C/D).`,
        });
      }
      const trueCount = q.choices.filter((c) => c.isTrue).length;
      if (trueCount !== 1) {
        issues.push({
          id: `mc-true-${q.index}`,
          line: q.startLine,
          severity: 'error',
          code: 'MC_TRUE_COUNT',
          message: `Câu ${q.index} (Trắc nghiệm) có ${trueCount} phương án gắn \\True (bắt buộc đúng 1).`,
        });
      }
    }

    if (q.kind === 'TF') {
      if (q.choices.length !== 4) {
        issues.push({
          id: `tf-count-${q.index}`,
          line: q.startLine,
          severity: 'error',
          code: 'TF_STATEMENT_COUNT',
          message: `Câu ${q.index} (Đúng/Sai CV 7991) cần đủ 4 ý a, b, c, d (hiện có ${q.choices.length}).`,
        });
      }
      if (q.solutionItems.length > 0 && q.solutionItems.length !== q.choices.length) {
        issues.push({
          id: `tf-itemch-${q.index}`,
          line: q.startLine,
          severity: 'warning',
          code: 'TF_ITEMCH_MISMATCH',
          message: `Câu ${q.index}: số mục \\itemch trong lời giải (${q.solutionItems.length}) không khớp số ý \\choiceTF (${q.choices.length}).`,
        });
      }
    }

    if (q.kind === 'SA') {
      const cleanAns = q.shortAns.replace(/\$/g, '').replace(/\s+/g, '');
      if (!cleanAns) {
        issues.push({
          id: `sa-empty-${q.index}`,
          line: q.startLine,
          severity: 'error',
          code: 'SA_EMPTY',
          message: `Câu ${q.index} (Trả lời ngắn) đang để trống \\shortans{}.`,
        });
      } else {
        if (cleanAns.length > 4) {
          issues.push({
            id: `sa-len-${q.index}`,
            line: q.startLine,
            severity: 'warning',
            code: 'OMR_SHORTANS_OVER_4',
            message: `Câu ${q.index}: đáp án \\shortans{${cleanAns}} dài ${cleanAns.length} ký tự — vượt quá 4 ô tô phiếu OMR THPT 2025!`,
          });
        }
        if (/\d\.\d/.test(cleanAns)) {
          issues.push({
            id: `sa-dot-${q.index}`,
            line: q.startLine,
            severity: 'warning',
            code: 'OMR_DECIMAL_DOT',
            message: `Câu ${q.index}: đáp án \\shortans{${cleanAns}} dùng dấu chấm "." thay cho dấu phẩy "," chuẩn phiếu OMR Việt Nam.`,
            quickFixLabel: 'Đổi "." thành ","',
          });
        }
      }
    }

    if (!q.solution) {
      issues.push({
        id: `missing-sol-${q.index}`,
        line: q.startLine,
        severity: 'info',
        code: 'MISSING_SOLUTION',
        message: `Câu ${q.index} chưa có khối \\loigiai{...}.`,
        quickFixLabel: 'Chèn \\loigiai{}',
      });
    }
  });

  return issues;
}

/**
 * Applies safe automatic cleanup & quick fixes (assigns missing IDs, fixes OMR decimal dots,
 * normalizes spacing, ensures `\loigiai{}` exists).
 */
export function autoFixExTestDocument(tex: string, defaultGrade = 12): string {
  let qCounter = 0;
  return tex.replace(/\\begin\{(ex|bt|vd)\}([\s\S]*?)\\end\{\1\}/g, (_block, env: string, body: string) => {
    qCounter++;
    let updated = body;

    // 1. Auto-assign missing ID (never duplicates an existing non-directive ID)
    const firstLine = updated.split('\n')[0] ?? '';
    const hasId = /%\[(?!khongtron|giuy|ghim:)[^\]]+\]/i.test(firstLine);
    if (!hasId) {
      const kind = /\\choiceTFt?\b/.test(updated)
        ? 'TF'
        : /\\choice\b/.test(updated)
          ? 'MC'
          : /\\(?:shortans|dapso)\b/.test(updated)
            ? 'SA'
            : 'ES';
      const autoId = `T${String(defaultGrade).padStart(2, '0')}C01B01-NB-${kind}-${String(qCounter).padStart(3, '0')}`;
      updated = `%[${autoId}]\n${updated.replace(/^\n+/, '')}`;
    }

    // 2. Fix decimal dot in \shortans{1.25} -> \shortans{1,25}
    updated = updated.replace(/(\\shortans(?:\[[^\]]*\])?\{)([^}]+)(\})/g, (_, p1: string, val: string, p3: string) => {
      const fixedVal = val.trim().replace(/(\d)\.(\d)/g, '$1,$2');
      return `${p1}${fixedVal}${p3}`;
    });

    // 3. Ensure \loigiai exists
    if (!/\\loigiai\b/.test(updated)) {
      updated = `${updated.trimEnd()}\n\\loigiai{\nĐang cập nhật lời giải.\n}\n`;
    }

    return `\\begin{${env}}${updated.startsWith('%[') || updated.startsWith('\n') ? '' : '\n'}${updated.trimEnd()}\n\\end{${env}}`;
  });
}
