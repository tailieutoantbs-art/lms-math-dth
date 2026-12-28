/**
 * TBS Math Universe — Unified Multiverse 3D World Catalog (K1–K12)
 * Unifies all 8 Multiverse 3D worlds (K5–K12) + Primary 3D (K1–K5) + Odyssey 3D
 * into a single clean data-driven registry (~250 LOC replacing 19,000 duplicate LOC!).
 */

export interface WorldHeroPair {
  maleName: string;
  maleTitle: string;
  femaleName: string;
  femaleTitle: string;
  petName: string;
}

export interface WorldThemeSpec {
  id: string;
  grade: number;
  name: string;
  genre: string;
  mechanicLabel: string;
  mechanicDesc: string;
  ultimateName: string;
  bossName: string;
  skyHex: number;
  groundHex: number;
  accentHex: number;
  accentCss: string;
  hero: WorldHeroPair;
}

export const MULTIVERSE_3D_WORLDS: WorldThemeSpec[] = [
  {
    id: 'k5-voxel',
    grade: 5,
    name: 'Đảo Kho Báu Voxel 3D',
    genre: 'Roblox / Voxel',
    mechanicLabel: 'Xây Cầu Vượt Biển & Né Sóng Thần',
    mechanicDesc: 'Mỗi câu đúng xây thêm khối cầu Voxel băng qua đại dương để tiến tới rương kho báu Boss Hải Tặc.',
    ultimateName: 'ĐẠI PHÁO KHỐI LẬP PHƯƠNG',
    bossName: 'Kraken Hải Tặc Voxel',
    skyHex: 0x0c4a6e,
    groundHex: 0x10b981,
    accentHex: 0xf59e0b,
    accentCss: '#f59e0b',
    hero: { maleName: 'Minh Khôi', maleTitle: 'Kỵ Sĩ Khối Lập Phương', femaleName: 'Ngọc Hân', femaleTitle: 'Công Chúa Pha Lê', petName: 'Cua Vàng Voxel' },
  },
  {
    id: 'k6-elemental',
    grade: 6,
    name: 'Vương Quốc Nguyên Tố Cổ Đại 3D',
    genre: 'Genshin Fantasy',
    mechanicLabel: '4 Nguyên Tố Hỏa–Thủy–Lôi–Phong (x2.2)',
    mechanicDesc: 'Kích hoạt phản ứng Bốc Hơi (x2.0) & Quá Tải (x2.2) khi đạt chuỗi đúng liên tiếp.',
    ultimateName: 'THIÊN THẠCH NGŨ HÀNH',
    bossName: 'Cổ Long Nguyên Tố',
    skyHex: 0x1e1b4b,
    groundHex: 0x312e81,
    accentHex: 0x38bdf8,
    accentCss: '#38bdf8',
    hero: { maleName: 'Lôi Phong', maleTitle: 'Dũng Sĩ Lôi Kiếm', femaleName: 'Thủy Tiên', femaleTitle: 'Pháp Sư Thủy Tinh', petName: 'Tinh Linh Lôi Hồ' },
  },
  {
    id: 'k7-steampunk',
    grade: 7,
    name: 'Hải Tặc Bầu Trời & Bánh Răng 3D',
    genre: 'Steampunk Airships',
    mechanicLabel: '3 Loại Đạn Đại Bác & Loạt Pháo Broadside',
    mechanicDesc: 'Chuyển đổi đạn Xuyên Giáp, Đạn Aether (+48% áp suất hơi) và Sửa Thân Tàu (+1 HP).',
    ultimateName: 'LOẠT PHÁO BROADSIDE 7 NÒNG',
    bossName: 'Chiến Hạm Sắt Leviathan',
    skyHex: 0x271c19,
    groundHex: 0x78350f,
    accentHex: 0xfbbf24,
    accentCss: '#d97706',
    hero: { maleName: 'Hải Đăng', maleTitle: 'Thuyền Trưởng Cơ Khí', femaleName: 'Thảo Vy', femaleTitle: 'Hoa Tiêu Thiên Văn', petName: 'Cú Đồng Cơ Khí' },
  },
  {
    id: 'k8-cyberninja',
    grade: 8,
    name: 'Học Viện Cyber-Ninja Neo-Tokyo 3D',
    genre: 'Anime Cyber-Dojo',
    mechanicLabel: 'Triệu Hồi 2 Ảnh Phân Thân X-Slash',
    mechanicDesc: 'Trả lời chuẩn triệu hồi Ảnh Phân Thân 3D cùng chém X-Slash & kích hoạt Thế Thân Thuật đỡ đòn.',
    ultimateName: 'NHẤT KIẾM LƯỢNG TỬ X-SLASH',
    bossName: 'Shogun Mạng Lưới',
    skyHex: 0x090d1f,
    groundHex: 0x1e293b,
    accentHex: 0xf43f5e,
    accentCss: '#f43f5e',
    hero: { maleName: 'Lâm Phong', maleTitle: 'Samurai Lượng Tử', femaleName: 'Linh Nhi', femaleTitle: 'Kunoichi Ánh Sáng', petName: 'Cáo Lửa Cyber' },
  },
  {
    id: 'k9-battleroyale',
    grade: 9,
    name: 'Đấu Trường Sinh Tồn Vượt Vũ Môn 3D',
    genre: 'Battle Royale Ôn thi vào 10',
    mechanicLabel: 'Vòng Bo 3D Thu Hẹp & Hòm Thính Nhảy Dù',
    mechanicDesc: 'Vượt vòng bo ôn thi tuyển sinh lớp 10, nhận Hòm Thính khi đạt chuỗi 3 đúng & gọi Không Kích Vệ Tinh.',
    ultimateName: 'KHÔNG KÍCH VỆ TINH BOOYAH',
    bossName: 'Titan Kỳ Thi Vào 10',
    skyHex: 0x0f172a,
    groundHex: 0x14532d,
    accentHex: 0x22c55e,
    accentCss: '#22c55e',
    hero: { maleName: 'Quang Huy', maleTitle: 'Đặc Nhiệm Titan', femaleName: 'Khánh Linh', femaleTitle: 'Xạ Thủ Valkyrie', petName: 'Drone Trinh Sát' },
  },
  {
    id: 'k10-cyberpunk',
    grade: 10,
    name: 'Đô Thị Cyberpunk 2099 3D',
    genre: 'Synthwave Neon',
    mechanicLabel: 'Overclock 200% & Phá Tường Lửa 4 Lớp Đ/S',
    mechanicDesc: 'Tăng xung Overclock 200%, bẻ khóa Tường lửa 4 lớp (Đ/S) & giải mã Lõi AI (Trả lời ngắn).',
    ultimateName: 'SYSTEM OVERRIDE 2099',
    bossName: 'Lõi AI Omega-2099',
    skyHex: 0x09051a,
    groundHex: 0x1e1b4b,
    accentHex: 0xec4899,
    accentCss: '#ec4899',
    hero: { maleName: 'Gia Bảo', maleTitle: 'Kỵ Sĩ Cyber-Blade', femaleName: 'Bảo Ngọc', femaleTitle: 'Hacker Tinh Thể Neon', petName: 'Mèo Hologram' },
  },
  {
    id: 'k11-interstellar',
    grade: 11,
    name: 'Du Hành Liên Sao & Thiên Hà 3D',
    genre: 'Sci-Fi Space',
    mechanicLabel: 'Bước Nhảy Warp & 4 Vành Đai Khiên Đ/S',
    mechanicDesc: 'Chinh phục 6 Hành tinh Chương Toán 11, tăng tốc Warp và khai hỏa Đại Pháo Ngân Hà.',
    ultimateName: 'ĐẠI PHÁO NGÂN HÀ QUASAR',
    bossName: 'Hố Đen Kỳ Dị Alpha',
    skyHex: 0x020617,
    groundHex: 0x0f172a,
    accentHex: 0x8b5cf6,
    accentCss: '#8b5cf6',
    hero: { maleName: 'Anh Khoa', maleTitle: 'Chỉ Huy Giáp Vũ Trụ', femaleName: 'Thiên An', femaleTitle: 'Nữ Thần Tinh Vân', petName: 'Vệ Tinh Sao Chổi' },
  },
  {
    id: 'k12-sovereign',
    grade: 12,
    name: 'Thợ Săn Hạng S & Vương Miện Thủ Khoa 3D',
    genre: 'Solo Leveling Hắc Kim',
    mechanicLabel: 'Thăng Hạng E → S-RANK & Triệu Hồi ARISE',
    mechanicDesc: 'Thăng cấp Thợ săn từ E lên S-RANK Thủ Khoa, triệu hồi 3 Hồn Binh 3D ARISE đối đầu Boss 2 Pha.',
    ultimateName: 'ARISE! LÃNH CHÚA HẮC KIM',
    bossName: 'Hoàng Đế Kỳ Thi THPT 2026',
    skyHex: 0x070510,
    groundHex: 0x1c1917,
    accentHex: 0xeab308,
    accentCss: '#eab308',
    hero: { maleName: 'Hoàng Nam', maleTitle: 'Chiến Thần Hắc Kim', femaleName: 'Phương Uyên', femaleTitle: 'Nữ Hoàng Tinh Tú', petName: 'Hồn Binh Hắc Long' },
  },
];

export const PRIMARY_TROPHIES = [
  { id: 'trophy_diamond', name: 'Cúp Kim Cương TBS', requiredShards: 0, color: '#38bdf8' },
  { id: 'trophy_rocket', name: 'Tên Lửa Vũ Trụ 3D', requiredShards: 3, color: '#f59e0b' },
  { id: 'trophy_crown', name: 'Vương Miện Tư Duy', requiredShards: 6, color: '#eab308' },
  { id: 'trophy_planet', name: 'Hành Tinh Toán Học', requiredShards: 9, color: '#a855f7' },
];
