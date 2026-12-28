import { z } from 'zod';

/**
 * TBS Math Universe — Unified Question Schema v4
 * Unifies:
 *  - BankQ v3.0 14-column schema (K1–K12)
 *  - ExTest / S.Tex Studio v2 ex_test 3.3.4 LaTeX schema
 *  - MY STUDENTS TBS S01–S16 remedial skill graph
 *  - VUI HOC TOAN TBS (.tbs.json) & Primary schema
 *  - CHAM DIEM WEB CV 7991 rubric & item analysis
 */

export const QuestionTypeSchema = z.enum(['MC', 'TF', 'SA', 'ES']);
export type QuestionType = z.infer<typeof QuestionTypeSchema>;

export const CognitiveLevelSchema = z.enum(['NB', 'TH', 'VD', 'VDC']);
export type CognitiveLevel = z.infer<typeof CognitiveLevelSchema>;

export const TextbookSeriesSchema = z.enum(['KNTT', 'CTST', 'CD']);
export type TextbookSeries = z.infer<typeof TextbookSeriesSchema>;

export const MathCompetencySchema = z.enum(['TDLL', 'MHHT', 'GQVD', 'GTT', 'CCPT']);
export type MathCompetency = z.infer<typeof MathCompetencySchema>;

export const AuditStatusSchema = z.enum([
  'draft',
  'lint-ok',
  'cas-verified',
  'peer-review',
  'approved',
  'rejected',
  'needs-review',
]);
export type AuditStatus = z.infer<typeof AuditStatusSchema>;

export const DistractorMisconceptionSchema = z.object({
  optionIndex: z.number().int().min(0).max(3),
  tag: z.string().min(1).max(80),
  explanation: z.string().max(400),
});

export const QuestionPsychometricsSchema = z.object({
  attempts: z.number().int().min(0).default(0),
  pValue: z.number().min(0).max(1).nullable().default(null),
  discriminationD: z.number().min(-1).max(1).nullable().default(null),
  calibratedLevel: CognitiveLevelSchema.nullable().default(null),
  lastCalibratedAt: z.number().int().positive().nullable().default(null),
});

export const QuestionMediaRefSchema = z.object({
  kind: z.enum(['image-drive', 'image-r2', 'svg-inline', 'tikz', 'youtube']),
  ref: z.string().min(1).max(40000),
  caption: z.string().max(240).optional(),
});

export const UnifiedQuestionSchema = z.object({
  schemaVersion: z.literal('tbs-question/v4').default('tbs-question/v4'),
  id: z.string().min(1).max(80),
  contentHash: z.string().min(8).max(64),
  type: QuestionTypeSchema,
  level: CognitiveLevelSchema,
  grade: z.number().int().min(1).max(12),
  textbook: TextbookSeriesSchema.default('KNTT'),
  subject: z.string().min(1).max(60).default('Toán'),
  chapter: z.string().max(180).default(''),
  topic: z.string().max(180).default(''),
  idCode: z.string().max(40).default(''),
  stem: z.string().min(1).max(20000),
  options: z.array(z.string().max(4000)).max(6).default([]),
  answer: z.string().max(4000).default(''),
  explain: z.string().max(20000).default(''),
  rawExTest: z.string().max(40000).optional(),
  hints: z.array(z.string().max(1000)).max(5).default([]),
  skillIds: z.array(z.string().max(16)).max(8).default([]),
  competencies: z.array(MathCompetencySchema).max(5).default([]),
  misconceptions: z.array(DistractorMisconceptionSchema).max(4).default([]),
  media: z.array(QuestionMediaRefSchema).max(8).default([]),
  variantGroupId: z.string().max(64).optional(),
  tags: z.array(z.string().max(40)).max(16).default([]),
  auditStatus: AuditStatusSchema.default('draft'),
  casVerified: z.boolean().default(false),
  psychometrics: QuestionPsychometricsSchema.default({}),
  usageCount: z.number().int().min(0).default(0),
  source: z.string().max(160).default('BankQ-Hung'),
  authorUid: z.string().max(128).optional(),
  createdAt: z.number().int().positive(),
  updatedAt: z.number().int().positive(),
});

export type UnifiedQuestion = z.infer<typeof UnifiedQuestionSchema>;

export const TaxonomyLessonSchema = z.object({
  code: z.string().min(1).max(32),
  name: z.string().min(1).max(200),
  lessonNumber: z.number().int().min(0).optional(),
});

export const TaxonomyChapterSchema = z.object({
  code: z.string().min(1).max(32),
  name: z.string().min(1).max(200),
  chapterNumber: z.number().int().min(1).optional(),
  lessons: z.array(TaxonomyLessonSchema),
});

export const TaxonomyGradeSchema = z.object({
  grade: z.number().int().min(1).max(12),
  textbook: TextbookSeriesSchema.default('KNTT'),
  chapters: z.array(TaxonomyChapterSchema),
});

export type TaxonomyGrade = z.infer<typeof TaxonomyGradeSchema>;

export const BankQStaticManifestSchema = z.object({
  schema: z.literal('tbs-bankq-static-manifest/v4'),
  generatedAt: z.string(),
  totalQuestions: z.number().int().min(0),
  grades: z.record(
    z.string(),
    z.object({
      grade: z.number().int().min(1).max(12),
      count: z.number().int().min(0),
      byType: z.record(z.string(), z.number().int().min(0)),
      byLevel: z.record(z.string(), z.number().int().min(0)),
      file: z.string(),
      bytes: z.number().int().min(0),
    })
  ),
  taxonomy: z.object({
    gradesCount: z.number().int(),
    chaptersCount: z.number().int(),
    lessonsCount: z.number().int(),
    file: z.string(),
  }),
});

export type BankQStaticManifest = z.infer<typeof BankQStaticManifestSchema>;
