import { z } from 'zod';

/**
 * TBS Math Universe — Identity, RBAC, Classes & Department Workspaces v4
 * Enforces server-verified roles via Firestore /user_roles/{uid} — ZERO hardcoded passwords.
 */

export const UserRoleSchema = z.enum([
  'super_admin',
  'dept_head',
  'teacher',
  'assistant',
  'student',
  'parent',
  'community',
]);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const UnifiedUserSchema = z.object({
  uid: z.string().min(1).max(128),
  email: z.string().email().or(z.literal('')).default(''),
  displayName: z.string().min(1).max(120),
  role: UserRoleSchema,
  active: z.boolean().default(true),
  school: z.string().max(160).default('Trường TH–THCS–THPT Thanh Bình (TBS)'),
  assignedClasses: z.array(z.string().max(32)).max(50).default([]),
  createdAt: z.number().int().positive(),
  updatedAt: z.number().int().positive(),
});
export type UnifiedUser = z.infer<typeof UnifiedUserSchema>;

export const ClassStudentEntrySchema = z.object({
  id: z.string().min(1).max(80),
  sbd: z.string().max(32).default(''),
  fullName: z.string().min(1).max(120),
  uid: z.string().max(128).optional(),
  gender: z.enum(['M', 'F', 'O']).optional(),
  parentPhone: z.string().max(32).optional(),
  riskTags: z.array(z.string().max(40)).max(10).default([]),
  obstacleStage: z.number().int().min(1).max(4).default(2),
});
export type ClassStudentEntry = z.infer<typeof ClassStudentEntrySchema>;

export const UnifiedClassSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(60),
  grade: z.number().int().min(1).max(12),
  schoolYear: z.string().min(4).max(32),
  ownerUid: z.string().min(1).max(128),
  students: z.array(ClassStudentEntrySchema).max(200).default([]),
  updatedAt: z.number().int().positive(),
});
export type UnifiedClass = z.infer<typeof UnifiedClassSchema>;

export const DepartmentRoleSchema = z.enum(['owner', 'editor', 'viewer']);
export type DepartmentRole = z.infer<typeof DepartmentRoleSchema>;

export const DepartmentWorkspaceSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(120),
  school: z.string().max(160).default(''),
  ownerUid: z.string().min(1).max(128),
  ownerName: z.string().min(1).max(120),
  createdAt: z.number().int().positive(),
});
export type DepartmentWorkspace = z.infer<typeof DepartmentWorkspaceSchema>;
