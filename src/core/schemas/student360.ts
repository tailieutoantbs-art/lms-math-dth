import { z } from 'zod';

/**
 * TBS Math Universe — Student 360°, FSRS Error Notebook, RPG Cloud Save & Media/Community Schemas v4
 */

export const MasteryLevelSchema = z.enum(['gap', 'shaky', 'solid', 'mastered']);
export type MasteryLevel = z.infer<typeof MasteryLevelSchema>;

export const FsrsCardSchema = z.object({
  questionId: z.string().min(1).max(80),
  skillId: z.string().max(32).default(''),
  source: z.enum(['exam', 'omr', 'drill', 'game3d']),
  stabilityDays: z.number().min(0.1).default(1),
  difficulty: z.number().min(1).max(10).default(5),
  streak: z.number().int().min(0).default(0),
  targetStreak: z.number().int().min(1).max(5).default(2),
  lapses: z.number().int().min(0).default(0),
  nextReviewAt: z.number().int().positive(),
  lastReviewedAt: z.number().int().positive(),
  mastered: z.boolean().default(false),
});
export type FsrsCard = z.infer<typeof FsrsCardSchema>;

export const RpgWorldProgressSchema = z.object({
  worldId: z.string().min(1).max(32),
  heroGender: z.enum(['male', 'female']).default('male'),
  heroName: z.string().max(40).default('Chiến binh TBS'),
  evolutionTier: z.number().int().min(1).max(4).default(1),
  unlockedChapters: z.array(z.string().max(32)).max(30).default([]),
  starsByStage: z.record(z.string(), z.number().int().min(0).max(3)).default({}),
});

export const Student360ProfileSchema = z.object({
  uid: z.string().min(1).max(128),
  fullName: z.string().min(1).max(120),
  className: z.string().max(32).default(''),
  grade: z.number().int().min(1).max(12),
  obstacleStage: z.number().int().min(1).max(4).default(2),
  xp: z.number().int().min(0).default(0),
  level: z.number().int().min(1).max(999).default(1),
  stars: z.number().int().min(0).default(0),
  streakDays: z.number().int().min(0).default(0),
  streakFreezes: z.number().int().min(0).max(10).default(1),
  microWins: z.number().int().min(0).default(0),
  badges: z.array(z.string().max(48)).max(100).default([]),
  skillMastery: z.record(z.string(), MasteryLevelSchema).default({}),
  errorNotebook: z.array(FsrsCardSchema).max(500).default([]),
  rpgWorlds: z.record(z.string(), RpgWorldProgressSchema).default({}),
  updatedAt: z.number().int().positive(),
});
export type Student360Profile = z.infer<typeof Student360ProfileSchema>;

export const CommunityResourceTypeSchema = z.enum([
  'exam',
  'topic-doc',
  'tikz-figure',
  'campaign-3d',
  'video-script',
  'ai-skill',
]);

export const CommunityLibraryItemSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().min(3).max(200),
  description: z.string().max(1500).default(''),
  resourceType: CommunityResourceTypeSchema,
  grade: z.number().int().min(1).max(12),
  textbook: z.enum(['KNTT', 'CTST', 'CD']).default('KNTT'),
  chapter: z.string().max(160).default(''),
  tags: z.array(z.string().max(40)).max(12).default([]),
  authorUid: z.string().min(1).max(128),
  authorName: z.string().min(1).max(120),
  status: z.enum(['draft', 'pending-review', 'published', 'archived']).default('draft'),
  casVerified: z.boolean().default(false),
  ratingAvg: z.number().min(0).max(5).default(0),
  ratingCount: z.number().int().min(0).default(0),
  cloneCount: z.number().int().min(0).default(0),
  payloadRef: z.string().max(500),
  createdAt: z.number().int().positive(),
  updatedAt: z.number().int().positive(),
});
export type CommunityLibraryItem = z.infer<typeof CommunityLibraryItemSchema>;
