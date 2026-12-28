import { autoFixExTestDocument, lintExTestDocument } from './exTestLinter';
import { parseExTestDocument, plainTextToExTest } from './exTestParser';
import { verifyQuestionWithCas } from './casVerifier';
import { analyzeFunctionForBbt } from './figuresEngine';

/**
 * TBS Math Universe — 13 Built-in AI Skills Co-Pilot + Line Diff Engine
 * Ported & unified from `tbs-stex-studio-v2` (offline deterministic + BYOK Gemini/OpenAI).
 */

export interface StexSkillDef {
  id: string;
  slash: string;
  name: string;
  badge: string;
  description: string;
  outputMode: 'chat' | 'patch';
}

export interface DiffLine {
  kind: 'same' | 'add' | 'del';
  text: string;
}

export interface SkillRunResult {
  skillId: string;
  summary: string;
  markdownReport: string;
  proposedTex?: string;
  diff?: DiffLine[];
}

export const BUILTIN_13_SKILLS: StexSkillDef[] = [
  { id: 'latex-doctor', slash: '/sua', name: 'Bác sĩ LaTeX & OMR', badge: 'Patch', description: 'Tự sửa lỗi ngoặc, dấu phẩy thập phân \\shortans, gắn ID GDPT 2018 & thêm \\loigiai.', outputMode: 'patch' },
  { id: 'math-verifier', slash: '/soat', name: 'Kiểm chứng Toán học CAS', badge: 'CAS', description: 'Quét toàn đề bằng CAS: phát hiện phương án trùng nghĩa, lệch đáp số \\shortans.', outputMode: 'chat' },
  { id: 'tikz-artist', slash: '/vehinh', name: 'Nghệ sĩ TikZ & BBT', badge: 'SVG/TikZ', description: 'Sinh mã `tkz-tab` Bảng biến thiên & đồ thị hàm số từ mô tả hàm $y=f(x)$.', outputMode: 'chat' },
  { id: 'variant-matrix', slash: '/bienthe', name: 'Sinh biến thể đẳng cấu', badge: 'Patch', description: 'Tạo câu hỏi tương đương mới bảo toàn cấu trúc & mức độ nhận thức.', outputMode: 'patch' },
  { id: 'gdpt-tagger', slash: '/id', name: 'Gắn mã ID GDPT 2018', badge: 'Patch', description: 'Tự động gắn thẻ `%[T12C01B01-...]` chuẩn cấu trúc BankQ cho mọi câu chưa có ID.', outputMode: 'patch' },
  { id: 'word-normalizer', slash: '/chuanhoa', name: 'Chuẩn hóa Word → ex_test', badge: 'Patch', description: 'Chuyển văn bản copy từ Word (`Câu 1. ... A. B. C. D.`) sang khối `\\begin{ex}`.', outputMode: 'patch' },
  { id: 'question-polish', slash: '/toiuu', name: 'Chuẩn hóa sư phạm lời giải', badge: 'Chat', description: 'Rà soát tính rõ ràng, đầy đủ điều kiện xác định & trình bày lời giải.', outputMode: 'chat' },
  { id: 'question-generator', slash: '/taocau', name: 'Sinh câu hỏi mẫu GDPT 2018', badge: 'Patch', description: 'Tạo nhanh khung câu hỏi chuẩn 4 dạng (TN, Đ/S, TLN, TL) chèn vào đề.', outputMode: 'patch' },
  { id: 'exam-architect', slash: '/thietke', name: 'Kiến trúc sư Ma trận Đề', badge: 'Chat', description: 'Phân tích tỷ lệ NB/TH/VD/VDC & điểm CV 7991 của đề đang soạn.', outputMode: 'chat' },
  { id: 'mix-omr-advisor', slash: '/kiemdinh', name: 'Cố vấn Trộn đề & OMR', badge: 'Chat', description: 'Kiểm tra tính tương thích phiếu OMR 2025, độ dài đáp số ngắn & lệnh khóa trộn.', outputMode: 'chat' },
  { id: 'vault-command-smith', slash: '/lenh', name: 'Tạo Lệnh gõ nhanh \\cmd', badge: 'Chat', description: 'Đề xuất macro LaTeX chuẩn Toán Việt Nam tiết kiệm thao tác gõ.', outputMode: 'chat' },
  { id: 'syntax-mentor', slash: '/hoi', name: 'Cố vấn cú pháp ex_test', badge: 'Chat', description: 'Giải thích nhanh các lệnh `\\choice`, `\\choiceTF`, `\\shortans`, `\\immini`.', outputMode: 'chat' },
  { id: 'ocr-to-extest', slash: '/ocr', name: 'Chuyển ảnh/PDF sang ex_test', badge: 'BYOK AI', description: 'Hướng dẫn/gọi Gemini Vision trích xuất đề thi từ ảnh chụp hoặc PDF.', outputMode: 'chat' },
];

/**
 * Simple LCS line diff between before/after strings for DiffPreviewCard.
 */
export function computeLineDiff(before: string, after: string): DiffLine[] {
  const a = before.split('\n');
  const b = after.split('\n');
  const m = a.length;
  const n = b.length;

  // Guard huge docs: fallback to compact summary diff
  if (m * n > 250_000) {
    return [
      ...a.slice(0, 20).map((text) => ({ kind: 'del' as const, text })),
      ...b.slice(0, 20).map((text) => ({ kind: 'add' as const, text })),
    ];
  }

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i]![j] = a[i] === b[j] ? 1 + dp[i + 1]![j + 1]! : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
    }
  }

  const diff: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      diff.push({ kind: 'same', text: a[i]! });
      i++;
      j++;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) {
      diff.push({ kind: 'del', text: a[i++]! });
    } else {
      diff.push({ kind: 'add', text: b[j++]! });
    }
  }
  while (i < m) diff.push({ kind: 'del', text: a[i++]! });
  while (j < n) diff.push({ kind: 'add', text: b[j++]! });
  return diff;
}

/**
 * Runs any of the 13 Skills locally (Offline Deterministic Engine — 0 API cost).
 */
export function runSkillOffline(skillId: string, currentTex: string, userPrompt = ''): SkillRunResult {
  const parsed = parseExTestDocument(currentTex);
  const issues = lintExTestDocument(currentTex);

  switch (skillId) {
    case 'latex-doctor':
    case 'gdpt-tagger': {
      const fixed = autoFixExTestDocument(currentTex, 12);
      const afterIssues = lintExTestDocument(fixed);
      return {
        skillId,
        summary: `Đã vá tự động: giảm từ ${issues.length} cảnh báo xuống ${afterIssues.length} cảnh báo.`,
        markdownReport: `Kiểm tra trước sửa: **${issues.length}** mục · Sau sửa: **${afterIssues.length}** mục.\nXem Diff bên dưới rồi bấm **Áp dụng vào Trình soạn thảo**.`,
        proposedTex: fixed,
        diff: computeLineDiff(currentTex, fixed),
      };
    }

    case 'math-verifier': {
      if (parsed.length === 0) {
        return { skillId, summary: 'Chưa có câu hỏi ex_test để kiểm chứng.', markdownReport: 'Hãy soạn hoặc nạp ít nhất 1 khối `\\begin{ex}...\\end{ex}`.' };
      }
      const rows = parsed.map((q) => {
        const audit = verifyQuestionWithCas(q);
        return `- **Câu ${q.index}** (${q.kind}): ${audit.summary} — ${audit.details.join(' ')}`;
      });
      return {
        skillId,
        summary: `Đã kiểm chứng CAS xong ${parsed.length} câu hỏi.`,
        markdownReport: rows.join('\n'),
      };
    }

    case 'tikz-artist': {
      const expr = userPrompt.trim() || 'x^3 - 3*x';
      const bbt = analyzeFunctionForBbt(expr);
      return {
        skillId,
        summary: `Đã sinh mã tkz-tab cho hàm số y = ${expr}.`,
        markdownReport: `**Mã tkz-tab Bảng biến thiên:**\n\`\`\`latex\n${bbt.tkzTabLatex}\n\`\`\`\n**Điểm tới hạn phát hiện:** ${bbt.criticalPoints.map((p) => `x=${p.xLabel} (y=${p.yLabel})`).join(', ') || 'Không có trong [-4; 4]'}.`,
      };
    }

    case 'word-normalizer': {
      const input = userPrompt.trim() || currentTex;
      const converted = plainTextToExTest(input);
      return {
        skillId,
        summary: 'Đã chuyển đổi văn bản Word/Text sang chuẩn ex_test 3.3.4.',
        markdownReport: 'Kiểm tra Diff và áp dụng trực tiếp vào khung soạn thảo.',
        proposedTex: converted,
        diff: computeLineDiff(currentTex, converted),
      };
    }

    case 'question-generator': {
      const topic = userPrompt.trim() || 'Khảo sát sự biến thiên hàm số bậc ba';
      const snippet = `\\begin{ex}%[T12C01B01-TH-MC-NEW]\n(${topic}) Cho hàm số $y = x^3 - 3x + 1$. Hàm số đồng biến trên khoảng nào dưới đây?\n\\choice\n{\\True $(-\\infty; -1)$}\n{$(-1; 1)$}\n{$(-1; +\\infty)$}\n{$(0; 2)$}\n\\loigiai{\nTa có $y' = 3x^2 - 3 > 0 \\Leftrightarrow x \\in (-\\infty; -1) \\cup (1; +\\infty)$.\n}\n\\end{ex}`;
      const proposed = currentTex.trim() ? `${currentTex.trim()}\n\n${snippet}` : snippet;
      return {
        skillId,
        summary: `Đã sinh 1 câu hỏi chuẩn GDPT 2018 về "${topic}".`,
        markdownReport: 'Xem Diff bên dưới để chèn trực tiếp vào cuối đề thi.',
        proposedTex: proposed,
        diff: computeLineDiff(currentTex, proposed),
      };
    }

    case 'exam-architect':
    case 'mix-omr-advisor': {
      const mc = parsed.filter((q) => q.kind === 'MC').length;
      const tf = parsed.filter((q) => q.kind === 'TF').length;
      const sa = parsed.filter((q) => q.kind === 'SA').length;
      const es = parsed.filter((q) => q.kind === 'ES').length;
      const estPoints = mc * 0.25 + tf * 1.0 + sa * 0.5;
      const omrWarns = issues.filter((x) => x.code.startsWith('OMR_'));
      return {
        skillId,
        summary: `Đề hiện có ${parsed.length} câu (${mc} TN · ${tf} Đ/S · ${sa} TLN · ${es} TL) ≈ ${estPoints.toFixed(2)}đ khách quan.`,
        markdownReport: [
          `- **Phần I (TN):** ${mc} câu × 0,25đ = ${(mc * 0.25).toFixed(2)}đ`,
          `- **Phần II (Đ/S):** ${tf} câu × 1,0đ = ${(tf * 1.0).toFixed(2)}đ`,
          `- **Phần III (TLN):** ${sa} câu × 0,5đ = ${(sa * 0.5).toFixed(2)}đ`,
          `- **Phần IV (Tự luận):** ${es} câu`,
          `- **Cảnh báo OMR THPT 2025:** ${omrWarns.length === 0 ? 'Đạt chuẩn 100%!' : omrWarns.map((w) => w.message).join(' | ')}`,
        ].join('\n'),
      };
    }

    default:
      return {
        skillId,
        summary: `Skill ${skillId} đã phân tích ${parsed.length} câu hỏi trong tài liệu.`,
        markdownReport:
          parsed.length > 0
            ? `Phát hiện ${parsed.length} câu hỏi và ${issues.length} lưu ý cú pháp. Thầy có thể gắn API Key Gemini (BYOK) để mở rộng sinh nội dung sâu hơn.`
            : 'Hãy mở hoặc nạp một đề `ex_test` vào Trình soạn thảo để sử dụng Skill này.',
      };
  }
}
