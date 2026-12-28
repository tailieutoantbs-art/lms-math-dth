import { describe, expect, it } from 'vitest';
import { parseExTestDocument } from '@core/authoring/exTestParser';
import {
  DEFAULT_ESSAY_RUBRIC,
  DEFAULT_SCORING_CONFIG,
  computeEssayScore,
  getTt22Rank,
  gradeObjectiveAnswers,
  isShortAnswerMatch,
  scoreTrueFalseQuestion,
  type ExamCodeAnswerKey,
  type GradedStudentRecord,
} from '@core/exam/scoringEngine';
import { computeClassAnalytics, exportScoreboardCsv } from '@core/exam/cttAnalytics';
import {
  DEFAULT_OMR_CORNERS,
  OMR_SHEET_TEMPLATES,
  bilinearMapPoint,
  buildPrintableAnswerSheetHtml,
} from '@core/exam/omrStudio';
import {
  buildAiGradingPrompt,
  gradeImageWithGeminiVision,
  parseAiGradedJsonResponse,
} from '@core/exam/aiVisionGrader';
import { generateRealQrDataUrl, stripAnswersForPublicExam } from '@core/exam/examRoomService';

describe('Phase 3 — Exam Room, CV 7991 Scoring, OMR CV, Honest AI Vision & CTT Analytics', () => {
  it('scores CV 7991 progressive True/False, Short Answer equivalence, and dynamic Essay strictness accurately', () => {
    // Official BGDDT progressive scale: 1=0.1, 2=0.25, 3=0.5, 4=1.0
    expect(scoreTrueFalseQuestion('ĐSĐS', 'ĐSĐS').points).toBe(1.0);
    expect(scoreTrueFalseQuestion('ĐSĐĐ', 'ĐSĐS').points).toBe(0.5);
    expect(scoreTrueFalseQuestion('ĐSSĐ', 'ĐSĐS').points).toBe(0.25);
    expect(scoreTrueFalseQuestion('ĐĐSĐ', 'ĐSĐS').points).toBe(0.1);
    expect(scoreTrueFalseQuestion('SĐSĐ', 'ĐSĐS').points).toBe(0);

    // Linear mode
    expect(scoreTrueFalseQuestion('ĐSĐĐ', 'ĐSĐS', 1.0, 'linear').points).toBe(0.75);

    // Short Answer equivalence
    expect(isShortAnswerMatch('12.5', '12,5')).toBe(true);
    expect(isShortAnswerMatch('1/2', '0,5')).toBe(true);
    expect(isShortAnswerMatch('3', '4')).toBe(false);

    // Dynamic Essay strictness modes
    const verdicts = ['dung', 'thieu_trinh_bay', 'sai_tinh_toan', 'sai'] as const;
    const lenient = computeEssayScore(DEFAULT_ESSAY_RUBRIC, [...verdicts], 'lenient');
    const standard = computeEssayScore(DEFAULT_ESSAY_RUBRIC, [...verdicts], 'standard');
    const strict = computeEssayScore(DEFAULT_ESSAY_RUBRIC, [...verdicts], 'strict');
    expect(lenient).toBeGreaterThan(standard);
    expect(standard).toBeGreaterThan(strict);
    expect(getTt22Rank(8.25, 10)).toBe('Giỏi');
    expect(getTt22Rank(4.5, 10)).toBe('Chưa đạt');
  });

  it('strips all answer keys & solutions from public exam packages and generates real scannable QR codes', async () => {
    const tex = `\\begin{ex}%[T12-MC-1]\nChọn số đúng.\n\\choice\n{\\True $2$}\n{$3$}\n{$4$}\n{$5$}\n\\loigiai{Bí mật lời giải}\n\\end{ex}`;
    const parsed = parseExTestDocument(tex);
    const pub = stripAnswersForPublicExam(parsed, {
      roomCode: 'TBS12-TEST',
      title: 'Thi thử 12',
      durationMinutes: 45,
      maxTabSwitches: 3,
      autoSubmitOnViolation: true,
    });
    const serialized = JSON.stringify(pub);
    expect(serialized).not.toContain('isTrue');
    expect(serialized).not.toContain('Bí mật lời giải');

    const qr = await generateRealQrDataUrl('https://tpn123-cb59c.web.app/?room=TBS12-TEST');
    expect(qr.startsWith('data:image/png;base64,')).toBe(true);
    expect(qr.length).toBeGreaterThan(200);
  });

  it('REFUSES to fabricate mock scores when Gemini Vision API key is missing and parses valid AI JSON cleanly', async () => {
    const key: ExamCodeAnswerKey = { code: '101', p1Mc: ['A', 'B'], p2Tf: ['ĐSĐS'], p3Sa: ['8'] };
    await expect(
      gradeImageWithGeminiVision({
        apiKey: '',
        base64Image: 'AAAA',
        mimeType: 'image/jpeg',
        examTitle: 'Test',
        key,
        config: DEFAULT_SCORING_CONFIG,
        className: '12A1',
      })
    ).rejects.toThrow(/Chưa nhập Gemini API Key/);

    const prompt = buildAiGradingPrompt({ examTitle: 'GK1', key, config: DEFAULT_SCORING_CONFIG, mode: 'at-skill' });
    expect(prompt).toContain('@cham-bai-anh-toan');
    expect(prompt).toContain('MÃ ĐỀ 101');

    const imported = parseAiGradedJsonResponse(
      '```json\n[{"sbd":"010","name":"Học sinh A","examCode":"101","p1":2.5,"p2":1.5,"p3":1.0,"essayVerdicts":["dung","dung","sai","sai"]}]\n```',
      DEFAULT_SCORING_CONFIG
    );
    expect(imported).toHaveLength(1);
    expect(imported[0]?.p4).toBe(1.5);
    expect(imported[0]?.total).toBe(6.5);
  });

  it('generates printable A4 OMR/CV 7991 sheets with fiducials and computes bilinear OMR coordinates', () => {
    const key: ExamCodeAnswerKey = { code: '101', p1Mc: ['A', 'B', 'C', 'D'], p2Tf: ['ĐSĐS'], p3Sa: ['8'] };
    const html = buildPrintableAnswerSheetHtml({
      template: OMR_SHEET_TEMPLATES[0]!,
      schoolName: 'TBS',
      examTitle: 'Kiểm tra 45p',
      examCode: '101',
      durationMinutes: 45,
      teacherKeyMode: true,
      includeFiducials: true,
      answerKey: key,
    });
    expect(html).toContain('MÃ ĐỀ: 101');
    expect(html).toContain('PHIẾU ĐÁP ÁN GIÁO VIÊN');
    expect(html).toContain('PHẦN IV. TỰ LUẬN');

    const center = bilinearMapPoint(DEFAULT_OMR_CORNERS, 0.5, 0.5, 800, 1000);
    expect(center.x).toBeCloseTo(400, 1);
    expect(center.y).toBeCloseTo(500, 1);

    const obj = gradeObjectiveAnswers({
      mcAnswers: { 1: 'A', 2: 'B', 3: 'A', 4: 'D' },
      tfAnswers: { 1: 'ĐSĐS' },
      saAnswers: { 1: '8' },
      key,
      config: DEFAULT_SCORING_CONFIG,
    });
    expect(obj.p1).toBe(0.75);
    expect(obj.wrongP1).toEqual([3]);
    expect(obj.p2).toBe(1.0);
    expect(obj.p3).toBe(0.5);
  });

  it('computes CTT item analysis (p-value, discrimination D), quartiles, exam-code fairness, and CSV export', () => {
    const students: GradedStudentRecord[] = [
      { id: '1', sbd: '001', name: 'HS Giỏi', className: '12A1', examCode: '101', status: 'graded', source: 'online', p1: 3, p2: 2, p3: 2, p4: 2.5, total: 9.5, maxPoints: 10, confidence: 1, flags: [], wrongP1: [], wrongP2: [], wrongP3: [], essayVerdicts: [], tabSwitchCount: 0, note: '', submittedAt: 1 },
      { id: '2', sbd: '002', name: 'HS Khá', className: '12A1', examCode: '101', status: 'graded', source: 'online', p1: 2.5, p2: 1.5, p3: 1.5, p4: 2, total: 7.5, maxPoints: 10, confidence: 1, flags: [], wrongP1: [2], wrongP2: ['1b'], wrongP3: [], essayVerdicts: [], tabSwitchCount: 0, note: '', submittedAt: 1 },
      { id: '3', sbd: '003', name: 'HS Đạt', className: '12A1', examCode: '102', status: 'graded', source: 'online', p1: 2, p2: 1, p3: 1, p4: 1.5, total: 5.5, maxPoints: 10, confidence: 1, flags: [], wrongP1: [1, 2], wrongP2: ['1b'], wrongP3: [1], essayVerdicts: [], tabSwitchCount: 0, note: '', submittedAt: 1 },
      { id: '4', sbd: '004', name: 'HS Yếu', className: '12A1', examCode: '102', status: 'graded', source: 'online', p1: 1, p2: 0.5, p3: 0.5, p4: 1, total: 3.0, maxPoints: 10, confidence: 1, flags: [], wrongP1: [1, 2, 3], wrongP2: ['1a', '1b'], wrongP3: [1, 2], essayVerdicts: [], tabSwitchCount: 0, note: '', submittedAt: 1 },
    ];

    const analytics = computeClassAnalytics(students, { p1: 3, p2: 2, p3: 2, p4: 3 }, { mc: 3, tf: 1, sa: 2 });
    expect(analytics.gradedCount).toBe(4);
    expect(analytics.mean).toBeCloseTo(6.38, 1);
    expect(analytics.passRatePct).toBe(75);
    expect(analytics.codeComparisons).toHaveLength(2);
    expect(analytics.codeComparisons.some((c) => c.anomaly)).toBe(true); // 101 avg 8.5 vs 102 avg 4.25
    expect(analytics.remedialStudents.map((s) => s.id)).toEqual(['4']);

    const item1 = analytics.itemMetrics.find((m) => m.itemKey === 'P1-C1')!;
    expect(item1.pValue).toBe(0.5);
    expect(item1.discriminationD).toBe(1); // upper got right, lower got wrong

    const csv = exportScoreboardCsv(students);
    expect(csv).toContain('HS Giỏi');
    expect(csv).toContain('Xếp loại TT22');
  });
});
