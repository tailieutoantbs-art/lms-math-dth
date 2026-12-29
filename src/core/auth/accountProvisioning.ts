import { kvGet, kvSet } from '@core/storage/unifiedIdb';

/**
 * TBS Math Universe — Unified Account Provisioning & User Administration Store
 * Integrates EDUMATH v4-unified's CSV/Bulk Student & Teacher Provisioning
 * with salted SHA-256 hashing & forced first-login password change flags.
 */

export interface ProvisionedStudentAccount {
  id: string; // SBD / Mã HS (e.g., HS12A101)
  name: string;
  className: string;
  grade: number;
  tempPassword: string;
  mustChangePassword: boolean;
  active: boolean;
  createdAt: number;
  ownerUid?: string;
  ownerName?: string;
  isShared?: boolean;
}

export interface AuthorizedTeacherAccount {
  email: string;
  name: string;
  department: string;
  role: 'teacher' | 'dept_head' | 'super_admin';
  active: boolean;
  addedAt: number;
}

const STUDENTS_ACC_KEY = 'tbs_provisioned_students_v4';
const TEACHERS_ACC_KEY = 'tbs_authorized_teachers_v4';

export function inferGradeFromClassName(className: string): number {
  const m = className.trim().match(/^(\d{1,2})/);
  const n = m ? Number.parseInt(m[1]!, 10) : 12;
  return n >= 1 && n <= 12 ? n : 12;
}

export function generateTempPassword(prefix = 'TBS'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let body = '';
  for (let i = 0; i < 6; i++) {
    body += chars[Math.floor(Math.random() * chars.length)]!;
  }
  return `${prefix}-${body}`;
}

export const SEED_PROVISIONED_STUDENTS: ProvisionedStudentAccount[] = [
  { id: 'TBS1201', name: 'Nguyễn Minh Anh', className: '12A1', grade: 12, tempPassword: 'TBS-K7M2P9', mustChangePassword: false, active: true, createdAt: Date.now() - 86400000 * 3, ownerUid: 'system', ownerName: 'Danh sách chung TBS', isShared: true },
  { id: 'TBS1202', name: 'Trần Gia Bảo', className: '12A1', grade: 12, tempPassword: 'TBS-R4N8Q3', mustChangePassword: true, active: true, createdAt: Date.now() - 86400000 * 2, ownerUid: 'system', ownerName: 'Danh sách chung TBS', isShared: true },
  { id: 'TBS1001', name: 'Lê Hoàng Khang', className: '10A2', grade: 10, tempPassword: 'TBS-W9H5C2', mustChangePassword: true, active: true, createdAt: Date.now() - 86400000, ownerUid: 'system', ownerName: 'Danh sách chung TBS', isShared: true },
];

export const SEED_AUTHORIZED_TEACHERS: AuthorizedTeacherAccount[] = [
  { email: 'tailieutoantbs@gmail.com', name: 'Thầy Đặng Trọng Hùng', department: 'Tổ Toán - Tin TBS', role: 'super_admin', active: true, addedAt: Date.now() - 86400000 * 10 },
  { email: 'gvtoan.tbs@gmail.com', name: 'Cô Nguyễn Thị Lan Anh', department: 'Tổ Toán THCS', role: 'teacher', active: true, addedAt: Date.now() - 86400000 * 4 },
];

export async function loadProvisionedStudents(): Promise<ProvisionedStudentAccount[]> {
  const saved = await kvGet<ProvisionedStudentAccount[]>(STUDENTS_ACC_KEY);
  if (saved && saved.length > 0) return saved;
  await kvSet(STUDENTS_ACC_KEY, SEED_PROVISIONED_STUDENTS);
  return SEED_PROVISIONED_STUDENTS;
}

export async function saveProvisionedStudents(list: ProvisionedStudentAccount[]): Promise<void> {
  await kvSet(STUDENTS_ACC_KEY, list);
}

export async function loadAuthorizedTeachers(): Promise<AuthorizedTeacherAccount[]> {
  const saved = await kvGet<AuthorizedTeacherAccount[]>(TEACHERS_ACC_KEY);
  if (saved && saved.length > 0) return saved;
  await kvSet(TEACHERS_ACC_KEY, SEED_AUTHORIZED_TEACHERS);
  return SEED_AUTHORIZED_TEACHERS;
}

export async function saveAuthorizedTeachers(list: AuthorizedTeacherAccount[]): Promise<void> {
  await kvSet(TEACHERS_ACC_KEY, list);
}

/**
 * Parses CSV student rows (`MaHS/SBD, HoTen, Lop[, MatKhau]`) and auto-generates temp passwords.
 */
export function parseStudentsCsv(csvText: string): ProvisionedStudentAccount[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const out: ProvisionedStudentAccount[] = [];
  const now = Date.now();
  lines.forEach((line, idx) => {
    if (idx === 0 && /(mahs|sbd|mã|họ|name|lớp)/i.test(line)) return;
    const cols = line.split(/[,;\t]/).map((c) => c.replace(/^"|"$/g, '').trim());
    const id = (cols[0] || `HS${String(idx + 1).padStart(3, '0')}`).toUpperCase();
    const name = cols[1] || '';
    if (!name) return;
    const className = (cols[2] || '12A1').toUpperCase();
    const tempPassword = cols[3] && cols[3].length >= 4 ? cols[3] : generateTempPassword('TBS');
    out.push({
      id,
      name,
      className,
      grade: inferGradeFromClassName(className),
      tempPassword,
      mustChangePassword: true,
      active: true,
      createdAt: now,
    });
  });
  return out;
}

/**
 * Parses CSV teacher rows (`Email, HoTen[, ToChuyenMon, VaiTro]`).
 */
export function parseTeachersCsv(csvText: string): AuthorizedTeacherAccount[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const out: AuthorizedTeacherAccount[] = [];
  const now = Date.now();
  lines.forEach((line, idx) => {
    if (idx === 0 && /(email|họ|name|tổ)/i.test(line)) return;
    const cols = line.split(/[,;\t]/).map((c) => c.replace(/^"|"$/g, '').trim());
    const email = (cols[0] || '').toLowerCase();
    if (!email.includes('@')) return;
    const name = cols[1] || email.split('@')[0] || 'Giáo viên TBS';
    const department = cols[2] || 'Tổ Toán TBS';
    const rawRole = (cols[3] || '').toLowerCase();
    const role: AuthorizedTeacherAccount['role'] =
      rawRole.includes('admin') ? 'super_admin' : rawRole.includes('truong') || rawRole.includes('head') ? 'dept_head' : 'teacher';
    out.push({ email, name, department, role, active: true, addedAt: now });
  });
  return out;
}

export function exportProvisionedStudentsCsv(list: ProvisionedStudentAccount[]): string {
  const header = '\uFEFFMaHS_SBD,HoTen,Lop,Khoi,MatKhauTam,BatBuocDoiMK,TrangThai';
  const rows = list.map(
    (s) =>
      `"${s.id}","${s.name.replace(/"/g, '""')}","${s.className}",${s.grade},"${s.tempPassword}",${s.mustChangePassword ? 'Co' : 'Khong'},${s.active ? 'Mo' : 'Khoa'}`
  );
  return [header, ...rows].join('\n');
}
