import type { UserRole } from '@core/schemas';

export type ZoneId =
  | 'overview'
  | 'system'
  | 'authoring'
  | 'exam-grading'
  | 'student-lms'
  | 'gamification-3d'
  | 'video-stem'
  | 'community';

export type ThemeMode = 'academic-light' | 'studio-dark' | 'arena-led';

export interface ZoneModuleSpec {
  id: string;
  title: string;
  legacySources: string[];
  phase: number;
  status: 'ready' | 'planned';
}

export interface ZoneConfig {
  id: ZoneId;
  shortLabel: string;
  title: string;
  subtitle: string;
  phase: number;
  accent: string;
  badge: string;
  allowedRoles: UserRole[];
  highlights: string[];
  modules: ZoneModuleSpec[];
}

export const ALL_ZONES: ZoneConfig[] = [
  {
    id: 'overview',
    shortLabel: 'Tổng quan',
    title: 'Trung tâm Điều hành TBS Math Universe',
    subtitle: 'Trạng thái hợp nhất 5 ứng dụng · Lưu trữ 4 tầng (Spark) · Dữ liệu BankQ K1–K12 thực tế',
    phase: 0,
    accent: '#2563eb',
    badge: 'GĐ 0 · Hoạt động',
    allowedRoles: ['super_admin', 'dept_head', 'teacher', 'assistant', 'student', 'parent', 'community'],
    highlights: [
      '1 Firebase Project duy nhất (tpn123-cb59c) với Security Rules đã khóa chặt',
      '1.321 câu hỏi BankQ (đủ 12/12 khối) & 385 bài học KNTT đã di trú sang Layer-2 Static CDN',
      'Zero CDN runtime — PWA Offline-first, 3 giao diện Academic / Obsidian / Arena LED',
    ],
    modules: [],
  },
  {
    id: 'system',
    shortLabel: 'Quản trị & Lưu trữ',
    title: 'Trung tâm Quản trị SSO, Phân quyền & Lưu trữ 4 Tầng',
    subtitle: 'Firebase Auth · /user_roles RBAC · Cloudflare R2 · Google Sheets/GAS v4 · Audit Log',
    phase: 1,
    accent: '#10b981',
    badge: 'GĐ 1 · Hoạt động',
    allowedRoles: ['super_admin', 'dept_head', 'teacher'],
    highlights: [
      'Đăng nhập SSO Google & Email/Password xác thực trực tiếp trên tpn123-cb59c',
      'Quản trị bảng phân quyền /user_roles, nhật ký bảo mật Audit Log & Sao lưu IndexedDB',
      'Cấu hình Cloudflare R2 / Drive 3 tầng, đo hạn mức Spark và Cầu nối GAS Hợp nhất v4',
    ],
    modules: [],
  },
  {
    id: 'authoring',
    shortLabel: 'Ngân hàng & Soạn đề',
    title: 'Phân khu 1 · Ngân hàng K1–K12 & Xưởng Biên soạn Pro',
    subtitle: 'Hợp nhất BankQ · S.Tex Studio v2 · ExTest · DocStudio · Gemini Figure Studio',
    phase: 2,
    accent: '#0ea5e9',
    badge: 'GĐ 2 · Hoạt động',
    allowedRoles: ['super_admin', 'dept_head', 'teacher', 'assistant'],
    highlights: [
      'CodeMirror 6 + MathLive trực quan + KaTeX LRU Cache + Compute Engine CAS',
      '31 mẫu Hình 3D tham số + Bảng vẽ 2D 17 công cụ + BBT Engine + Figure Studio',
      'Trộn đề Mulberry32 CV 7991 cân bằng A/B/C/D & đồng bộ \\itemch + 13 AI Skills',
    ],
    modules: [
      { id: 'bankq-unified', title: 'Ngân hàng Hợp nhất K1–K12 & Kho Tổ Toán', legacySources: ['BANKQ', 'stex-studio', 'nap-bankq'], phase: 2, status: 'planned' },
      { id: 'extest-pro', title: 'Soạn thảo LaTeX ex_test & DocStudio A4', legacySources: ['stex-studio', 'extest-studio', 'DTH DocStudio'], phase: 2, status: 'planned' },
      { id: 'figures-lab', title: 'Xưởng Hình học 3D/2D, BBT & Figure Studio', legacySources: ['stex-studio', 'DTH STUDIO', 'BANKQ root'], phase: 2, status: 'planned' },
      { id: 'mixer-ai', title: 'Ma trận CV 7991, Trộn đề & 13 AI Skills', legacySources: ['stex-studio', 'extest-studio', 'BANKQ'], phase: 2, status: 'planned' },
    ],
  },
  {
    id: 'exam-grading',
    shortLabel: 'Thi · Trình chiếu · Chấm',
    title: 'Phân khu 2 · Phòng thi, Trình chiếu Pro & Chấm bài Lai',
    subtitle: 'Hợp nhất ExamHub · ExTest OMR CV · S.Tex 20 mẫu OMR · CHAM DIEM WEB v4',
    phase: 3,
    accent: '#8b5cf6',
    badge: 'GĐ 3 · Hoạt động',
    allowedRoles: ['super_admin', 'dept_head', 'teacher', 'assistant', 'student', 'community'],
    highlights: [
      'Phòng thi Online/Offline chuẩn 1 schema RTDB tách riêng public_exam & answer_key',
      'Trình chiếu Pro 4 chế độ (Bảng Sáng/Đen/Xanh + Whiteboard + Laser + Timer)',
      '23 mẫu phiếu OMR/CV 7991 + Quét OMR Canvas CV đa mã đề + AI Vision Tự luận thật',
    ],
    modules: [
      { id: 'exam-room', title: 'Phòng thi Online/Offline & Chống gian lận', legacySources: ['ExamHub', 'ExTest Room', 'exam.html'], phase: 3, status: 'planned' },
      { id: 'presentation', title: 'Trình chiếu Giảng dạy Pro & Bảng tương tác', legacySources: ['CHAM DIEM WEB'], phase: 3, status: 'planned' },
      { id: 'hybrid-grading', title: 'OMR Computer Vision + AI Vision Tự luận', legacySources: ['extest-studio OMR', 'stex-studio OMR', 'CHAM DIEM WEB'], phase: 3, status: 'planned' },
      { id: 'ctt-loop', title: 'Phân tích CTT/IRT & Đóng vòng Ngân hàng', legacySources: ['stex-studio', 'ExamHub', 'CHAM DIEM WEB'], phase: 3, status: 'planned' },
    ],
  },
  {
    id: 'student-lms',
    shortLabel: 'Học sinh 360° & Vá gốc',
    title: 'Phân khu 3 · Quản trị Lớp học, HS 360° & Vá gốc Thông minh',
    subtitle: 'Hợp nhất MY STUDENTS TBS · ExTest Classes · Thông tư 22/27 · FSRS · Socratic AI',
    phase: 4,
    accent: '#10b981',
    badge: 'GĐ 4 · Hoạt động',
    allowedRoles: ['super_admin', 'dept_head', 'teacher', 'assistant', 'student', 'parent'],
    highlights: [
      'Hồ sơ Học sinh 360° liên thông Thi Online, OMR, Vá gốc & Game 3D',
      'Bản đồ kiến thức K1–K12 + Phòng học 3 Chặng + Student Lock bảo mật',
      'Sổ tay Phục thù chạy thuật toán FSRS + Gia sư AI Socratic + Cổng Phụ huynh',
    ],
    modules: [
      { id: 'classes-roster', title: 'Quản trị Lớp, GV & Sổ điểm TT22/TT27', legacySources: ['ExTest Classes', 'hotroEngine', 'quan-tri'], phase: 4, status: 'planned' },
      { id: 'remedial-graph', title: 'Bản đồ Vá gốc S01–S16 & K1–K12', legacySources: ['MY STUDENTS TBS'], phase: 4, status: 'planned' },
      { id: 'studyroom-fsrs', title: 'Phòng Học 3 Chặng & Sổ tay Phục thù FSRS', legacySources: ['MY STUDENTS TBS', 'stex Socratic'], phase: 4, status: 'planned' },
      { id: 'parent-portal', title: 'Báo cáo Tháng, Chứng nhận & Cổng Phụ huynh', legacySources: ['MY STUDENTS TBS'], phase: 4, status: 'planned' },
    ],
  },
  {
    id: 'gamification-3d',
    shortLabel: 'Vũ trụ Game 3D',
    title: 'Phân khu 4 · Vũ trụ Gamification 3D & Game Show Hội trường',
    subtitle: 'Tái cấu trúc VUI_HOC_TOAN_TBS trên lõi @tbs/game-core chống rò rỉ GPU & Cloud Save',
    phase: 5,
    accent: '#f59e0b',
    badge: 'GĐ 5 · Hoạt động',
    allowedRoles: ['super_admin', 'dept_head', 'teacher', 'assistant', 'student', 'parent', 'community'],
    highlights: [
      'Trọn bộ Tiểu học 3D (K1–K5) + 8 Vũ trụ Multiverse 3D (K5–K12) + Odyssey + Thủ Thành 2D + Đua xe 3D',
      'Cloud Save RPG đồng bộ XP/Nhân vật/Huy hiệu đa thiết bị + Streak + Nhiệm vụ hàng ngày',
      'Game Show Realtime 4 Thiết bị (QR thật + LAN Offline PWA) & Boss Raid Cả lớp 40+ HS',
    ],
    modules: [
      { id: 'primary-3d', title: 'Nhánh Tiểu học 3D (K1–K5) & TTS Tiếng Việt', legacySources: ['vui-hoc-toan-tbs-full'], phase: 5, status: 'planned' },
      { id: 'multiverse-3d', title: '8 Vũ trụ Multiverse 3D (K5–K12) & Odyssey', legacySources: ['k5..k12 engines', 'odyssey3d'], phase: 5, status: 'planned' },
      { id: 'arena-realtime', title: 'Game Show Realtime 4 Thiết bị & Boss Raid', legacySources: ['Game 01', 'Game 02', 'Game 03'], phase: 5, status: 'planned' },
      { id: 'quest-studio', title: 'Quest Studio Chiến dịch 3D nối BankQ', legacySources: ['bien-soan-vuot-ai'], phase: 5, status: 'planned' },
    ],
  },
  {
    id: 'video-stem',
    shortLabel: 'Video STEM DTHCut',
    title: 'Phân khu 5 · Xưởng Video Bài giảng STEM (DTHCut v3)',
    subtitle: 'Timeline 5 Track · WebCodecs 4K có tiếng (Opus) · Voice Studio Miền Tây · 1 chạm từ Đề thi',
    phase: 6,
    accent: '#ec4899',
    badge: 'GĐ 6 · Hoạt động',
    allowedRoles: ['super_admin', 'dept_head', 'teacher'],
    highlights: [
      '7 Sub-Studios: Toán KaTeX Diff, Hình & Đồ thị tham số a, Bảng viết, Board10, Edit Code, LMS, Voice',
      'Xuất 2K/4K WebCodecs GPU có đầy đủ âm thanh (Opus Track #2) + lưu Media dạng Blob/OPFS',
      'Cầu nối 1 chạm: Chọn câu hỏi/đề thi BankQ → tự động dựng Video Chữa bài có giọng đọc',
    ],
    modules: [
      { id: 'timeline-editor', title: 'Timeline 5 Track & 7 STEM Sub-Studios', legacySources: ['DTH STUDIO'], phase: 6, status: 'planned' },
      { id: 'voice-studio', title: 'Voice Studio Miền Tây, AI TTS & Auto-Ducking', legacySources: ['DTH VoiceStudio'], phase: 6, status: 'planned' },
      { id: 'webcodecs-v3', title: 'Động cơ Xuất 4K WebCodecs + Cầu nối BankQ', legacySources: ['DTH Exporter'], phase: 6, status: 'planned' },
    ],
  },
  {
    id: 'community',
    shortLabel: 'Cộng đồng Toán',
    title: 'Phân khu 6 · Cổng Cộng đồng, Học liệu Mở & Phòng Lab 3D Oxyz',
    subtitle: 'Thư viện Học liệu Chia sẻ · Diễn đàn Hỏi–Đáp MathLive · Thi thử Mùa giải · Lab 3D Oxyz',
    phase: 7,
    accent: '#14b8a6',
    badge: 'GĐ 7 · Hoạt động',
    allowedRoles: ['super_admin', 'dept_head', 'teacher', 'assistant', 'student', 'parent', 'community'],
    highlights: [
      'Thư viện Mở: Chia sẻ, đánh giá, Clone Đề thi, Hình TikZ, Chiến dịch 3D & AI Skills',
      'Diễn đàn Hỏi–Đáp Toán học tích hợp gõ công thức MathLive & Bảng vẽ hình nhanh',
      'Kỳ thi thử Cộng đồng toàn quốc + Bảng xếp hạng Mùa + Lab Hình học Không gian Oxyz 3D',
    ],
    modules: [
      { id: 'open-library', title: 'Thư viện Học liệu Cộng đồng (Clone & Đánh giá)', legacySources: ['Mới'], phase: 7, status: 'planned' },
      { id: 'math-qa', title: 'Diễn đàn Hỏi–Đáp Toán học MathLive', legacySources: ['Mới'], phase: 7, status: 'planned' },
      { id: 'seasonal-leagues', title: 'Kỳ thi Thử Mùa giải & Lab 3D Oxyz Tương tác', legacySources: ['Mới'], phase: 7, status: 'planned' },
    ],
  },
];

export interface PhaseMilestone {
  phase: number;
  title: string;
  summary: string;
  status: 'active' | 'done' | 'upcoming';
}

export const ROADMAP_PHASES: PhaseMilestone[] = [
  { phase: 0, title: 'GĐ 0 · Bảo mật, Schema v4 & Khung nền tảng', summary: 'Khóa Rules Firebase, di trú 1.285 câu BankQ + 385 bài KNTT, Design System 3 Theme, PWA.', status: 'done' },
  { phase: 1, title: 'GĐ 1 · SSO, RBAC Server-Side & Lưu trữ 4 tầng', summary: 'Firebase Auth + /user_roles, đồng bộ 2 chiều Sheets/Drive/R2, Quản trị hệ thống.', status: 'done' },
  { phase: 2, title: 'GĐ 2 · Phân khu 1: BankQ & S.Tex Studio Pro', summary: 'CodeMirror 6, MathLive, CAS Verifier, 31 mẫu 3D, BBT, Trộn đề CV 7991, 13 AI Skills.', status: 'done' },
  { phase: 3, title: 'GĐ 3 · Phân khu 2: Phòng thi, Trình chiếu & Chấm bài', summary: 'Phòng thi thống nhất, Trình chiếu Whiteboard+Laser, OMR CV đa mã đề + AI Tự luận thật.', status: 'done' },
  { phase: 4, title: 'GĐ 4 · Phân khu 3: Hồ sơ HS 360° & Vá gốc FSRS', summary: 'Bản đồ kỹ năng K1–K12, Phòng học 3 chặng, Sổ tay phục thù FSRS, Gia sư Socratic, TT22/27.', status: 'done' },
  { phase: 5, title: 'GĐ 5 · Phân khu 4: Vũ trụ Game 3D & Game Show', summary: 'Lõi @tbs/game-core, Tiểu học 3D + 8 Vũ trụ K5–K12, Cloud RPG Save, Boss Raid cả lớp.', status: 'done' },
  { phase: 6, title: 'GĐ 6 · Phân khu 5: Video STEM DTHCut v3', summary: 'Timeline 5 track, Voice Miền Tây, WebCodecs 4K có tiếng Opus, 1 chạm từ Đề sang Video.', status: 'done' },
  { phase: 7, title: 'GĐ 7 · Phân khu 6: Cộng đồng & Lab 3D Oxyz', summary: 'Thư viện Mở, Hỏi–Đáp MathLive, Kỳ thi thử Mùa, Lab 3D Oxyz, Kiểm thử E2E toàn diện.', status: 'done' },
];
