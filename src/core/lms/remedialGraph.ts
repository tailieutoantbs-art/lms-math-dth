import type { MasteryLevel } from '@core/schemas';

/**
 * TBS Math Universe — Unified Remedial Knowledge Graph (S01–S16 + K1–K12 Extension)
 * Preserves 100% of MY STUDENTS TBS `S01–S16` prerequisite DAG and extends seamlessly
 * to Primary (P01–P02) and High School Grade 11–12 (S17–S20).
 */

export interface SkillNode {
  id: string;
  tier: 0 | 1 | 2 | 3 | 4;
  gradeRange: string;
  name: string;
  shortDesc: string;
  prerequisites: string[];
  quickLessonSummary: string;
  quickCheckQuestion: string;
  quickCheckAnswer: string;
}

export interface WeeklyTaskItem {
  id: string;
  weekLabel: string;
  skillId: string;
  skillName: string;
  step1CardDone: boolean;
  step2DrillDone: boolean;
  step3MiniCheckScore: number | null; // 0..10
  teacherNote: string;
}

export const KNOWLEDGE_GRAPH: SkillNode[] = [
  // Tier 0: Primary & Core Arithmetic Roots
  {
    id: 'P01',
    tier: 0,
    gradeRange: 'Lớp 1–5',
    name: 'Phép tính số tự nhiên & Phân số cơ bản',
    shortDesc: 'Cộng trừ nhân chia nhẩm nhanh, quy đồng mẫu số đơn giản',
    prerequisites: [],
    quickLessonSummary: 'Nhớ thứ tự: trong ngoặc trước → nhân chia → cộng trừ. Khi cộng hai phân số khác mẫu, quy đồng cùng mẫu rồi cộng tử giữ nguyên mẫu.',
    quickCheckQuestion: 'Tính nhanh giá trị $\\dfrac{1}{2} + \\dfrac{1}{3}$ (nhập dạng phân số a/b).',
    quickCheckAnswer: '5/6',
  },
  {
    id: 'S01',
    tier: 0,
    gradeRange: 'Lớp 6',
    name: 'Thứ tự phép tính & Lũy thừa số tự nhiên',
    shortDesc: 'Lũy thừa $a^m \\cdot a^n = a^{m+n}$, dấu ngoặc chuẩn xác',
    prerequisites: ['P01'],
    quickLessonSummary: 'Công thức cốt lõi: $a^m \\cdot a^n = a^{m+n}$; $a^m : a^n = a^{m-n}$ ($a\\neq 0, m\\ge n$); $a^0 = 1$. Thứ tự: Lũy thừa → Nhân/Chia → Cộng/Trừ.',
    quickCheckQuestion: 'Tính giá trị $2^3 + 3 \\cdot 2^2$.',
    quickCheckAnswer: '20',
  },
  {
    id: 'S02',
    tier: 0,
    gradeRange: 'Lớp 6',
    name: 'Số nguyên âm & Quy tắc dấu ngoặc',
    shortDesc: 'Cộng trừ nhân chia số nguyên, đổi dấu khi phá ngoặc có dấu trừ',
    prerequisites: ['S01'],
    quickLessonSummary: 'Trước ngoặc là dấu trừ `−` thì PHẢI đổi dấu toàn bộ số hạng bên trong: $-(a - b) = -a + b$. Tích hai số cùng dấu ra dương, trái dấu ra âm.',
    quickCheckQuestion: 'Tính giá trị $(-5) - (-12) + (-3)$.',
    quickCheckAnswer: '4',
  },
  {
    id: 'S03',
    tier: 0,
    gradeRange: 'Lớp 6–7',
    name: 'Phân số & Số hữu tỉ',
    shortDesc: 'Rút gọn, chia phân số bằng nhân nghịch đảo, số thập phân',
    prerequisites: ['S02'],
    quickLessonSummary: 'Chia hai phân số: $\\dfrac{a}{b} : \\dfrac{c}{d} = \\dfrac{a}{b} \\cdot \\dfrac{d}{c}$. Luôn rút gọn tối giản trước khi nhân để tránh số lớn.',
    quickCheckQuestion: 'Tính $\\dfrac{2}{3} : \\dfrac{4}{9}$ (nhập dạng a/b hoặc số thập phân).',
    quickCheckAnswer: '3/2',
  },
  {
    id: 'S04',
    tier: 0,
    gradeRange: 'Lớp 7',
    name: 'Tỉ lệ thức & Đại lượng tỉ lệ',
    shortDesc: 'Nhân chéo $ad = bc$, tính chất dãy tỉ số bằng nhau',
    prerequisites: ['S03'],
    quickLessonSummary: 'Từ $\\dfrac{a}{b} = \\dfrac{c}{d} \\Rightarrow a\\cdot d = b\\cdot c$. Dãy tỉ số bằng nhau: $\\dfrac{a}{b} = \\dfrac{c}{d} = \\dfrac{a+c}{b+d}$.',
    quickCheckQuestion: 'Tìm $x$ biết $\\dfrac{x}{6} = \\dfrac{5}{3}$.',
    quickCheckAnswer: '10',
  },

  // Tier 1: Core Algebra & Geometry THCS
  {
    id: 'S05',
    tier: 1,
    gradeRange: 'Lớp 7–8',
    name: 'Đơn thức, Đa thức & Nhân đa thức',
    shortDesc: 'Thu gọn đồng dạng, nhân phân phối không sót dấu',
    prerequisites: ['S02'],
    quickLessonSummary: 'Chỉ cộng/trừ các đơn thức ĐỒNG DẠNG (cùng phần biến và số mũ). Khi nhân $(A+B)(C+D) = AC + AD + BC + BD$.',
    quickCheckQuestion: 'Rút gọn $3x^2 - 5x + 2x^2 + 5x$ tại $x = 2$.',
    quickCheckAnswer: '20',
  },
  {
    id: 'S06',
    tier: 1,
    gradeRange: 'Lớp 8',
    name: '7 Hằng đẳng thức đáng nhớ',
    shortDesc: '$(a\\pm b)^2$, $a^2-b^2$, $(a\\pm b)^3$, $a^3\\pm b^3$',
    prerequisites: ['S05'],
    quickLessonSummary: 'Cạm bẫy hay sai nhất: $(a+b)^2 = a^2 + 2ab + b^2$ (KHÔNG ĐƯỢC thiếu $2ab$!). Hiệu hai bình phương: $a^2 - b^2 = (a-b)(a+b)$.',
    quickCheckQuestion: 'Tính nhanh $101^2 - 99^2$.',
    quickCheckAnswer: '400',
  },
  {
    id: 'S07',
    tier: 1,
    gradeRange: 'Lớp 8',
    name: 'Phân tích đa thức thành nhân tử',
    shortDesc: 'Đặt nhân tử chung, dùng HĐT, nhóm hạng tử, tách hạng tử bậc 2',
    prerequisites: ['S06'],
    quickLessonSummary: 'Quy trình 3 bước vàng: (1) Đặt nhân tử chung trước → (2) Nhìn Hằng đẳng thức → (3) Nhóm hoặc tách $bx$ theo tích $a\\cdot c$.',
    quickCheckQuestion: 'Phương trình $x^2 - 5x + 6 = 0$ có tổng hai nghiệm bằng bao nhiêu?',
    quickCheckAnswer: '5',
  },
  {
    id: 'S08',
    tier: 1,
    gradeRange: 'Lớp 9',
    name: 'Căn bậc hai & Biến đổi căn thức',
    shortDesc: 'Điều kiện $\\sqrt{A}$ có nghĩa ($A\\ge 0$), $\\sqrt{A^2}=|A|$, trục căn thức',
    prerequisites: ['S06'],
    quickLessonSummary: 'Bẫy chí tử: $\\sqrt{A^2} = |A|$ chứ không phải luôn bằng $A$! Luôn kiểm tra điều kiện biểu thức trong căn $\\ge 0$.',
    quickCheckQuestion: 'Tính giá trị $\\sqrt{(-7)^2} + \\sqrt{9}$.',
    quickCheckAnswer: '10',
  },

  // Tier 2: Equations, Functions & Plane Geometry
  {
    id: 'S09',
    tier: 2,
    gradeRange: 'Lớp 9',
    name: 'Hệ phương trình bậc nhất hai ẩn',
    shortDesc: 'Phương pháp thế, cộng đại số & giải bài toán thực tế',
    prerequisites: ['S05'],
    quickLessonSummary: 'Cân bằng hệ số của $x$ hoặc $y$ để cộng/trừ triệt tiêu 1 ẩn, tìm ẩn còn lại rồi thay ngược kiểm tra cả hai phương trình.',
    quickCheckQuestion: 'Cho hệ $\\heva{x+y=10 \\\\ x-y=4}$. Tìm giá trị của $x$.',
    quickCheckAnswer: '7',
  },
  {
    id: 'S10',
    tier: 2,
    gradeRange: 'Lớp 9–10',
    name: 'Phương trình bậc hai & Hệ thức Vi-ét',
    shortDesc: 'Công thức $\\Delta = b^2 - 4ac$, tổng $S = -b/a$, tích $P = c/a$',
    prerequisites: ['S07', 'S08'],
    quickLessonSummary: 'Luôn kiểm tra $\\Delta \\ge 0$ trước khi áp dụng Vi-ét! $x_1+x_2=-\\dfrac{b}{a}$, $x_1 x_2 = \\dfrac{c}{a}$, $x_1^2+x_2^2 = S^2 - 2P$.',
    quickCheckQuestion: 'Phương trình $x^2 - 6x + 5 = 0$ có giá trị biệt thức $\\Delta$ bằng bao nhiêu?',
    quickCheckAnswer: '16',
  },
  {
    id: 'S11',
    tier: 2,
    gradeRange: 'Lớp 8–9',
    name: 'Hàm số bậc nhất & Đồ thị đường thẳng',
    shortDesc: 'Hệ số góc $a$, đồng biến/nghịch biến, song song & cắt nhau',
    prerequisites: ['S09'],
    quickLessonSummary: 'Đường thẳng $y = ax + b$ ($a \\neq 0$): $a > 0$ đồng biến, $a < 0$ nghịch biến. Hai đường thẳng song song khi $a = a\'$ và $b \\neq b\'$.',
    quickCheckQuestion: 'Đường thẳng $y = 2x - 3$ cắt trục tung tại điểm có tung độ bằng bao nhiêu?',
    quickCheckAnswer: '-3',
  },
  {
    id: 'S12',
    tier: 2,
    gradeRange: 'Lớp 7–8',
    name: 'Góc, Đường thẳng song song & Tam giác bằng nhau',
    shortDesc: 'So le trong, đồng vị, tổng 3 góc $180^\\circ$, các trường hợp bằng nhau',
    prerequisites: ['S01'],
    quickLessonSummary: 'Tổng 3 góc trong một tam giác luôn bằng $180^\\circ$. Hai góc kề bù có tổng bằng $180^\\circ$.',
    quickCheckQuestion: 'Tam giác $ABC$ có $\\widehat{A}=50^\\circ, \\widehat{B}=60^\\circ$. Tính số đo $\\widehat{C}$ (chỉ nhập số).',
    quickCheckAnswer: '70',
  },
  {
    id: 'S13',
    tier: 2,
    gradeRange: 'Lớp 8–9',
    name: 'Định lý Pytago, Tam giác đồng dạng & Hệ thức lượng',
    shortDesc: '$a^2+b^2=c^2$, tỉ số đồng dạng, đường cao tam giác vuông',
    prerequisites: ['S04', 'S08', 'S12'],
    quickLessonSummary: 'Tam giác vuông cạnh góc vuông $a,b$ và cạnh huyền $c$: $c = \\sqrt{a^2+b^2}$, đường cao $h = \\dfrac{ab}{c}$.',
    quickCheckQuestion: 'Tam giác vuông có hai cạnh góc vuông là $6$ và $8$. Tính độ dài cạnh huyền.',
    quickCheckAnswer: '10',
  },

  // Tier 3: Grade 9–10 Bridge
  {
    id: 'S14',
    tier: 3,
    gradeRange: 'Lớp 9–10',
    name: 'Tỉ số lượng giác & Hệ thức lượng trong tam giác',
    shortDesc: '$\\sin, \\cos, \\tan, \\cot$, định lý Sin, định lý Côsin',
    prerequisites: ['S13'],
    quickLessonSummary: 'Nhớ mẹo: Sin đi học (Đối/Huyền), Cos không hư (Kề/Huyền), Tan đoàn kết (Đối/Kề). Hệ thức $\\sin^2\\alpha + \\cos^2\\alpha = 1$.',
    quickCheckQuestion: 'Cho $\\sin\\alpha = 0,6$ ($0^\\circ < \\alpha < 90^\\circ$). Tính $\\cos\\alpha$.',
    quickCheckAnswer: '0,8',
  },
  {
    id: 'S15',
    tier: 3,
    gradeRange: 'Lớp 10',
    name: 'Xét dấu nhị thức, tam thức & Bất phương trình',
    shortDesc: 'Trong trái ngoài cùng, giải BPT bậc hai',
    prerequisites: ['S10'],
    quickLessonSummary: 'Tam thức $ax^2+bx+c$ có 2 nghiệm $x_1 < x_2$: TRONG khoảng hai nghiệm TRÁI dấu $a$, NGOÀI khoảng hai nghiệm CÙNG dấu $a$.',
    quickCheckQuestion: 'Có bao nhiêu số nguyên thỏa mãn $x^2 - 4 \\le 0$?',
    quickCheckAnswer: '5',
  },
  {
    id: 'S16',
    tier: 3,
    gradeRange: 'Lớp 10',
    name: 'Hàm số bậc hai & Parabol',
    shortDesc: 'Tọa độ đỉnh $I(-\\frac{b}{2a}; -\\frac{\\Delta}{4a})$, trục đối xứng, GTLN–GTNN',
    prerequisites: ['S10', 'S11'],
    quickLessonSummary: 'Parabol $y = ax^2+bx+c$ có hoành độ đỉnh $x_I = -\\dfrac{b}{2a}$. Với $a>0$ bề lõm quay lên (đạt GTNN tại đỉnh); $a<0$ quay xuống.',
    quickCheckQuestion: 'Tìm hoành độ đỉnh của parabol $y = x^2 - 6x + 5$.',
    quickCheckAnswer: '3',
  },

  // Tier 4: THPT Grade 11–12 Mastery Extension
  {
    id: 'S17',
    tier: 4,
    gradeRange: 'Lớp 11–12',
    name: 'Đạo hàm, Cực trị & Khảo sát hàm số',
    shortDesc: 'Tính $y\'$, bảng biến thiên, tiệm cận, GTLN–GTNN trên đoạn',
    prerequisites: ['S15', 'S16'],
    quickLessonSummary: 'Quy trình 4 bước khảo sát: (1) TXĐ → (2) Tính $y\'$ và giải $y\'=0$ → (3) Lập BBT xét dấu $y\'$ → (4) Kết luận đơn điệu & cực trị.',
    quickCheckQuestion: 'Hàm số $y = x^3 - 3x + 2$ có bao nhiêu điểm cực trị?',
    quickCheckAnswer: '2',
  },
  {
    id: 'S18',
    tier: 4,
    gradeRange: 'Lớp 12',
    name: 'Nguyên hàm, Tích phân & Ứng dụng diện tích – thể tích',
    shortDesc: 'Bảng nguyên hàm cơ bản, tính tích phân Newton–Leibniz',
    prerequisites: ['S17'],
    quickLessonSummary: 'Công thức nền: $\\int x^n\\,\\mathrm{d}x = \\dfrac{x^{n+1}}{n+1}+C$. Tích phân $\\int_a^b f(x)\\,\\mathrm{d}x = F(b) - F(a)$.',
    quickCheckQuestion: 'Tính tích phân $\\int_0^2 3x^2\\,\\mathrm{d}x$.',
    quickCheckAnswer: '8',
  },
  {
    id: 'S19',
    tier: 4,
    gradeRange: 'Lớp 11–12',
    name: 'Hình học Không gian & Hệ tọa độ Oxyz',
    shortDesc: 'Góc, khoảng cách, phương trình mặt phẳng – đường thẳng – mặt cầu',
    prerequisites: ['S13', 'S14'],
    quickLessonSummary: 'Mặt phẳng $Ax+By+Cz+D=0$ có vectơ pháp tuyến $\\vec{n}=(A;B;C)$. Khoảng cách từ $M(x_0;y_0;z_0)$ là $\\dfrac{|Ax_0+By_0+Cz_0+D|}{\\sqrt{A^2+B^2+C^2}}$.',
    quickCheckQuestion: 'Tính độ dài vectơ $\\vec{u} = (3; 4; 0)$.',
    quickCheckAnswer: '5',
  },
  {
    id: 'S20',
    tier: 4,
    gradeRange: 'Lớp 10–12',
    name: 'Tổ hợp, Xác suất có điều kiện & Thống kê ghép nhóm',
    shortDesc: 'Quy tắc đếm, công thức Bayes, tứ phân vị & độ lệch chuẩn',
    prerequisites: ['S03'],
    quickLessonSummary: 'Xác suất có điều kiện: $P(A|B) = \\dfrac{P(A\\cap B)}{P(B)}$ ($P(B)>0$). Quy tắc cộng áp dụng cho biến cố xung khắc.',
    quickCheckQuestion: 'Gieo một con xúc xắc cân đối. Có bao nhiêu kết quả thuận lợi cho biến cố ra mặt chẵn?',
    quickCheckAnswer: '3',
  },
];

export const SKILL_MAP: Record<string, SkillNode> = Object.fromEntries(
  KNOWLEDGE_GRAPH.map((s) => [s.id, s])
);

/**
 * Finds the true ROOT foundational bottlenecks by traversing prerequisite edges.
 * A skill is a root bottleneck if it is `gap` or `shaky` AND none of its prerequisites
 * are themselves `gap` (so the student fixes the deepest root first!).
 */
export function findRootBottlenecks(
  mastery: Record<string, MasteryLevel>,
  maxGrade = 12
): SkillNode[] {
  const maxTier = maxGrade <= 5 ? 0 : maxGrade <= 7 ? 1 : maxGrade <= 9 ? 2 : maxGrade === 10 ? 3 : 4;
  const scoped = KNOWLEDGE_GRAPH.filter((s) => s.tier <= maxTier);

  const isWeak = (id: string) => {
    const m = mastery[id];
    return m === 'gap' || m === 'shaky';
  };

  const roots = scoped.filter((node) => {
    if (!isWeak(node.id)) return false;
    return !node.prerequisites.some((pre) => mastery[pre] === 'gap');
  });

  // Prioritize deeper tiers & explicit 'gap' over 'shaky'
  return roots.sort((a, b) => {
    const aGap = mastery[a.id] === 'gap' ? 0 : 1;
    const bGap = mastery[b.id] === 'gap' ? 0 : 1;
    if (aGap !== bGap) return aGap - bGap;
    return a.tier - b.tier;
  });
}

/**
 * Computes the 4 Obstacle Stages of MY STUDENTS TBS:
 *  1: Mất gốc sâu (>=3 gap skills)
 *  2: Đang vá nền tảng (1-2 gap skills or >=3 shaky)
 *  3: Đang củng cố vững cơ bản (0 gap, 1-2 shaky)
 *  4: Thoát nhóm yếu / Bứt phá (0 gap, 0 shaky)
 */
export function computeObstacleStage(mastery: Record<string, MasteryLevel>): 1 | 2 | 3 | 4 {
  const vals = Object.values(mastery);
  if (vals.length === 0) return 2;
  const gaps = vals.filter((v) => v === 'gap').length;
  const shakies = vals.filter((v) => v === 'shaky').length;
  if (gaps >= 3) return 1;
  if (gaps >= 1 || shakies >= 3) return 2;
  if (shakies >= 1) return 3;
  return 4;
}

export function generateWeeklyRoadmapFromBottlenecks(
  mastery: Record<string, MasteryLevel>,
  grade = 12
): WeeklyTaskItem[] {
  const roots = findRootBottlenecks(mastery, grade).slice(0, 4);
  if (roots.length === 0) {
    const fallback = KNOWLEDGE_GRAPH.find((s) => s.id === (grade >= 11 ? 'S17' : 'S10'))!;
    return [
      {
        id: `wk_${Date.now()}_1`,
        weekLabel: 'Tuần 1',
        skillId: fallback.id,
        skillName: fallback.name,
        step1CardDone: false,
        step2DrillDone: false,
        step3MiniCheckScore: null,
        teacherNote: 'Củng cố nâng cao & luyện đề tốc độ.',
      },
    ];
  }

  return roots.map((node, idx) => ({
    id: `wk_${Date.now()}_${idx + 1}`,
    weekLabel: `Tuần ${idx + 1}`,
    skillId: node.id,
    skillName: node.name,
    step1CardDone: false,
    step2DrillDone: false,
    step3MiniCheckScore: null,
    teacherNote: `Vá nút thắt gốc ${node.id} (${node.gradeRange}) trước khi học chương mới.`,
  }));
}
