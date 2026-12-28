import { z } from 'zod';
import { CognitiveLevelSchema, QuestionTypeSchema } from './question';

/**
 * TBS Math Universe — Unified Exam, OMR, AI Grading & Presentation Schema v4
 * Resolves the RTDB collision between legacy ExamHub and ExTest Studio.
 */

export const TfScoringModeSchema = z.enum(['cv7991_progressive', 'linear']);
export type TfScoringMode = z.infer<typeof TfScoringModeSchema>;

export const EssayStrictnessSchema = z.enum(['lenient', 'standard', 'strict']);
export type EssayStrictness = z.infer<typeof EssayStrictnessSchema>;

export const EssayRubricStepSchema = z.object({
  id: z.string().min(1).max(40),
  questionLabel: z.string().min(1).max(60),
  description: z.string().min(1).max(300),
  maxPoints: z.number().min(0).max(10),
});
export type EssayRubricStep = z.infer<typeof EssayRubricStepSchema>;

export const ExamScoringPolicySchema = z.object({
  mcPoints: z.number().min(0).max(10).default(0.25),
  tfPoints: z.number().min(0).max(10).default(1.0),
  tfMode: TfScoringModeSchema.default('cv7991_progressive'),
  saPoints: z.number().min(0).max(10).default(0.5),
  essayMaxPoints: z.number().min(0).max(10).default(3.0),
  essayStrictness: EssayStrictnessSchema.default('standard'),
  essayRubric: z.array(EssayRubricStepSchema).max(40).default([]),
});
export type ExamScoringPolicy = z.infer<typeof ExamScoringPolicySchema>;

export const AntiCheatConfigSchema = z.object({
  shuffleQuestionsPerStudent: z.boolean().default(true),
  shuffleOptionsPerStudent: z.boolean().default(true),
  hideAnswersUntilClosed: z.boolean().default(true),
  maxTabSwitches: z.number().int().min(0).max(20).default(3),
  autoSubmitOnViolation: z.boolean().default(false),
});

export const UnifiedExamSessionSchema = z.object({
  schema: z.literal('tbs-exam-room/v4').default('tbs-exam-room/v4'),
  roomCode: z.string().min(3).max(40),
  ownerUid: z.string().min(1).max(128),
  title: z.string().min(1).max(200),
  grade: z.number().int().min(1).max(12),
  className: z.string().max(60).default(''),
  durationMinutes: z.number().int().min(1).max(240).default(45),
  examCodes: z.array(z.string().min(1).max(16)).min(1).max(50).default(['101']),
  questionIds: z.array(z.string().min(1).max(80)).min(1).max(200),
  scoringPolicy: ExamScoringPolicySchema.default({}),
  antiCheat: AntiCheatConfigSchema.default({}),
  isOpen: z.boolean().default(true),
  answersReleased: z.boolean().default(false),
  createdAt: z.number().int().positive(),
  updatedAt: z.number().int().positive(),
});
export type UnifiedExamSession = z.infer<typeof UnifiedExamSessionSchema>;

export const SubmissionItemResultSchema = z.object({
  questionId: z.string().min(1).max(80),
  type: QuestionTypeSchema,
  level: CognitiveLevelSchema,
  studentAnswer: z.string().max(4000).default(''),
  earnedPoints: z.number().min(0).max(10),
  maxPoints: z.number().min(0).max(10),
  isCorrect: z.boolean(),
});

export const ExamSubmissionSchema = z.object({
  id: z.string().min(1).max(80),
  roomCode: z.string().min(3).max(40),
  studentUid: z.string().min(1).max(128),
  studentName: z.string().min(1).max(120),
  studentClass: z.string().max(32).default(''),
  sbd: z.string().max(32).default(''),
  examCode: z.string().max(16).default('101'),
  source: z.enum(['online', 'offline-json', 'omr-cv', 'ai-vision']),
  part1Points: z.number().min(0).max(10).default(0),
  part2Points: z.number().min(0).max(10).default(0),
  part3Points: z.number().min(0).max(10).default(0),
  part4Points: z.number().min(0).max(10).default(0),
  totalPoints: z.number().min(0).max(10),
  maxPoints: z.number().min(0).max(10).default(10),
  confidence: z.number().min(0).max(1).default(1),
  reviewFlags: z.array(z.string().max(160)).max(20).default([]),
  tabSwitchCount: z.number().int().min(0).default(0),
  essayImageRefs: z.array(z.string().max(500)).max(10).default([]),
  itemResults: z.array(SubmissionItemResultSchema).max(200).default([]),
  teacherNote: z.string().max(1000).default(''),
  submittedAt: z.number().int().positive(),
});
export type ExamSubmission = z.infer<typeof ExamSubmissionSchema>;
