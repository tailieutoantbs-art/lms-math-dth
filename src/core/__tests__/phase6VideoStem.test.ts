import { describe, expect, it } from 'vitest';
import { legacyBankQToUnifiedV4 } from '@core/adapters/legacyMigration';
import {
  EDIT_CODE_TEMPLATES,
  SAMPLE_LMS_MARKDOWN,
  analyzeMathLines,
  applyDthCutPatchToProject,
  buildProjectFromLmsSlides,
  buildVideoProjectFromExamTex,
  buildVideoProjectFromQuestion,
  compileDthCutEditToProject,
  evaluateMathExpr,
  exportProjectToDthCutContext,
  findApproximateRoots,
  findFunctionIntersections,
  latexToCanvasDisplay,
  parseLmsContent,
  parseVietnameseGeometry,
  resolveBoard10Points,
  validateEditCode,
} from '@core/video/stemSubEngines';
import {
  DEFAULT_TRANSFORM,
  createHistoryState,
  createStarterVideoProject,
  pushProjectHistory,
  redoProjectHistory,
  undoProjectHistory,
} from '@core/video/videoTypes';
import {
  VOICE_PROFILE_LIST,
  computeClipGainAtTime,
  generateWaveformPeaks,
  isVoiceActiveAt,
  mathTextToVietnameseSpeech,
} from '@core/video/voiceAndExportEngine';

describe('Phase 6 — Phân khu 5: Xưởng Video Bài giảng STEM (DTHCut Studio v3)', () => {
  it('analyzes Math Diff manual [[...]] highlights, auto-diff, and LaTeX display', () => {
    const manual = analyzeMathLines(['y = [[(x - 2)^2]] - 1'], false);
    expect(manual[0]?.hasHighlight).toBe(true);
    expect(manual[0]?.cleanLatex).toBe('y = (x - 2)^2 - 1');
    expect(manual[0]?.segments.find((s) => s.highlighted)?.text).toBe('(x - 2)^2');

    const auto = analyzeMathLines(['y = x^2 - 4x + 3', 'y = (x - 2)^2 - 1'], true);
    expect(auto[0]?.hasHighlight).toBe(false);
    expect(auto[1]?.hasHighlight).toBe(true);

    expect(latexToCanvasDisplay('\\dfrac{1}{2} + \\sqrt{x^2} \\Rightarrow \\Delta')).toContain('√');
  });

  it('parses Vietnamese geometry prompts and safely evaluates parametric graphs with a', () => {
    const geo = parseVietnameseGeometry(
      'Cho tam giác ABC, M là trung điểm BC, AH vuông góc BC. Nối A với M. Vẽ đường tròn tâm A bán kính AB.'
    );
    expect(geo.elements.some((e) => e.kind === 'polygon')).toBe(true);
    expect(geo.elements.some((e) => e.kind === 'right-angle')).toBe(true);
    expect(geo.elements.some((e) => e.kind === 'circle')).toBe(true);
    expect(geo.stepNotes.length).toBeGreaterThanOrEqual(4);

    expect(evaluateMathExpr('a*x^2 - 2', 2, 1)).toBeCloseTo(2);
    expect(Number.isNaN(evaluateMathExpr('window.alert(1)', 1, 1))).toBe(true);

    const roots = findApproximateRoots('(x - 2)^2 - 1', 1, -4, 6);
    expect(roots.length).toBe(2);
    const hits = findFunctionIntersections('x^2', 'x + 2', 1, -4, 4);
    expect(hits.length).toBe(2);
  });

  it('resolves Board10 animated paths, derived mid/foot points, and supports Edit Code + Patch/1', () => {
    const pts = resolveBoard10Points(
      [
        { id: 'A', type: 'point', path: [[0, 200, 100], [4, 400, 100]] },
        { id: 'B', type: 'point', p: [100, 300] },
        { id: 'C', type: 'point', p: [500, 300] },
        { id: 'M', type: 'mid', refs: ['B', 'C'] },
        { id: 'H', type: 'foot', refs: ['A', 'B', 'C'] },
      ],
      2
    );
    expect(pts.get('A')?.x).toBeCloseTo(300, 1);
    expect(pts.get('M')).toEqual({ x: 300, y: 300 });
    expect(pts.get('H')?.x).toBeCloseTo(300, 1);
    expect(pts.get('H')?.y).toBeCloseTo(300, 1);

    const val = validateEditCode(JSON.stringify(EDIT_CODE_TEMPLATES[0]!.spec));
    expect(val.valid).toBe(true);
    const proj = compileDthCutEditToProject(val.parsed!);
    expect(proj.tracks).toHaveLength(5);
    expect(exportProjectToDthCutContext(proj)).toContain('DTHCut.Context/1');

    const patched = applyDthCutPatchToProject(
      proj,
      JSON.stringify({ schema: 'DTHCut.Patch/1', ops: [{ op: 'set_title', title: 'Patched Title' }] })
    );
    expect(patched.name).toBe('Patched Title');
  });

  it('imports LMS Markdown/HTML slides and builds 1-click narrated videos from BankQ & ExTest exams', () => {
    const mdSlides = parseLmsContent(SAMPLE_LMS_MARKDOWN);
    expect(mdSlides).toHaveLength(3);
    const lmsProj = buildProjectFromLmsSlides(mdSlides);
    expect(lmsProj.clips.some((c) => c.kind === 'voice')).toBe(true);

    const htmlSlides = parseLmsContent('<section><h2>Bài 1</h2><p>$$a^2+b^2=c^2$$</p><aside>Lời giảng</aside></section>');
    expect(htmlSlides[0]?.title).toBe('Bài 1');
    expect(htmlSlides[0]?.latexLines).toEqual(['a^2+b^2=c^2']);

    const sampleQ = legacyBankQToUnifiedV4({
      id: 'T12C01B01-NB-MC-001',
      grade: 12,
      type: 'MC',
      level: 'NB',
      question: 'Tìm số cực trị của $y = x^3 - 3x$.',
      options: ['2', '1', '0', '3'],
      answer: 'A',
      explain: 'Ta có $y\' = 3x^2 - 3 = 0 \\Leftrightarrow x = \\pm 1$. Vậy có 2 cực trị.',
    });
    const qVideo = buildVideoProjectFromQuestion(sampleQ);
    expect(qVideo.clips.some((c) => c.kind === 'math')).toBe(true);
    expect(qVideo.clips.some((c) => c.kind === 'voice')).toBe(true);

    const examVideo = buildVideoProjectFromExamTex(
      'De_Test',
      '\\begin{ex}\nTính $1+1$.\n\\shortans{2}\n\\loigiai{Bằng 2.}\n\\end{ex}'
    );
    expect(examVideo.clips.length).toBeGreaterThanOrEqual(4);
  });

  it('supports Voice Studio Miền Tây, Auto-Ducking, FadeIn/FadeOut, Waveform peaks & 40-step Undo/Redo', () => {
    expect(VOICE_PROFILE_LIST).toHaveLength(4);
    const spoken = mathTextToVietnameseSpeech("Giải pt $x^2 - 1 = 0$ đc $x = \\pm 1$", true);
    expect(spoken).toContain('phương trình');
    expect(spoken).toContain('được');
    expect(spoken).toContain('bình phương');

    const starter = createStarterVideoProject();
    expect(isVoiceActiveAt(starter, 2.0)).toBe(true);
    expect(isVoiceActiveAt(starter, 12.0)).toBe(false);

    const bgmClip = {
      id: 'bgm',
      trackId: 'track-audio',
      kind: 'audio' as const,
      name: 'BGM',
      startSec: 0,
      durationSec: 10,
      transition: 'none' as const,
      transform: { ...DEFAULT_TRANSFORM },
      volume: 1,
      fadeInSec: 2,
      fadeOutSec: 2,
    };
    expect(computeClipGainAtTime(bgmClip, 1, 1)).toBeCloseTo(0.5, 2);
    expect(computeClipGainAtTime(bgmClip, 5, 0.24)).toBeCloseTo(0.24, 2);
    expect(computeClipGainAtTime(bgmClip, 9, 1)).toBeCloseTo(0.5, 2);

    const peaks = generateWaveformPeaks(new Float32Array([0, 0.5, -0.8, 0.2, 0.9, -0.1, 0.4, 0.3]), 4);
    expect(peaks).toHaveLength(4);
    expect(peaks[1]).toBeCloseTo(0.8, 2);

    let hist = createHistoryState(starter);
    hist = pushProjectHistory(hist, { ...starter, name: 'V2' });
    hist = pushProjectHistory(hist, { ...hist.present, name: 'V3' });
    expect(hist.present.name).toBe('V3');
    hist = undoProjectHistory(hist);
    expect(hist.present.name).toBe('V2');
    hist = redoProjectHistory(hist);
    expect(hist.present.name).toBe('V3');
  });
});
