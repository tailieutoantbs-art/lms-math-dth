import { describe, expect, it } from 'vitest';
import {
  ExamSubmissionSchema,
  Student360ProfileSchema,
  UnifiedExamSessionSchema,
  UnifiedQuestionSchema,
  UnifiedUserSchema,
} from '@core/schemas';
import {
  inferRemedialSkillIds,
  legacyBankQToUnifiedV4,
  unifiedV4ToExTest,
} from '@core/adapters/legacyMigration';
import {
  buildYouTubeNoCookieEmbedUrl,
  computeCanonicalQuestionHash,
  extractGoogleDriveFileId,
  resolveMathImageUrls,
} from '@core/storage/storageArchitecture';

describe('Phase 0 — Unified Schema v4 & Adapters', () => {
  it('converts a legacy BankQ v3 row to validated UnifiedQuestion v4 and exports clean ex_test LaTeX', () => {
    const q = legacyBankQToUnifiedV4(
      {
        id: 'T10C03B01-TH-MC-012',
        type: 'MC',
        level: 'TH',
        grade: 10,
        chapter: 'Chương 3: Hàm số bậc hai và đồ thị',
        topic: 'Bài 1: Hàm số bậc hai — Parabol',
        question: 'Tìm tọa độ đỉnh của parabol $y = x^2 - 4x + 3$.',
        options: ['$I(2; -1)$', '$I(-2; 15)$', '$I(2; 1)$', '$I(4; 3)$'],
        answer: 'A',
        explain: 'Hoành độ đỉnh $x_I = -\\frac{b}{2a} = 2$, tung độ $y_I = -1$.',
      },
      1760000000000
    );

    expect(UnifiedQuestionSchema.safeParse(q).success).toBe(true);
    expect(q.schemaVersion).toBe('tbs-question/v4');
    expect(q.skillIds).toContain('S16');
    expect(q.contentHash).toHaveLength(16);

    const tex = unifiedV4ToExTest(q);
    expect(tex).toContain('\\begin{ex}%[T10C03B01]');
    expect(tex).toContain('\\choice');
    expect(tex).toContain('{\\True $I(2; -1)$}');
    expect(tex).toContain('\\loigiai{');
    expect(tex).toContain('\\end{ex}');
  });

  it('produces identical canonical hashes regardless of whitespace or sizing macros', () => {
    const h1 = computeCanonicalQuestionHash('Tính $\\dfrac{1}{2} + \\left(x\\right)$', ['$1$', '$2$']);
    const h2 = computeCanonicalQuestionHash('  Tính  $\\frac{1}{2} + (x)$ ', ['$1$', '$2$']);
    const h3 = computeCanonicalQuestionHash('Tính $  \\tfrac{1}{2}   +  (x) $', ['$1$', '$2$']);
    expect(h1).toBe(h2);
    expect(h2).toBe(h3);
  });

  it('exports TF and SA questions cleanly to ex_test', () => {
    const tf = legacyBankQToUnifiedV4({
      id: 'T12C01B01-VD-TF-001',
      type: 'TF',
      level: 'VD',
      grade: 12,
      question: 'Cho hàm số $y = x^3 - 3x$. Xét tính đúng sai:',
      options: ['Đạo hàm $y\'=3x^2-3$', 'Hàm số nghịch biến trên $\\mathbb{R}$', 'Cực đại tại $x=-1$', 'Giá trị cực tiểu là $2$'],
      answer: 'Đ-S-Đ-S',
    });
    const texTf = unifiedV4ToExTest(tf);
    expect(texTf).toContain('\\choiceTF');
    expect(texTf).toContain("{\\True Đạo hàm $y'=3x^2-3$}");
    expect(texTf).toContain('{Hàm số nghịch biến trên $\\mathbb{R}$}');
    expect(texTf).toContain('{\\True Cực đại tại $x=-1$}');

    const sa = legacyBankQToUnifiedV4({
      id: 'T12C02B01-TH-SA-003',
      type: 'SA',
      level: 'TH',
      grade: 12,
      question: 'Tính tích phân $\\int_0^2 x\\,dx$.',
      answer: '2',
    });
    expect(unifiedV4ToExTest(sa)).toContain('\\shortans{2}');
  });

  it('validates UnifiedUser, UnifiedExamSession, ExamSubmission, and Student360Profile schemas', () => {
    const now = Date.now();
    expect(
      UnifiedUserSchema.safeParse({
        uid: 'uid_gv_01',
        email: 'gv.toan@tbs.edu.vn',
        displayName: 'Thầy Nguyễn Văn A',
        role: 'teacher',
        assignedClasses: ['12A1', '12A2'],
        createdAt: now,
        updatedAt: now,
      }).success
    ).toBe(true);

    expect(
      UnifiedExamSessionSchema.safeParse({
        roomCode: 'KT12A1-GK1',
        ownerUid: 'uid_gv_01',
        title: 'Kiểm tra giữa kì 1 Toán 12',
        grade: 12,
        questionIds: ['T12C01B01-NB-MC-001'],
        createdAt: now,
        updatedAt: now,
      }).success
    ).toBe(true);

    expect(
      ExamSubmissionSchema.safeParse({
        id: 'sub_001',
        roomCode: 'KT12A1-GK1',
        studentUid: 'uid_hs_01',
        studentName: 'Trần Minh B',
        studentClass: '12A1',
        source: 'online',
        totalPoints: 8.75,
        submittedAt: now,
      }).success
    ).toBe(true);

    expect(
      Student360ProfileSchema.safeParse({
        uid: 'uid_hs_01',
        fullName: 'Trần Minh B',
        className: '12A1',
        grade: 12,
        xp: 1250,
        level: 7,
        streakDays: 5,
        errorNotebook: [
          {
            questionId: 'T12C01B01-VD-MC-009',
            skillId: 'S16',
            source: 'exam',
            nextReviewAt: now + 86400_000,
            lastReviewedAt: now,
          },
        ],
        updatedAt: now,
      }).success
    ).toBe(true);
  });

  it('resolves Cloudflare R2 + 3-tier Google Drive image fallback and YouTube nocookie URLs', () => {
    const driveId = '1SF1FZAyt_QvRbIgljgNKOV6dckjHzEzm';
    expect(extractGoogleDriveFileId(`https://drive.google.com/file/d/${driveId}/view?usp=sharing`)).toBe(driveId);

    const urls = resolveMathImageUrls(driveId, {
      r2PublicBaseUrl: 'https://cdn.tbsmath.org/bankq/',
      preferR2OverDrive: true,
    });
    expect(urls[0]).toBe(`https://cdn.tbsmath.org/bankq/${driveId}.webp`);
    expect(urls[1]).toBe(`https://cdn.tbsmath.org/bankq/${driveId}.png`);
    expect(urls[2]).toContain(`lh3.googleusercontent.com/d/${driveId}`);
    expect(urls).toHaveLength(5);

    expect(buildYouTubeNoCookieEmbedUrl('https://youtu.be/dQw4w9WgXcQ')).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1'
    );
    expect(inferRemedialSkillIds('Hệ phương trình bậc nhất hai ẩn')).toContain('S09');
  });
});
