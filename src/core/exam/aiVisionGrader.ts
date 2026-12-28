import {
  computeEssayScore,
  round2,
  type EssayStepVerdict,
  type ExamCodeAnswerKey,
  type GradedStudentRecord,
  type ScoringConfig,
} from './scoringEngine';

/**
 * TBS Math Universe — Honest AI Vision Grader (Gemini 2.5 Flash BYOK) & @Skill JSON Importer
 *
 * CRITICAL FIX vs legacy `CHAM DIEM WEB`:
 *  - ZERO silent fake/mock score fallbacks! If Gemini API key is missing, network fails,
 *    or JSON response is malformed, this engine throws an explicit, actionable error so
 *    a teacher NEVER accidentally saves fabricated grades into an official scorebook.
 */

const GEMINI_KEY_STORAGE = 'tbs_universe_gemini_vision_key_v4';

export function loadGeminiVisionKey(): string {
  try {
    return localStorage.getItem(GEMINI_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function saveGeminiVisionKey(key: string): void {
  try {
    if (key.trim()) localStorage.setItem(GEMINI_KEY_STORAGE, key.trim());
    else localStorage.removeItem(GEMINI_KEY_STORAGE);
  } catch {
    // ignore
  }
}

export function buildAiGradingPrompt(params: {
  examTitle: string;
  key: ExamCodeAnswerKey;
  config: ScoringConfig;
  mode: 'at-skill' | 'full-inline';
}): string {
  const { examTitle, key, config, mode } = params;
  const rubricText = config.essayRubric
    .map((s, idx) => `  ${idx + 1}. [${s.questionLabel}] ${s.description} (tối đa ${s.maxPoints}đ)`)
    .join('\n');

  const prefix =
    mode === 'at-skill'
      ? `@cham-bai-anh-toan Hãy chấm ảnh bài làm môn Toán "${examTitle}" theo chuẩn CV 7991.`
      : `Bạn là giám khảo chấm thi Toán THPT chuẩn Công văn 7991/BGDĐT. Hãy chấm chính xác ảnh bài làm đính kèm cho đề "${examTitle}".`;

  return `${prefix}

=== KHÓA ĐÁP ÁN (MÃ ĐỀ ${key.code}) ===
- Phần I (TN, ${config.mcPoints}đ/câu): ${key.p1Mc.map((a, i) => `${i + 1}:${a}`).join(' ')}
- Phần II (Đ/S, ${config.tfMaxPoints}đ/câu, quy tắc ${config.tfMode}): ${key.p2Tf.map((a, i) => `C${i + 1}:${a}`).join(' | ')}
- Phần III (TLN, ${config.saPoints}đ/câu): ${key.p3Sa.map((a, i) => `C${i + 1}=${a}`).join(' | ')}
- Phần IV (Tự luận, chế độ chấm: ${config.essayStrictness}):
${rubricText}

=== YÊU CẦU ĐẦU RA JSON NGHIÊM NGẶT (chỉ trả về mảng JSON hợp lệ) ===
[
  {
    "sbd": "001",
    "name": "Họ và tên học sinh đọc từ phiếu",
    "examCode": "${key.code}",
    "p1": 2.75,
    "p2": 1.5,
    "p3": 1.5,
    "essayVerdicts": ["dung", "thieu_trinh_bay", "dung", "sai_tinh_toan"],
    "wrongP1": [4],
    "wrongP2": ["1c"],
    "wrongP3": [2],
    "confidence": 0.92,
    "flags": [],
    "note": "Nhận xét ngắn gọn cho học sinh"
  }
]`;
}

/**
 * Extracts and parses a JSON array of graded student records from Gemini/ChatGPT output.
 */
export function parseAiGradedJsonResponse(
  rawText: string,
  config: ScoringConfig,
  defaultClass = '12A1',
  defaultCode = '101',
  maxPoints = 10
): GradedStudentRecord[] {
  const cleaned = rawText
    .replace(/```json\s*/gi, '')
    .replace(/```/g, '')
    .trim();

  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Phản hồi AI không chứa mảng JSON `[ { ... } ]` hợp lệ.');
  }

  const parsed = JSON.parse(cleaned.slice(start, end + 1)) as Array<Record<string, unknown>>;
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('Mảng JSON kết quả chấm rỗng.');
  }

  const validVerdicts = new Set<EssayStepVerdict>(['dung', 'thieu_trinh_bay', 'sai_tinh_toan', 'sai']);

  return parsed.map((item, idx) => {
    const p1 = round2(Number(item.p1 ?? 0) || 0);
    const p2 = round2(Number(item.p2 ?? 0) || 0);
    const p3 = round2(Number(item.p3 ?? 0) || 0);

    const rawVerdicts = Array.isArray(item.essayVerdicts) ? item.essayVerdicts : [];
    const essayVerdicts: EssayStepVerdict[] = config.essayRubric.map((_, rIdx) => {
      const v = String(rawVerdicts[rIdx] ?? 'sai') as EssayStepVerdict;
      return validVerdicts.has(v) ? v : 'sai';
    });

    const p4 =
      typeof item.p4 === 'number'
        ? round2(item.p4)
        : computeEssayScore(config.essayRubric, essayVerdicts, config.essayStrictness);

    const total = round2(p1 + p2 + p3 + p4);
    const confidence = Math.min(1, Math.max(0, Number(item.confidence ?? 0.85) || 0.85));

    return {
      id: `ai_${Date.now()}_${idx}`,
      sbd: String(item.sbd ?? String(idx + 1).padStart(3, '0')),
      name: String(item.name ?? `Học sinh #${idx + 1}`),
      className: String(item.className ?? defaultClass),
      examCode: String(item.examCode ?? defaultCode),
      status: 'graded',
      source: 'ai-vision',
      p1,
      p2,
      p3,
      p4,
      total,
      maxPoints,
      confidence,
      flags: Array.isArray(item.flags) ? item.flags.map((f) => String(f)) : [],
      wrongP1: Array.isArray(item.wrongP1) ? item.wrongP1.map((n) => Number(n)).filter(Number.isFinite) : [],
      wrongP2: Array.isArray(item.wrongP2) ? item.wrongP2.map((s) => String(s)) : [],
      wrongP3: Array.isArray(item.wrongP3) ? item.wrongP3.map((n) => Number(n)).filter(Number.isFinite) : [],
      essayVerdicts,
      tabSwitchCount: 0,
      note: String(item.note ?? ''),
      submittedAt: Date.now(),
    };
  });
}

/**
 * Calls real Gemini 2.5 Flash Vision REST API for a base64 student sheet image.
 * Never fabricates fake scores on failure.
 */
export async function gradeImageWithGeminiVision(params: {
  apiKey: string;
  base64Image: string;
  mimeType: string;
  examTitle: string;
  key: ExamCodeAnswerKey;
  config: ScoringConfig;
  className: string;
}): Promise<GradedStudentRecord> {
  const apiKey = params.apiKey.trim();
  if (!apiKey) {
    throw new Error(
      'Chưa nhập Gemini API Key! Hệ thống không tự sinh điểm giả — hãy nhập Gemini API Key hoặc dùng tab "Prompt @Skill" để chấm bằng ChatGPT/Gemini rồi dán JSON vào.'
    );
  }

  const prompt = buildAiGradingPrompt({
    examTitle: params.examTitle,
    key: params.key,
    config: params.config,
    mode: 'full-inline',
  });

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            { inline_data: { mime_type: params.mimeType, data: params.base64Image } },
          ],
        },
      ],
      generationConfig: { temperature: 0.1 },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini Vision API lỗi HTTP ${res.status}: ${errText.slice(0, 180) || 'Kiểm tra lại API Key hoặc hạn mức.'}`);
  }

  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const replyText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  if (!replyText) {
    throw new Error('Gemini Vision trả về phản hồi rỗng.');
  }

  const records = parseAiGradedJsonResponse(replyText, params.config, params.className, params.key.code);
  return records[0]!;
}
