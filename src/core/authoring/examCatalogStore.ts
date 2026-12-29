import { kvGet, kvSet } from '@core/storage/unifiedIdb';

/**
 * TBS Math Universe — Managed Exam Catalog Store (Tạo đề & Quản trị đề chuẩn v4-unified)
 * Lets teachers publish exams with unique Exam Codes, organize by folders/grades,
 * lock/unlock access, copy student links, or dispatch to Exam Room / 14 Games in 1 click.
 */

export interface ManagedExamRecord {
  code: string; // e.g., T12-GK1
  title: string;
  folder: string;
  grade: number;
  durationMin: number;
  examMode: 'practice' | 'exam';
  status: 'open' | 'locked';
  tex: string;
  questionCount: number;
  updatedAt: number;
  ownerUid?: string;
  ownerName?: string;
  isShared?: boolean;
}

const CATALOG_KV_KEY = 'tbs_managed_exam_catalog_v4';

export const SEED_MANAGED_EXAMS: ManagedExamRecord[] = [
  {
    code: 'T12-GK1',
    title: 'Đề Minh Họa Toán 12 — Chuẩn CV 7991 (MC · TF · SA)',
    folder: 'KHỐI 12 · GK1',
    grade: 12,
    durationMin: 45,
    examMode: 'practice',
    status: 'open',
    questionCount: 3,
    updatedAt: Date.now() - 3600_000 * 4,
    ownerUid: 'system',
    ownerName: 'Kho Đề Chung TBS',
    isShared: true,
    tex: `\\begin{ex}%[T12C01B01-NB-MC-001]
Cho hàm số $y = x^3 - 3x + 2$. Số điểm cực trị của hàm số đã cho là
\\choice
{\\True $2$}
{$1$}
{$0$}
{$3$}
\\loigiai{Ta có $y' = 3x^2 - 3 = 0 \\Leftrightarrow x = \\pm 1$. Vì $y'$ đổi dấu qua cả hai nghiệm nên hàm số có $2$ điểm cực trị.}
\\end{ex}

\\begin{ex}%[T12C01B02-TH-TF-001]
Cho hàm số $y = \\dfrac{2x - 1}{x + 1}$. Xét tính đúng sai của các mệnh đề sau:
\\choiceTF
{\\True Tập xác định của hàm số là $\\R \\setminus \\{-1\\}$.}
{\\True Đồ thị hàm số có tiệm cận ngang $y = 2$.}
{Hàm số nghịch biến trên từng khoảng xác định.}
{\\True Đồ thị hàm số đi qua điểm $A(0; -1)$.}
\\loigiai{
\\begin{itemchoice}
\\itemch Đúng vì điều kiện mẫu số $x + 1 \\neq 0 \\Leftrightarrow x \\neq -1$.
\\itemch Đúng vì $\\lim_{x \\to \\pm\\infty} \\dfrac{2x-1}{x+1} = 2$.
\\itemch Sai vì $y' = \\dfrac{3}{(x+1)^2} > 0$ nên hàm số đồng biến trên từng khoảng xác định.
\\itemch Đúng vì thay $x = 0$ được $y = -1$.
\\end{itemchoice}
}
\\end{ex}

\\begin{ex}%[T12C02B01-VD-SA-001]
Tính giá trị tích phân $I = \\int_0^2 3x^2\\dx$.
\\shortans{8}
\\loigiai{Ta có $I = \\left. x^3 \\right|_0^2 = 2^3 - 0^3 = 8$.}
\\end{ex}`,
  },
  {
    code: 'T09-TS10',
    title: 'Đề Luyện thi Tuyển sinh 10 — Hệ thức Vi-ét & Đường tròn',
    folder: 'ÔN THI VÀO 10',
    grade: 9,
    durationMin: 40,
    examMode: 'exam',
    status: 'open',
    questionCount: 2,
    updatedAt: Date.now() - 3600_000 * 12,
    ownerUid: 'system',
    ownerName: 'Kho Đề Chung TBS',
    isShared: true,
    tex: `\\begin{ex}%[T09C06B02-TH-MC-901]
Tổng hai nghiệm của phương trình $x^2 - 7x + 10 = 0$ là
\\choice
{$-7$}
{\\True $7$}
{$10$}
{$-10$}
\\loigiai{Theo định lý Vi-ét, $x_1 + x_2 = -\\dfrac{b}{a} = 7$.}
\\end{ex}

\\begin{ex}%[T09C06B03-VD-SA-902]
Tính giá trị $P = x_1^2 + x_2^2$ với $x_1, x_2$ là hai nghiệm của phương trình $x^2 - 5x + 6 = 0$.
\\shortans{13}
\\loigiai{Ta có $x_1+x_2=5, x_1x_2=6 \\Rightarrow x_1^2+x_2^2 = 5^2 - 2\\cdot 6 = 13$.}
\\end{ex}`,
  },
];

export function generateExamCode(grade: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) suffix += chars[Math.floor(Math.random() * chars.length)]!;
  return `T${String(grade).padStart(2, '0')}-${suffix}`;
}

export async function loadManagedExams(): Promise<ManagedExamRecord[]> {
  const saved = await kvGet<ManagedExamRecord[]>(CATALOG_KV_KEY);
  if (saved && saved.length > 0) return saved;
  await kvSet(CATALOG_KV_KEY, SEED_MANAGED_EXAMS);
  return SEED_MANAGED_EXAMS;
}

export async function saveManagedExams(list: ManagedExamRecord[]): Promise<void> {
  await kvSet(CATALOG_KV_KEY, list);
}

export async function upsertManagedExam(record: ManagedExamRecord): Promise<ManagedExamRecord[]> {
  const existing = await loadManagedExams();
  const next = [record, ...existing.filter((e) => e.code.toUpperCase() !== record.code.toUpperCase())];
  await saveManagedExams(next);
  return next;
}
