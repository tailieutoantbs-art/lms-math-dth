import { kvGet, kvSet } from '@core/storage/unifiedIdb';
import type { TextbookSeries } from '@core/schemas';

/**
 * TBS Math Universe — Phân khu 6: Community Hub Data Store
 * Covers:
 *  1. Open Math Library (`/community_library` — share, filter, rate 1-5★, CAS badge, 1-click Clone)
 *  2. Interactive Math Q&A Forum (`/community_qa` — KaTeX + Drawing SVG + Socratic Hint + Teacher Verified)
 *  3. Seasonal Community Mock Exams & School/Grade Leaderboards
 */

export type LibraryCategory = 'exam-tex' | 'tikz-3d' | 'quest-3d' | 'ai-skill';

export interface CommunityResource {
  id: string;
  title: string;
  description: string;
  category: LibraryCategory;
  grade: number;
  textbook: TextbookSeries;
  authorName: string;
  authorSchool: string;
  casVerified: boolean;
  ratingSum: number;
  ratingCount: number;
  cloneCount: number;
  texPayload: string;
  tags: string[];
  createdAt: number;
}

export interface CommunityAnswer {
  id: string;
  authorName: string;
  authorRole: 'teacher' | 'student' | 'community';
  content: string;
  socraticHint?: string;
  upvotes: number;
  teacherVerified: boolean;
  createdAt: number;
}

export interface CommunityQaPost {
  id: string;
  title: string;
  body: string;
  grade: number;
  topic: string;
  authorName: string;
  upvotes: number;
  solved: boolean;
  answers: CommunityAnswer[];
  createdAt: number;
}

export interface SeasonalMockExam {
  id: string;
  seasonTitle: string;
  title: string;
  grade: number;
  durationMin: number;
  participants: number;
  status: 'live' | 'upcoming';
  texPayload: string;
}

export interface LeaderboardEntry {
  rank: number;
  studentName: string;
  school: string;
  grade: number;
  score: number;
  xp: number;
  medal: 'gold' | 'silver' | 'bronze' | 'none';
}

const LIB_KEY = 'tbs_community_library_v4';
const QA_KEY = 'tbs_community_qa_v4';

export const SEED_COMMUNITY_RESOURCES: CommunityResource[] = [
  {
    id: 'res_thpt2026_01',
    title: 'Đề Minh Họa THPT 2026 — Chuẩn CV 7991 (Đủ MC · TF · SA)',
    description: 'Bộ đề chuẩn cấu trúc mới 2025–2026 gồm Khảo sát hàm số, Tích phân, Oxyz và Xác suất có điều kiện. Đã kiểm định CAS 100%.',
    category: 'exam-tex',
    grade: 12,
    textbook: 'KNTT',
    authorName: 'Thầy Đặng Trọng Hùng',
    authorSchool: 'TH–THCS–THPT Thanh Bình (TBS)',
    casVerified: true,
    ratingSum: 145,
    ratingCount: 30,
    cloneCount: 128,
    tags: ['CV 7991', 'THPT 2026', 'Oxyz', 'Hàm số'],
    createdAt: Date.now() - 86400000 * 5,
    texPayload: `\\begin{ex}%[T12C01B01-NB-MC-901]
Cho hàm số $y = x^3 - 3x^2 + 2$. Điểm cực tiểu của hàm số là
\\choice
{$x = 0$}
{\\True $x = 2$}
{$x = 1$}
{$x = -2$}
\\loigiai{Ta có $y' = 3x^2 - 6x = 0 \\Leftrightarrow x = 0$ hoặc $x = 2$. Lập bảng biến thiên suy ra hàm số đạt cực tiểu tại $x = 2$.}
\\end{ex}

\\begin{ex}%[T12C05B14-TH-TF-902]
Trong không gian $Oxyz$, cho mặt phẳng $(P): 2x - y + 2z - 6 = 0$ và điểm $M(1; -2; 3)$. Xét tính đúng sai của các mệnh đề sau:
\\choiceTF
{\\True Vectơ pháp tuyến của $(P)$ là $\\vec{n} = (2; -1; 2)$.}
{\\True Khoảng cách từ $M$ đến $(P)$ bằng $\\dfrac{4}{3}$.}
{Mặt phẳng $(P)$ đi qua gốc tọa độ $O(0;0;0)$.}
{\\True Điểm $A(3; 0; 0)$ thuộc mặt phẳng $(P)$.}
\\loigiai{
\\begin{itemchoice}
\\itemch Đúng từ phương trình tổng quát của $(P)$.
\\itemch Đúng: $d(M,(P)) = \\dfrac{|2(1) - (-2) + 2(3) - 6|}{\\sqrt{4+1+4}} = \\dfrac{4}{3}$.
\\itemch Sai vì thay $O(0;0;0)$ vào được $-6 \\neq 0$.
\\itemch Đúng vì $2(3) - 0 + 0 - 6 = 0$.
\\end{itemchoice}
}
\\end{ex}

\\begin{ex}%[T12C04B12-VD-SA-903]
Tính giá trị tích phân $I = \\int_1^3 (2x + 1)\\,\\mathrm{d}x$.
\\shortans{10}
\\loigiai{Ta có $I = \\left.(x^2 + x)\\right|_1^3 = (9 + 3) - (1 + 1) = 10$.}
\\end{ex}`,
  },
  {
    id: 'res_ts10_02',
    title: 'Bộ đề Ôn thi Tuyển sinh vào 10 — Hệ phương trình & Hình học Đường tròn',
    description: 'Tuyển tập câu hỏi phân hóa nhẹ đến Vận dụng cao bám sát chương trình Toán 9 GDPT 2018 (Chân Trời Sáng Tạo & KNTT).',
    category: 'exam-tex',
    grade: 9,
    textbook: 'CTST',
    authorName: 'Cô Nguyễn Thị Lan Anh',
    authorSchool: 'Tổ Toán THCS Thanh Bình',
    casVerified: true,
    ratingSum: 92,
    ratingCount: 19,
    cloneCount: 84,
    tags: ['Tuyển sinh 10', 'Vi-ét', 'Đường tròn'],
    createdAt: Date.now() - 86400000 * 3,
    texPayload: `\\begin{ex}%[T09C06B02-TH-MC-901]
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
  {
    id: 'res_tikz_chop',
    title: 'Gói Hình học Không gian TikZ 3D — Chóp S.ABCD & Thiết diện cắt ngang',
    description: 'Code LaTeX/TikZ chuẩn in ấn báo chí học thuật, tự động nét đứt cạnh khuất và nhãn đỉnh sắc nét.',
    category: 'tikz-3d',
    grade: 11,
    textbook: 'KNTT',
    authorName: 'CLB LaTeX Toán Việt Nam',
    authorSchool: 'Cộng đồng Giáo viên Toán',
    casVerified: true,
    ratingSum: 118,
    ratingCount: 24,
    cloneCount: 95,
    tags: ['TikZ 3D', 'Hình không gian', 'Thiết diện'],
    createdAt: Date.now() - 86400000 * 2,
    texPayload: `\\begin{ex}%[T11C04B11-VD-MC-905]
Cho hình chóp $S.ABCD$ có đáy $ABCD$ là hình bình hành tâm $O$. Giao tuyến của hai mặt phẳng $(SAC)$ và $(SBD)$ là đường thẳng nào sau đây?
\\choice
{\\True $SO$}
{$SA$}
{$AB$}
{$CD$}
\\loigiai{Hai mặt phẳng $(SAC)$ và $(SBD)$ có hai điểm chung phân biệt là $S$ và $O = AC \\cap BD$ nên giao tuyến là $SO$.}
\\end{ex}`,
  },
  {
    id: 'res_tohop_k10',
    title: 'Chuyên đề Tổ hợp — Xác suất Toán 10 Cánh Diều (Dạng Trả lời ngắn)',
    description: 'Tổng hợp 15 bài toán thực tế về Hoán vị, Chỉnh hợp, Tổ hợp có lời giải chi tiết theo phương pháp phần bù.',
    category: 'exam-tex',
    grade: 10,
    textbook: 'CD',
    authorName: 'Thầy Trần Quốc Bảo',
    authorSchool: 'THPT Chuyên Đồng Nai',
    casVerified: false,
    ratingSum: 54,
    ratingCount: 12,
    cloneCount: 41,
    tags: ['Tổ hợp', 'Trả lời ngắn', 'Cánh Diều'],
    createdAt: Date.now() - 86400000,
    texPayload: `\\begin{ex}%[T10C08B24-TH-SA-908]
Một lớp có 10 nam và 8 nữ. Hỏi có bao nhiêu cách chọn ra 3 học sinh gồm 2 nam và 1 nữ?
\\shortans{360}
\\loigiai{Số cách chọn là $C_{10}^2 \\cdot C_8^1 = 45 \\cdot 8 = 360$.}
\\end{ex}`,
  },
];

export const SEED_QA_POSTS: CommunityQaPost[] = [
  {
    id: 'qa_001',
    title: 'Làm sao tìm nhanh giao tuyến mặt phẳng và mặt cầu trong Oxyz?',
    body: 'Em hay bị nhầm công thức tính bán kính đường tròn giao tuyến $r$ khi mặt phẳng $(P): 2x - y + 2z - 6 = 0$ cắt mặt cầu $(S): (x-1)^2 + (y+2)^2 + (z-3)^2 = 25$. Thầy cô và các bạn chỉ giúp em cách nhớ nhanh ạ!',
    grade: 12,
    topic: 'Hình học Oxyz',
    authorName: 'Nguyễn Minh Anh (12A1)',
    upvotes: 18,
    solved: true,
    createdAt: Date.now() - 3600000 * 6,
    answers: [
      {
        id: 'ans_001',
        authorName: 'Thầy Đặng Trọng Hùng',
        authorRole: 'teacher',
        socraticHint: 'Gợi ý Socratic: Hãy dựng tam giác vuông gồm Tâm $I$, hình chiếu $H$ của $I$ lên $(P)$ và một điểm $M$ trên đường tròn giao tuyến. Cạnh huyền là $R$!',
        content: 'Theo định lý Py-ta-go trong tam giác vuông $IHM$ ta luôn có $R^2 = d^2 + r^2 \\Rightarrow r = \\sqrt{R^2 - d^2}$. Ở bài này tâm $I(1;-2;3)$, $R = 5$, $d(I,(P)) = \\dfrac{4}{3}$, nên $r = \\sqrt{25 - \\dfrac{16}{9}} = \\dfrac{\\sqrt{209}}{3}$. Em có thể mở sang tab Phòng Lab 3D Oxyz để xoay trực quan mặt cầu cắt mặt phẳng nhé!',
        upvotes: 24,
        teacherVerified: true,
        createdAt: Date.now() - 3600000 * 5,
      },
    ],
  },
  {
    id: 'qa_002',
    title: 'Cách phân biệt nhanh Chỉnh hợp $A_n^k$ và Tổ hợp $C_n^k$ trong bài toán thực tế?',
    body: 'Em làm bài tập Toán 10 Chương 8 cứ hay lẫn lộn giữa chọn có thứ tự và không thứ tự. Có mẹo nào kiểm tra nhanh không ạ?',
    grade: 10,
    topic: 'Đại số tổ hợp',
    authorName: 'Lê Hoàng Khang (10A2)',
    upvotes: 11,
    solved: false,
    createdAt: Date.now() - 3600000 * 2,
    answers: [
      {
        id: 'ans_002',
        authorName: 'Trần Gia Huy (12A1)',
        authorRole: 'student',
        socraticHint: 'Gợi ý: Thử hoán đổi vị trí 2 người vừa chọn — nếu tạo thành kết quả MỚI thì dùng Chỉnh hợp, nếu vẫn NHƯ CŨ thì dùng Tổ hợp!',
        content: 'Mẹo 3 giây: Chọn ra một nhóm rồi đổi chỗ hai bạn cho nhau. Ví dụ: chọn Lớp trưởng & Lớp phó mà đổi chỗ thì khác hoàn toàn → dùng Chỉnh hợp $A_n^k$. Còn chọn 2 bạn đi trực nhật mà đổi chỗ vẫn là 2 bạn đó → dùng Tổ hợp $C_n^k$.',
        upvotes: 9,
        teacherVerified: false,
        createdAt: Date.now() - 3600000,
      },
    ],
  },
];

export const SEASONAL_MOCK_EXAMS: SeasonalMockExam[] = [
  {
    id: 'season_thpt_spring',
    seasonTitle: 'Mùa Xuân 2026 · Đợt 1',
    title: 'Kỳ thi Thử Tốt nghiệp THPT Toán 12 — Toàn quốc TBS',
    grade: 12,
    durationMin: 45,
    participants: 428,
    status: 'live',
    texPayload: SEED_COMMUNITY_RESOURCES[0]!.texPayload,
  },
  {
    id: 'season_ts10_wave1',
    seasonTitle: 'Chinh phục Lớp 10 · 2026',
    title: 'Thi thử Tuyển sinh vào 10 — Môn Toán (Đề chuẩn sở GD)',
    grade: 9,
    durationMin: 40,
    participants: 315,
    status: 'live',
    texPayload: SEED_COMMUNITY_RESOURCES[1]!.texPayload,
  },
  {
    id: 'season_tohop_k10',
    seasonTitle: 'Đấu trường Tổ hợp K10',
    title: 'Thử thách Trả lời ngắn — Đại số Tổ hợp & Xác suất',
    grade: 10,
    durationMin: 30,
    participants: 186,
    status: 'upcoming',
    texPayload: SEED_COMMUNITY_RESOURCES[3]!.texPayload,
  },
];

export const SEASON_LEADERBOARD: LeaderboardEntry[] = [
  { rank: 1, studentName: 'Nguyễn Minh Anh', school: 'THPT Thanh Bình (TBS)', grade: 12, score: 9.8, xp: 3420, medal: 'gold' },
  { rank: 2, studentName: 'Trần Quốc Hưng', school: 'THPT Thanh Bình (TBS)', grade: 12, score: 9.6, xp: 3180, medal: 'silver' },
  { rank: 3, studentName: 'Lê Ngọc Bảo Trâm', school: 'THCS–THPT Thanh Bình', grade: 9, score: 9.5, xp: 2950, medal: 'bronze' },
  { rank: 4, studentName: 'Phạm Gia Khang', school: 'THPT Nguyễn Trãi', grade: 11, score: 9.2, xp: 2610, medal: 'none' },
  { rank: 5, studentName: 'Võ Thảo Vy', school: 'THPT Thanh Bình (TBS)', grade: 10, score: 9.0, xp: 2440, medal: 'none' },
];

export async function loadCommunityLibrary(): Promise<CommunityResource[]> {
  const saved = await kvGet<CommunityResource[]>(LIB_KEY);
  if (saved && saved.length > 0) return saved;
  await kvSet(LIB_KEY, SEED_COMMUNITY_RESOURCES);
  return SEED_COMMUNITY_RESOURCES;
}

export async function saveCommunityLibrary(items: CommunityResource[]): Promise<void> {
  await kvSet(LIB_KEY, items);
}

export function rateResource(items: CommunityResource[], id: string, stars: number): CommunityResource[] {
  const clamped = Math.max(1, Math.min(5, Math.round(stars)));
  return items.map((r) =>
    r.id === id ? { ...r, ratingSum: r.ratingSum + clamped, ratingCount: r.ratingCount + 1 } : r
  );
}

export function incrementCloneCount(items: CommunityResource[], id: string): CommunityResource[] {
  return items.map((r) => (r.id === id ? { ...r, cloneCount: r.cloneCount + 1 } : r));
}

export async function loadCommunityQa(): Promise<CommunityQaPost[]> {
  const saved = await kvGet<CommunityQaPost[]>(QA_KEY);
  if (saved && saved.length > 0) return saved;
  await kvSet(QA_KEY, SEED_QA_POSTS);
  return SEED_QA_POSTS;
}

export async function saveCommunityQa(posts: CommunityQaPost[]): Promise<void> {
  await kvSet(QA_KEY, posts);
}
