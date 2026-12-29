import type { UserRole } from '@core/schemas';

export interface RolePermissions {
  canAccessAdmin: boolean;
  canManageRoles: boolean;
  canManageBank: boolean;
  canApproveBankReview: boolean;
  canManageExams: boolean;
  canManageClasses: boolean;
  canCreateVideo: boolean;
  canPublishCommunity: boolean;
  canConfigureStorage: boolean;
}

export const SELF_REGISTER_ROLES: ReadonlyArray<UserRole> = ['student', 'parent', 'community'];

export const ROLE_META: Record<
  UserRole,
  { label: string; shortLabel: string; color: string; description: string }
> = {
  super_admin: {
    label: 'Quản trị hệ thống (Super Admin)',
    shortLabel: 'Super Admin',
    color: '#ef4444',
    description: 'Toàn quyền quản trị hệ thống, phân quyền Tổ Toán, cấu hình lưu trữ & bảo mật.',
  },
  dept_head: {
    label: 'Tổ trưởng Chuyên môn',
    shortLabel: 'Tổ trưởng',
    color: '#f59e0b',
    description: 'Duyệt ngân hàng chung, giám sát báo cáo tháng toàn tổ, duyệt học liệu cộng đồng.',
  },
  teacher: {
    label: 'Giáo viên Bộ môn',
    shortLabel: 'Giáo viên',
    color: '#2563eb',
    description: 'Soạn đề, quản lý lớp được phân công, chấm OMR/AI, dựng video STEM & Game Show.',
  },
  assistant: {
    label: 'Trợ giảng',
    shortLabel: 'Trợ giảng',
    color: '#0ea5e9',
    description: 'Hỗ trợ biên soạn thẻ vá gốc, theo dõi lớp được giao, không đổi cấu hình hệ thống.',
  },
  student: {
    label: 'Học sinh',
    shortLabel: 'Học sinh',
    color: '#10b981',
    description: 'Làm bài thi, học 3 chặng vá gốc, Sổ tay FSRS, chinh phục Vũ trụ Game 3D & Hỏi-Đáp.',
  },
  parent: {
    label: 'Phụ huynh',
    shortLabel: 'Phụ huynh',
    color: '#8b5cf6',
    description: 'Theo dõi biểu đồ tiến bộ, cảnh báo lỗ hổng kiến thức và lịch học của con.',
  },
  community: {
    label: 'Thành viên Cộng đồng',
    shortLabel: 'Cộng đồng',
    color: '#14b8a6',
    description: 'Khám phá Thư viện Học liệu Mở, tham gia Diễn đàn Hỏi-Đáp & Kỳ thi thử Mùa giải.',
  },
};

/**
 * Computes effective permissions from role + active flag.
 * Locked accounts (`active === false`) immediately lose all privileged capabilities.
 */
export function getPermissionsForRole(role: UserRole, active = true): RolePermissions {
  if (!active) {
    return {
      canAccessAdmin: false,
      canManageRoles: false,
      canManageBank: false,
      canApproveBankReview: false,
      canManageExams: false,
      canManageClasses: false,
      canCreateVideo: false,
      canPublishCommunity: false,
      canConfigureStorage: false,
    };
  }

  switch (role) {
    case 'super_admin':
      return {
        canAccessAdmin: true,
        canManageRoles: true,
        canManageBank: true,
        canApproveBankReview: true,
        canManageExams: true,
        canManageClasses: true,
        canCreateVideo: true,
        canPublishCommunity: true,
        canConfigureStorage: true,
      };
    case 'dept_head':
      return {
        canAccessAdmin: true,
        canManageRoles: false,
        canManageBank: true,
        canApproveBankReview: true,
        canManageExams: true,
        canManageClasses: true,
        canCreateVideo: true,
        canPublishCommunity: true,
        canConfigureStorage: true,
      };
    case 'teacher':
      return {
        canAccessAdmin: false,
        canManageRoles: false,
        canManageBank: true,
        canApproveBankReview: false,
        canManageExams: true,
        canManageClasses: true,
        canCreateVideo: true,
        canPublishCommunity: true,
        canConfigureStorage: true,
      };
    case 'assistant':
      return {
        canAccessAdmin: false,
        canManageRoles: false,
        canManageBank: true,
        canApproveBankReview: false,
        canManageExams: true,
        canManageClasses: false,
        canCreateVideo: false,
        canPublishCommunity: false,
        canConfigureStorage: false,
      };
    case 'student':
    case 'parent':
    case 'community':
    default:
      return {
        canAccessAdmin: false,
        canManageRoles: false,
        canManageBank: false,
        canApproveBankReview: false,
        canManageExams: false,
        canManageClasses: false,
        canCreateVideo: false,
        canPublishCommunity: false,
        canConfigureStorage: false,
      };
  }
}

export function isSelfRegisterRoleAllowed(role: UserRole): boolean {
  return SELF_REGISTER_ROLES.includes(role);
}

export function isStaffRole(role: UserRole): boolean {
  return role === 'super_admin' || role === 'dept_head' || role === 'teacher' || role === 'assistant';
}

export interface ResourceOwnershipCheck {
  isAuthenticated: boolean;
  role: UserRole;
  active?: boolean;
  currentUid?: string | null;
  ownerUid?: string | null;
  isShared?: boolean;
}

/**
 * Enforces school-wide shared asset protection:
 * - Unauthenticated / locked users can NEVER modify or delete persisted resources.
 * - `super_admin` has full control over both shared/system assets and personal assets.
 * - Authorized teachers / dept_heads / assistants can ONLY edit or delete resources
 *   they created themselves (`ownerUid === currentUid` and NOT `isShared`).
 *   Shared/system resources (`isShared: true`, `ownerUid: 'system' | 'shared'`, or missing ownerUid)
 *   are strictly read-only / clone-only for non-super-admins.
 */
export function canModifyOrDeleteResource({
  isAuthenticated,
  role,
  active = true,
  currentUid,
  ownerUid,
  isShared,
}: ResourceOwnershipCheck): boolean {
  if (!isAuthenticated || !active) return false;
  if (role === 'super_admin') return true;
  if (!isStaffRole(role)) return false;
  if (isShared) return false;
  const normalizedOwner = (ownerUid ?? '').trim();
  if (!normalizedOwner || normalizedOwner === 'system' || normalizedOwner === 'shared') {
    return false;
  }
  return Boolean(currentUid && normalizedOwner === currentUid);
}

export type ZoneAccessId =
  | 'overview'
  | 'system'
  | 'authoring'
  | 'exam-grading'
  | 'student-lms'
  | 'gamification-3d'
  | 'video-stem'
  | 'community';

/**
 * Zones accessible to unauthenticated visitors (Khách / Thí sinh tự do):
 * - overview: public landing & info
 * - exam-grading: free-candidate exam practice ONLY (no saving, no host/grading/answer tabs)
 * - gamification-3d: free-play mode ONLY (no saving XP/Cloud, no Quest Studio/MC Host)
 * - community: public open library, Q&A read-only, Oxyz 3D Lab, handbooks
 * All privileged zones (`authoring`, `student-lms`, `video-stem`, `system`) strictly require login.
 */
export const GUEST_ALLOWED_ZONES: ReadonlyArray<ZoneAccessId> = [
  'overview',
  'exam-grading',
  'gamification-3d',
  'community',
];

export function canAccessZone(
  zoneId: ZoneAccessId,
  allowedRoles: ReadonlyArray<UserRole>,
  isAuthenticated: boolean,
  role: UserRole,
  active = true
): boolean {
  if (!isAuthenticated) {
    return GUEST_ALLOWED_ZONES.includes(zoneId);
  }
  if (!active) {
    return zoneId === 'overview' || zoneId === 'community';
  }
  return allowedRoles.includes(role);
}
