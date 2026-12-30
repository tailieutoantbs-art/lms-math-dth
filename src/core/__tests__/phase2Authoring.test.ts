import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildChapterLessonTree } from '@core/authoring/bankTaxonomyFilter';
import type { TaxonomyGrade, UnifiedQuestion } from '@core/schemas';
import {
  expandVietnameseMathMacros,
  parseExTestDocument,
  plainTextToExTest,
} from '@core/authoring/exTestParser';
import { autoFixExTestDocument, lintExTestDocument } from '@core/authoring/exTestLinter';
import {
  areMathExpressionsEquivalent,
  integrateDefinite,
  safeEvaluateMath,
  verifyQuestionWithCas,
} from '@core/authoring/casVerifier';
import {
  buildAnswerKeysCsv,
  mixExTestExam,
  parseExamCodeSpec,
} from '@core/authoring/exTestMixer';
import {
  exportExTestToMoodleXml,
  exportExTestToTbsJson,
  exportExTestToTypst,
  exportExTestToWordDocHtml,
  exportInteractiveSocraticHtml,
} from '@core/authoring/exporters';
import {
  analyzeFunctionForBbt,
  computeGroupedStats,
  render3DGeometryFigure,
} from '@core/authoring/figuresEngine';
import { MATRIX_PRESETS, pickQuestionsByMatrix } from '@core/authoring/bankMatrix';
import { BUILTIN_13_SKILLS, computeLineDiff, runSkillOffline } from '@core/authoring/aiSkills';
import { legacyBankQToUnifiedV4 } from '@core/adapters/legacyMigration';
import { sanitizeInlineSvg } from '@core/storage/imageTools';
import { tokenizeMathText } from '@ui/MathText';

const SAMPLE_TEX = `
\\begin{ex}%[T12C01B01-NB-MC-001]
Tính giá trị biểu thức $A = \\dfrac{1}{2} + \\dfrac{1}{2}$.
\\choice
{\\True $1$}
{$2$}
{$3$}
{$4$}
\\loigiai{Ta có $A = 1$.}
\\end{ex}

\\begin{ex}%[T12C01B02-TH-TF-001]
Xét hàm số $y = x^2$.
\\choiceTF
{\\True Ý A đúng}
{Ý B sai}
{\\True Ý C đúng}
{Ý D sai}
\\loigiai{
\\begin{itemchoice}
\\itemch GiaiA
\\itemch GiaiB
\\itemch GiaiC
\\itemch GiaiD
\\end{itemchoice}
}
\\end{ex}

\\begin{ex}%[T12C02B01-VD-SA-001]
Tính $\\int_0^2 3x^2\\dx$.
\\shortans{8}
\\loigiai{Kết quả = 8.}
\\end{ex}
`;

describe('Phase 2 — Authoring, Parser, Linter, CAS, Mixer, Figures & 13 AI Skills', () => {
  it('parses ex_test MC, TF, SA, Vietnamese macros, and converts Word plain text', () => {
    const parsed = parseExTestDocument(SAMPLE_TEX);
    expect(parsed).toHaveLength(3);
    expect(parsed[0]?.kind).toBe('MC');
    expect(parsed[1]?.kind).toBe('TF');
    expect(parsed[1]?.solutionItems).toEqual(['GiaiA', 'GiaiB', 'GiaiC', 'GiaiD']);
    expect(parsed[2]?.kind).toBe('SA');
    expect(parsed[2]?.shortAns).toBe('8');

    const expanded = expandVietnameseMathMacros('$\\heva{x=1 \\\\ y=2}$ và $\\vect{AB} \\in \\R$');
    expect(expanded).toContain('\\begin{aligned}');
    expect(expanded).toContain('\\overrightarrow{AB}');
    expect(expanded).toContain('\\mathbb{R}');

    const fromWord = plainTextToExTest('Câu 1: Tính 2+3? A. 4 B. *5 C. 6 D. 7');
    expect(parseExTestDocument(fromWord)[0]?.choices[1]?.isTrue).toBe(true);
  });

  it('detects OMR 2025 shortans decimal dot & length warnings and auto-fixes them', () => {
    const badTex = `\\begin{ex}\nTính diện tích.\n\\shortans{12.345}\n\\end{ex}`;
    const issues = lintExTestDocument(badTex);
    expect(issues.some((i) => i.code === 'OMR_SHORTANS_OVER_4')).toBe(true);
    expect(issues.some((i) => i.code === 'OMR_DECIMAL_DOT')).toBe(true);
    expect(issues.some((i) => i.code === 'MISSING_ID')).toBe(true);

    const fixed = autoFixExTestDocument(badTex, 12);
    expect(fixed).toContain('\\shortans{12,345}');
    expect(fixed).toContain('%[T12C01B01-NB-SA-001]');
    expect(fixed).toContain('\\loigiai{');
  });

  it('evaluates expressions safely via CAS, checks equivalence, integrates, and catches duplicate options', () => {
    expect(safeEvaluateMath('\\frac{3}{2} + 0,5')).toBeCloseTo(2);
    expect(areMathExpressionsEquivalent('2\\sqrt{2}', '\\sqrt{8}')).toBe(true);
    expect(areMathExpressionsEquivalent('x^2 + 2x + 1', '(x+1)^2')).toBe(true);
    expect(integrateDefinite('3*x^2', 0, 2)).toBeCloseTo(8, 4);

    const dupMcTex = `\\begin{ex}\nChọn số đúng.\n\\choice\n{\\True $0,5$}\n{$\\frac{1}{2}$}\n{$2$}\n{$3$}\n\\end{ex}`;
    const dupAudit = verifyQuestionWithCas(parseExTestDocument(dupMcTex)[0]!);
    expect(dupAudit.status).toBe('error');
    expect(dupAudit.summary).toContain('Trùng phương án');
  });

  it('mixes exams deterministically with Mulberry32, balances A/B/C/D, and synchronizes TF \\itemch solutions', () => {
    expect(parseExamCodeSpec('101-104')).toEqual(['101', '102', '103', '104']);
    const run1 = mixExTestExam(SAMPLE_TEX, {
      seedKeyword: 'SEED-TEST',
      examCodes: ['101', '102'],
      shuffleQuestions: true,
      shuffleMcChoices: true,
      balanceAbcd: true,
      tfShuffleMode: 'all',
      groupByCv7991Parts: true,
    });
    const run2 = mixExTestExam(SAMPLE_TEX, {
      seedKeyword: 'SEED-TEST',
      examCodes: ['101', '102'],
      shuffleQuestions: true,
      shuffleMcChoices: true,
      balanceAbcd: true,
      tfShuffleMode: 'all',
      groupByCv7991Parts: true,
    });
    expect(run1[0]?.tex).toBe(run2[0]?.tex);
    expect(buildAnswerKeysCsv(run1)).toContain('Mã 101');

    // Verify TF \itemch stays aligned with shuffled TF choice letters (Ý A -> GiaiA, Ý B -> GiaiB, etc.)
    const mixedTf = parseExTestDocument(run1[0]!.tex).find((q) => q.kind === 'TF')!;
    mixedTf.choices.forEach((ch, idx) => {
      const letter = ch.text.match(/Ý ([A-D])/)?.[1];
      expect(mixedTf.solutionItems[idx]).toBe(`Giai${letter}`);
    });
  });

  it('analyzes BBT, projects 3D solids, computes GDPT 2018 grouped stats, and runs all 5 exporters', () => {
    const bbt = analyzeFunctionForBbt('x^3 - 3*x', -4, 4);
    expect(bbt.criticalPoints.map((p) => Number(p.xLabel))).toEqual([-1, 1]);
    expect(bbt.svgTable).toContain('<svg');
    expect(bbt.tkzTabLatex).toContain('\\tkzTabInit');

    const solid = render3DGeometryFigure('pyramid-quad', 30, 20);
    expect(solid.svg).toContain('<svg');
    expect(solid.tikz).toContain('\\begin{tikzpicture}');

    const stats = computeGroupedStats([
      { left: 0, right: 2, freq: 2 },
      { left: 2, right: 4, freq: 6 },
      { left: 4, right: 6, freq: 2 },
    ]);
    expect(stats.n).toBe(10);
    expect(stats.mean).toBeCloseTo(3, 4);
    expect(stats.median).toBeCloseTo(3, 4);

    expect(exportExTestToTypst(SAMPLE_TEX, 'Test')).toContain('#set page');
    expect(exportExTestToMoodleXml(SAMPLE_TEX)).toContain('<quiz>');
    expect(JSON.parse(exportExTestToTbsJson(SAMPLE_TEX)).summary.total).toBe(3);
    expect(exportExTestToWordDocHtml(SAMPLE_TEX, { title: 'De', showSolutions: false })).not.toContain('Lời giải:');
    expect(exportInteractiveSocraticHtml(SAMPLE_TEX)).toContain('Socratic');
  });

  it('picks questions via anti-clone matrix picker and runs 13 AI Skills with LCS Diff', () => {
    const pool = [
      { ...legacyBankQToUnifiedV4({ id: 'Q1', grade: 12, type: 'MC', level: 'NB', question: 'A1' }), variantGroupId: 'VG1', usageCount: 5 },
      { ...legacyBankQToUnifiedV4({ id: 'Q2', grade: 12, type: 'MC', level: 'NB', question: 'A2' }), variantGroupId: 'VG1', usageCount: 1 },
      { ...legacyBankQToUnifiedV4({ id: 'Q3', grade: 12, type: 'MC', level: 'NB', question: 'A3' }), usageCount: 0 },
    ];
    const picked = pickQuestionsByMatrix(pool, [
      { id: 'r1', grade: 12, type: 'MC', level: 'NB', chapterKeyword: '', count: 2 },
    ]);
    // Should pick Q3 (usage 0) and Q2 (usage 1), skipping Q1 because VG1 already picked!
    expect(picked.picked.map((q) => q.id)).toEqual(['Q3', 'Q2']);
    expect(MATRIX_PRESETS.thpt_12_4_6?.rows.length).toBeGreaterThan(0);

    expect(BUILTIN_13_SKILLS).toHaveLength(13);
    const casRes = runSkillOffline('math-verifier', SAMPLE_TEX);
    expect(casRes.summary).toContain('3 câu hỏi');
    const diff = computeLineDiff('a\nb', 'a\nc');
    expect(diff.some((d) => d.kind === 'del' && d.text === 'b')).toBe(true);
    expect(diff.some((d) => d.kind === 'add' && d.text === 'c')).toBe(true);
  });

  it('sanitizes inline SVG safely and tokenizes [SVG: ...] and data-URL [Hình: ...] tags', () => {
    const dirty = '<svg onclick="alert(1)"><script>evil()</script><foreignObject>x</foreignObject><circle r="5"/></svg>';
    const clean = sanitizeInlineSvg(dirty);
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('foreignObject');
    expect(clean).toContain('<circle r="5"/>');

    const tokens = tokenizeMathText('Câu hỏi [Hình: data:image/png;base64,AAAA] và [SVG: <svg><rect/></svg>]');
    expect(tokens.some((t) => t.kind === 'image' && t.ref.startsWith('data:image/'))).toBe(true);
    expect(tokens.some((t) => t.kind === 'svg' && t.markup.includes('<rect/>'))).toBe(true);
  });

  it('normalizes K11 BankQ chapters into exact 9 canonical KNTT chapters with distinct cascading lessons', () => {
    const root = path.resolve(__dirname, '..', '..', '..');
    const taxRaw = JSON.parse(fs.readFileSync(path.join(root, 'public/data/taxonomy-k1-12.json'), 'utf8')) as {
      grades: TaxonomyGrade[];
    };
    const k11Tax = taxRaw.grades.find((g) => g.grade === 11)!;
    const k11Data = JSON.parse(fs.readFileSync(path.join(root, 'public/data/bankq-k11.json'), 'utf8')) as {
      questions: UnifiedQuestion[];
    };

    const tree = buildChapterLessonTree(k11Data.questions, k11Tax);
    expect(tree.chapters).toHaveLength(9);
    const totalCounted = tree.chapters.reduce((sum, ch) => sum + ch.count, 0);
    expect(totalCounted).toBe(k11Data.questions.length);

    const ch1 = tree.chapters.find((c) => c.key === 'T11C01')!;
    expect(ch1.label).toContain('Chương 1:');
    expect(ch1.count).toBeGreaterThanOrEqual(35);
    expect(ch1.lessons.length).toBeGreaterThanOrEqual(4);
    expect(ch1.lessons[0]?.label).toContain('Bài 1:');
  });
});
