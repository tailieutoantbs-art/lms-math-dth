import { useEffect, useMemo, useState, type CSSProperties, type FormEvent, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { assetUrl } from '@core/assetUrl';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Bell,
  BookOpen,
  BookOpenCheck,
  Bot,
  Box,
  Calculator,
  CalendarDays,
  Compass,
  Cpu,
  Database,
  ExternalLink,
  FileCode2,
  FileText,
  Film,
  FolderOpen,
  Gamepad2,
  Globe2,
  GraduationCap,
  HardDrive,
  Home,
  Layers,
  Link2,
  Megaphone,
  PenTool,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  Trophy,
  Wand2,
  X,
} from 'lucide-react';
import { useAuth } from '@core/auth/AuthContext';
import type { GradedStudentRecord } from '@core/exam/scoringEngine';
import type { ZoneId } from '@core/navigation/zones';
import {
  BankQStaticManifestSchema,
  type BankQStaticManifest,
  type UnifiedQuestion,
} from '@core/schemas';
import { recordQuotaEvent } from '@core/storage/quotaTelemetry';
import { UNIFIED_STORAGE_REGISTRY } from '@core/storage/storageArchitecture';
import { HandbookSkillsPanel } from '@zones/community/HandbookSkillsPanel';
import { InfographicStudioPanel } from '@zones/community/InfographicStudioPanel';
import { MathText } from './MathText';
import { PortalLeaderboardPanel } from './PortalLeaderboardPanel';
import { Tilt3D } from './Tilt3D';
import { ZONE_VISUALS } from './themeSettings';

type PortalSubTab = 'home' | 'library' | 'leaderboard' | 'board' | 'links' | 'guide';
type LinkCategory = 'all' | 'ai' | 'stem' | 'docs' | 'tbs';
type LinkIconKey =
  | 'calculator'
  | 'box3d'
  | 'bot'
  | 'wand'
  | 'grad'
  | 'book'
  | 'pdf'
  | 'code'
  | 'drive'
  | 'folder'
  | 'exam'
  | 'link';

interface PortalLinkItem {
  title: string;
  url: string;
  desc: string;
  category: Exclude<LinkCategory, 'all'>;
  icon: LinkIconKey;
}

interface OverviewDashboardProps {
  onOpenZone: (zone: ZoneId) => void;
  onLaunchExamCode?: (code: string) => void;
  zone2Grades?: GradedStudentRecord[];
}

const ICON_CONFIG: Record<
  LinkIconKey,
  { label: string; Icon: typeof Calculator; c1: string; c2: string }
> = {
  calculator: { label: 'Máy tính / Đồ thị', Icon: Calculator, c1: '#0284c7', c2: '#38bdf8' },
  box3d: { label: 'Hình học 3D', Icon: Box, c1: '#0d9488', c2: '#22d3ee' },
  bot: { label: 'AI / Trợ lý ảo', Icon: Bot, c1: '#7c3aed', c2: '#c084fc' },
  wand: { label: 'AI Giáo án', Icon: Wand2, c1: '#d946ef', c2: '#f472b6' },
  grad: { label: 'Giải đề THPT', Icon: GraduationCap, c1: '#4f46e5', c2: '#818cf8' },
  book: { label: 'Sách giáo khoa', Icon: BookOpen, c1: '#059669', c2: '#34d399' },
  pdf: { label: 'PDF / Tài liệu', Icon: FileText, c1: '#e11d48', c2: '#fb7185' },
  code: { label: 'LaTeX / Markdown', Icon: FileCode2, c1: '#2563eb', c2: '#4f46e5' },
  drive: { label: 'Google Drive', Icon: HardDrive, c1: '#d97706', c2: '#fb923c' },
  folder: { label: 'Ngân hàng đề', Icon: FolderOpen, c1: '#0f766e', c2: '#10b981' },
  exam: { label: 'Làm kiểm tra', Icon: PenTool, c1: '#ea580c', c2: '#f59e0b' },
  link: { label: 'Liên kết web', Icon: Compass, c1: '#475569', c2: '#64748b' },
};

const DEFAULT_LINKS: PortalLinkItem[] = [
  { title: 'Máy tính Desmos', url: 'https://www.desmos.com/calculator', desc: 'Khảo sát hàm số, vẽ đồ thị 2D tương tác siêu mượt', category: 'stem', icon: 'calculator' },
  { title: 'GeoGebra 3D Graphing', url: 'https://www.geogebra.org/3d', desc: 'Vẽ hình học không gian 3D & mặt phẳng trực quan', category: 'stem', icon: 'box3d' },
  { title: 'Sách Giáo Khoa Toán KNTT (1–12)', url: 'https://hanhtrangso.nxbgd.vn/', desc: 'Học liệu điện tử chính thức Bộ GD&ĐT (Hành Trang Số)', category: 'docs', icon: 'book' },
  { title: 'GIẢI TOÁN (Gemini AI)', url: 'https://gemini.google.com/gem/6d15b22593eb', desc: 'Trợ lý AI chuyên giải toán & hướng dẫn từng bước', category: 'ai', icon: 'bot' },
  { title: 'TRỢ LÍ GA THPT', url: 'https://gemini.google.com/gem/4bb8fbceb873', desc: 'Trợ lý AI hỗ trợ soạn giáo án & kế hoạch bài dạy THPT', category: 'ai', icon: 'wand' },
  { title: 'GIẢI ĐỀ THPT', url: 'https://gemini.google.com/gem/12vf68g60eb', desc: 'Trợ lý AI phân tích & giải chi tiết đề thi tốt nghiệp THPT', category: 'ai', icon: 'grad' },
  { title: 'PDF Convert (1AI)', url: 'https://hotrohoctap.com/1ai/40pdf', desc: 'Chuyển đổi PDF sang Word/LaTeX nhanh cho giáo viên', category: 'docs', icon: 'pdf' },
  { title: 'Chuyển đổi Markdown', url: 'https://dayhoc.id.vn/1chd/4markdown.html', desc: 'Chuyển đổi định dạng Markdown / LaTeX chuẩn học liệu', category: 'docs', icon: 'code' },
  { title: 'Overleaf Online LaTeX', url: 'https://www.overleaf.com/', desc: 'Biên dịch gói ex_test.sty thành PDF trực tuyến sắc nét', category: 'stem', icon: 'code' },
  { title: 'GDRhungtbs (Google Drive)', url: 'https://drive.google.com/drive/home', desc: 'Kho lưu trữ tài liệu giảng dạy & đề thi Google Drive', category: 'tbs', icon: 'drive' },
  { title: 'Kho Đề & Ngân hàng TBS', url: '#authoring', desc: 'Truy cập nhanh ngân hàng BankQ K1–K12 chuẩn GDPT 2018', category: 'tbs', icon: 'folder' },
  { title: 'Vào Phòng Thi Online TBS', url: '#exam-grading', desc: 'Làm bài kiểm tra trực tuyến, nhận kết quả & lời giải tức thì', category: 'tbs', icon: 'exam' },
];

const CATEGORY_LABELS: Record<LinkCategory, string> = {
  all: 'Tất cả',
  ai: 'AI & Trợ lý',
  stem: 'Đồ thị & STEM',
  docs: 'Tài liệu & SGK',
  tbs: 'Hệ sinh thái TBS',
};

const LINKS_STORAGE_KEY = 'tbs_v5_global_links';
const NOTICE_STORAGE_KEY = 'tbs_v4_notice_board_v1';
const EVENTS_STORAGE_KEY = 'tbs_v5_board_events';

const DEFAULT_NOTICE = `📢 CHÀO MỪNG ĐẾN VỚI HỆ SINH THÁI TOÁN HỌC EDUMATH TBS — CLB VUI HỌC TOÁN TBS

• Ngân hàng câu hỏi chuẩn GDPT 2018 & CV 7991 phủ đủ 12/12 khối (Khối 1–12), hỗ trợ soạn đề, trộn đa mã và xuất Word/LaTeX.
• Học sinh vào trực tiếp Phòng Thi Online, 8 Vũ trụ Game 3D, 14 Game Lớp học & Đua Vịt, hoặc Phòng Lab 3D Oxyz ngay từ trang chủ.
• Giáo viên tải bộ 3 AI Skill (Gemini/ChatGPT/Claude) & gói ex_test.sty tại tab "Sổ tay & Gói Skill AI".
• Tra cứu điểm & Bảng Vàng 3D theo Toàn trường, Khối, Lớp và Cá nhân tại tab "Tra cứu & Bảng Vàng".`;

const DEFAULT_EVENTS = `Thi thử THPT Toán 12 chuẩn CV 7991 (Đủ MC · TF · SA)
Đấu trường Game Show 3D & Boss Raid cuối tuần CLB TBS
Cập nhật Kho Infographic A4 sơ đồ tư duy Toán K6–K12
Workshop Giáo viên: Ứng dụng 13 AI Skills & LaTeX Pro`;

function getHostname(url: string): string {
  if (url.startsWith('#')) return 'Nội bộ EDUMATH TBS';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function OverviewDashboard({
  onOpenZone,
  onLaunchExamCode,
  zone2Grades = [],
}: OverviewDashboardProps) {
  const { isAuthenticated, isStaff, isFreeCandidate } = useAuth();
  const isTeacher = isAuthenticated && isStaff;

  const [portalTab, setPortalTab] = useState<PortalSubTab>('home');
  const [manifest, setManifest] = useState<BankQStaticManifest | null>(null);
  const [selectedGrade, setSelectedGrade] = useState<number>(12);
  const [sampleQuestions, setSampleQuestions] = useState<UnifiedQuestion[]>([]);
  const [examCode, setExamCode] = useState('');

  // Notice Board state (2-column v4-unified parity)
  const [noticeText, setNoticeText] = useState(() => {
    try {
      return localStorage.getItem(NOTICE_STORAGE_KEY) || DEFAULT_NOTICE;
    } catch {
      return DEFAULT_NOTICE;
    }
  });
  const [boardEvents, setBoardEvents] = useState(() => {
    try {
      return localStorage.getItem(EVENTS_STORAGE_KEY) || DEFAULT_EVENTS;
    } catch {
      return DEFAULT_EVENTS;
    }
  });
  const [editingNotice, setEditingNotice] = useState(false);
  const [noticeSavedToast, setNoticeSavedToast] = useState(false);

  // Links Directory state (CRUD parity with v4-unified)
  const [links, setLinks] = useState<PortalLinkItem[]>(() => {
    try {
      const saved = localStorage.getItem(LINKS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as PortalLinkItem[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_LINKS;
  });
  const [linkCat, setLinkCat] = useState<LinkCategory>('all');
  const [linkQuery, setLinkQuery] = useState('');
  const [linksModalOpen, setLinksModalOpen] = useState(false);
  const [draftLinks, setDraftLinks] = useState<PortalLinkItem[]>([]);
  const [editingLinkIdx, setEditingLinkIdx] = useState<number>(-1);
  const [linkForm, setLinkForm] = useState<PortalLinkItem>({
    title: '',
    url: '',
    desc: '',
    category: 'ai',
    icon: 'link',
  });

  useEffect(() => {
    fetch(UNIFIED_STORAGE_REGISTRY.layer2_staticCdn.manifestPath)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        const parsed = BankQStaticManifestSchema.safeParse(data);
        if (parsed.success) {
          setManifest(parsed.data);
          recordQuotaEvent('staticCdnHits', 1);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (portalTab !== 'library') return;
    fetch(assetUrl(`data/bankq-k${selectedGrade}.json`))
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { questions?: UnifiedQuestion[] } | null) => {
        setSampleQuestions((data?.questions ?? []).slice(0, 6));
      })
      .catch(() => setSampleQuestions([]));
  }, [portalTab, selectedGrade]);

  const totalQ = manifest?.totalQuestions ?? 1647;

  const handleEnterExam = (e: FormEvent) => {
    e.preventDefault();
    if (onLaunchExamCode && examCode.trim()) {
      onLaunchExamCode(examCode.trim().toUpperCase());
    } else {
      onOpenZone('exam-grading');
    }
  };

  /** Nhấn vào bất kỳ vị trí nào trên thẻ 3D (trừ ô nhập / nút / liên kết bên trong) đều mở phân khu ngay */
  const handleCardClick = (zone: ZoneId) => (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, input, textarea, select, a, form')) return;
    onOpenZone(zone);
  };

  const filteredLinks = useMemo(() => {
    const q = linkQuery.trim().toLowerCase();
    return links.filter((lk) => {
      if (linkCat !== 'all' && lk.category !== linkCat) return false;
      if (q && !`${lk.title} ${lk.desc} ${lk.url}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [links, linkCat, linkQuery]);

  const eventLines = useMemo(
    () => boardEvents.split('\n').map((s) => s.trim()).filter(Boolean),
    [boardEvents]
  );

  const handleSaveBoard = () => {
    try {
      localStorage.setItem(NOTICE_STORAGE_KEY, noticeText);
      localStorage.setItem(EVENTS_STORAGE_KEY, boardEvents);
    } catch {
      // ignore
    }
    setEditingNotice(false);
    setNoticeSavedToast(true);
    setTimeout(() => setNoticeSavedToast(false), 3200);
  };

  const appendNoticeSnippet = (snippet: string) => {
    setNoticeText((prev) => `${prev.trimEnd()}\n${snippet}`);
  };

  const openLinksManager = (editIndex = -1) => {
    setDraftLinks(links.map((l) => ({ ...l })));
    setEditingLinkIdx(editIndex);
    if (editIndex >= 0 && links[editIndex]) {
      setLinkForm({ ...links[editIndex]! });
    } else {
      setLinkForm({ title: '', url: '', desc: '', category: 'ai', icon: 'link' });
    }
    setLinksModalOpen(true);
  };

  const handleAddOrUpdateDraftLink = (e: FormEvent) => {
    e.preventDefault();
    if (!linkForm.title.trim() || !linkForm.url.trim()) return;
    const item: PortalLinkItem = {
      ...linkForm,
      title: linkForm.title.trim(),
      url: linkForm.url.trim(),
      desc: linkForm.desc.trim() || `Truy cập nhanh tại ${getHostname(linkForm.url.trim())}`,
    };
    if (editingLinkIdx >= 0) {
      setDraftLinks((prev) => prev.map((x, i) => (i === editingLinkIdx ? item : x)));
      setEditingLinkIdx(-1);
    } else {
      setDraftLinks((prev) => [...prev, item]);
    }
    setLinkForm({ title: '', url: '', desc: '', category: 'ai', icon: 'link' });
  };

  const handleSaveAllLinks = () => {
    setLinks(draftLinks);
    try {
      localStorage.setItem(LINKS_STORAGE_KEY, JSON.stringify(draftLinks));
    } catch {
      // ignore
    }
    setLinksModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* ===================== THANH TAB TRANG CHỦ 3D ===================== */}
      <div role="tablist" className="flex flex-wrap items-center gap-2 pb-0.5">
        {(
          [
            { id: 'home', label: 'Tổng quan', Icon: Home },
            { id: 'library', label: 'Kho BankQ & Infographic', Icon: FolderOpen },
            { id: 'leaderboard', label: 'Tra cứu & Bảng Vàng', Icon: Trophy },
            { id: 'board', label: 'Bảng Tin CLB', Icon: Bell },
            { id: 'links', label: 'Danh bạ Liên kết', Icon: Link2 },
            { id: 'guide', label: 'Sổ tay & Gói Skill AI', Icon: BookOpen },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = portalTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setPortalTab(id)}
              className={`tbs-tab ${active ? 'is-active' : ''}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* ===================== TAB 1: HERO + 6 THẺ PHÂN KHU 3D ===================== */}
      {portalTab === 'home' && (
        <div className="tbs-fade-up space-y-7">
          <section className="tbs-hero-arena rounded-3xl p-6 text-white sm:p-8 lg:p-9">
            <div className="tbs-hero-grid" />

            <div className="relative z-10 grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-4">
              {/* Trái: Tiêu đề & 4 thẻ chỉ số 3D */}
              <div className="space-y-4 lg:col-span-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/12 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
                    <Cpu className="h-3.5 w-3.5 text-amber-300" />
                    GDPT 2018 · CV 7991 · KaTeX · Three.js
                  </span>
                </div>

                <h1 className="tbs-display text-3xl font-black leading-[1.15] sm:text-4xl xl:text-[42px]">
                  Hệ Sinh Thái Toán Học TBS
                </h1>

                <p className="text-sm leading-relaxed text-slate-100/90">
                  Không gian dạy học &amp; khảo thí Toán liên cấp <strong className="text-white">K1–K12</strong>:
                  Phòng thi &amp; Chấm OMR/AI, <strong className="text-white">8 Vũ trụ 3D + 14 Game Lớp học</strong>,
                  Studio LaTeX, <strong className="text-white">Hồ sơ HS 360° &amp; Vá gốc FSRS</strong>,{' '}
                  <strong className="text-white">Video STEM</strong> &amp; <strong className="text-white">Lab 3D Oxyz</strong>.
                </p>

                <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-4">
                  {[
                    { val: `${totalQ.toLocaleString('vi-VN')} Câu`, sub: 'Đủ 12/12 Khối' },
                    { val: '22 Games', sub: '8 3D + 14 Lớp Học' },
                    { val: 'OMR + AI', sub: 'Chấm tự động' },
                    { val: 'PWA', sub: 'Học ngoại tuyến' },
                  ].map((stat) => (
                    <div key={stat.val} className="tbs-hero-stat">
                      <div className="text-xs font-extrabold leading-tight text-white sm:text-sm">{stat.val}</div>
                      <div className="mt-0.5 truncate text-[10.5px] font-medium text-white/80">{stat.sub}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Giữa: Logo trường & 5 giá trị cốt lõi */}
              <div className="flex flex-col items-center py-2 text-center lg:col-span-4">
                <div className="relative z-10 inline-flex items-center gap-2 rounded-full border border-amber-200/40 bg-white/14 px-4 py-1.5 shadow-lg backdrop-blur-md">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_#fde047]" />
                  <span className="text-xs font-black tracking-wider text-amber-100 drop-shadow sm:text-[13px]">
                    TRƯỜNG TH - THCS - THPT THANH BÌNH
                  </span>
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_#fde047]" />
                </div>

                <div className="relative my-1 flex h-44 w-44 select-none items-center justify-center sm:h-48 sm:w-48">
                  <div className="tbs-halo-rays" />
                  <div className="tbs-halo-glow" />
                  <div className="tbs-halo-ring" />
                  <div className="relative z-10 flex h-28 w-28 items-center justify-center rounded-full bg-white p-2 shadow-[0_0_40px_rgba(254,240,138,0.65),0_12px_28px_rgba(15,23,42,0.45)] ring-4 ring-amber-200/80 transition-transform duration-500 hover:scale-105 sm:h-32 sm:w-32">
                    <img
                      src={assetUrl('logo.png')}
                      alt="Logo Trường TH - THCS - THPT Thanh Bình"
                      className="h-full w-full rounded-full object-contain"
                    />
                  </div>
                </div>

                <div className="relative z-10 max-w-md space-y-1.5">
                  <div className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-amber-200/90">
                    ✦ 5 Giá Trị Cốt Lõi · CLB Vui Học Toán TBS ✦
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {['Trung Thực', 'Trách nhiệm', 'Kỷ luật', 'Tôn trọng', 'Tiến bộ mỗi ngày'].map((val) => (
                      <span
                        key={val}
                        className="rounded-full border border-white/25 bg-white/15 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-sm backdrop-blur-md"
                      >
                        {val}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Phải: Công thức toán nổi */}
              <div className="pointer-events-none hidden select-none flex-col items-end gap-3.5 lg:col-span-3 lg:flex">
                <div className="tbs-float tbs-mono rounded-2xl border border-white/25 bg-white/12 px-4 py-2.5 text-xs font-bold text-cyan-100 shadow-xl backdrop-blur-md xl:text-sm">
                  ∫ f(x) dx = F(b) − F(a)
                </div>
                <div
                  className="tbs-float tbs-mono mr-4 rounded-2xl border border-white/25 bg-white/12 px-4 py-2.5 text-xs font-bold text-amber-100 shadow-xl backdrop-blur-md xl:text-sm"
                  style={{ animationDelay: '1.4s' }}
                >
                  y&apos; = 3ax² + 2bx + c = 0
                </div>
                <div
                  className="tbs-float tbs-mono rounded-2xl border border-white/25 bg-white/12 px-4 py-2.5 text-xs font-bold text-pink-100 shadow-xl backdrop-blur-md xl:text-sm"
                  style={{ animationDelay: '2.6s' }}
                >
                  P(A|B) = P(A∩B) / P(B)
                </div>
              </div>
            </div>
          </section>

          {/* 6 THẺ CHỨC NĂNG 3D NỔI BẬT */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {/* Thẻ 1: Phòng Thi, Trình Chiếu & Chấm Bài */}
            <Tilt3D
              c1={ZONE_VISUALS['exam-grading'].c1}
              c2={ZONE_VISUALS['exam-grading'].c2}
              onClick={handleCardClick('exam-grading')}
              className="flex cursor-pointer flex-col justify-between gap-4 p-6"
            >
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="tbs-cube">
                    <GraduationCap className="h-6 w-6" />
                  </div>
                  <span className="tbs-chip">GDPT 2018 · OMR &amp; AI</span>
                </div>
                <h2 className="tbs-display text-lg font-extrabold">Phòng Thi, Trình Chiếu &amp; Chấm Bài</h2>
                <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Phòng thi chống rời tab, Trình chiếu Whiteboard + Laser + Timer, Quét OMR đa mã đề, Chấm tự luận AI Vision &amp; In Phiếu A4.
                </p>
                <form onSubmit={handleEnterExam} className="space-y-2.5 pt-1">
                  <input
                    type="text"
                    value={examCode}
                    onChange={(e) => setExamCode(e.target.value)}
                    placeholder="Nhập Mã Phòng thi (trống = Vào ngay)..."
                    className="w-full rounded-xl border-2 px-3.5 py-2 text-xs font-bold uppercase tracking-wider outline-none transition focus:border-[var(--c1)]"
                    style={{ background: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
                  />
                  <button type="submit" className="tbs-btn-card w-full">
                    Vào Phòng Thi &amp; Chấm Ngay <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </Tilt3D>

            {/* Thẻ 2: Vũ Trụ Game 3D & 14 Game Lớp Học */}
            <Tilt3D
              c1={ZONE_VISUALS['gamification-3d'].c1}
              c2={ZONE_VISUALS['gamification-3d'].c2}
              onClick={handleCardClick('gamification-3d')}
              className="flex cursor-pointer flex-col justify-between gap-4 p-6"
            >
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="tbs-cube">
                    <Gamepad2 className="h-6 w-6" />
                  </div>
                  <span className="tbs-chip">8 3D + 14 GAMES LIVE</span>
                </div>
                <h2 className="tbs-display text-lg font-extrabold">Vũ Trụ Game 3D &amp; 14 Game Lớp Học</h2>
                <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  8 Vũ trụ Three.js K5–K12, Tiểu học 3D K1–K5, 14 Game Lớp học (Olympia, Kéo co, Đua xe/vịt/thuyền, Triệu phú, Zombie) &amp; Boss Raid 40+ HS.
                </p>
                <div className="flex items-center gap-2 pt-1">
                  {['sprites/trophy.png', 'sprites/duck.png', 'sprites/car.png', 'sprites/zombie.png'].map((src) => (
                    <img
                      key={src}
                      src={assetUrl(src)}
                      alt=""
                      className="h-10 w-10 rounded-xl object-contain p-1 shadow-sm"
                      style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                    />
                  ))}
                </div>
              </div>
              <button type="button" onClick={() => onOpenZone('gamification-3d')} className="tbs-btn-card w-full">
                Mở Vũ Trụ 3D &amp; 14 Game <ArrowRight className="h-4 w-4" />
              </button>
            </Tilt3D>

            {/* Thẻ 3: Studio GV, BankQ K1–12 & LaTeX Pro */}
            <Tilt3D
              c1={ZONE_VISUALS.authoring.c1}
              c2={ZONE_VISUALS.authoring.c2}
              onClick={handleCardClick('authoring')}
              className="flex cursor-pointer flex-col justify-between gap-4 p-6"
            >
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="tbs-cube">
                    <BookOpenCheck className="h-6 w-6" />
                  </div>
                  <span className="tbs-chip">{totalQ.toLocaleString('vi-VN')} CÂU · CV 7991</span>
                </div>
                <h2 className="tbs-display text-lg font-extrabold">Studio GV, BankQ K1–12 &amp; LaTeX Pro</h2>
                <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Ngân hàng câu hỏi có ảnh (Upload, Ctrl+V, SVG), kiểm toán CAS, Trộn đa mã Mulberry32, Hình 3D/BBT, 13 AI Skills &amp; xuất Word/TeX/Moodle.
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] font-bold">
                  {['Word .doc', 'LaTeX ex_test', 'CAS Verifier', '13 AI Skills'].map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg px-2.5 py-0.5"
                      style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <button type="button" onClick={() => onOpenZone('authoring')} className="tbs-btn-card w-full">
                {isTeacher ? 'Mở Ngân Hàng & Studio GV' : '🔒 Đăng nhập GV để mở Studio'} <ArrowRight className="h-4 w-4" />
              </button>
            </Tilt3D>

            {/* Thẻ 4: Hồ Sơ HS 360°, Vá Gốc & Phụ Huynh */}
            <Tilt3D
              c1={ZONE_VISUALS['student-lms'].c1}
              c2={ZONE_VISUALS['student-lms'].c2}
              onClick={handleCardClick('student-lms')}
              className="flex cursor-pointer flex-col justify-between gap-4 p-6"
            >
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="tbs-cube">
                    <Layers className="h-6 w-6" />
                  </div>
                  <span className="tbs-chip">FSRS · SOCRATIC · TT22/27</span>
                </div>
                <h2 className="tbs-display text-lg font-extrabold">Hồ Sơ HS 360°, Vá Gốc &amp; Phụ Huynh</h2>
                <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Bản đồ kiến thức 21 nút P01 &amp; S01–S20, Phòng học 3 Chặng + Khóa học sinh, Sổ tay Phục thù FSRS, Báo cáo tháng TT22/27 &amp; Chứng nhận A4.
                </p>
              </div>
              <button type="button" onClick={() => onOpenZone('student-lms')} className="tbs-btn-card w-full">
                {isAuthenticated ? 'Mở Quản Trị HS 360° & Vá Gốc' : '🔒 Đăng nhập để mở HS 360°'} <ArrowRight className="h-4 w-4" />
              </button>
            </Tilt3D>

            {/* Thẻ 5: Xưởng Video Bài Giảng STEM */}
            <Tilt3D
              c1={ZONE_VISUALS['video-stem'].c1}
              c2={ZONE_VISUALS['video-stem'].c2}
              onClick={handleCardClick('video-stem')}
              className="flex cursor-pointer flex-col justify-between gap-4 p-6"
            >
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="tbs-cube">
                    <Film className="h-6 w-6" />
                  </div>
                  <span className="tbs-chip">DTHCUT v3 · OPUS</span>
                </div>
                <h2 className="tbs-display text-lg font-extrabold">Xưởng Video Bài Giảng STEM</h2>
                <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Timeline 5 Track + 40 Undo, 7 Sub-Studios (Math Diff, Đồ thị tham số a, Whiteboard, Board10, Code/Patch, Voice), xuất WebM 1 chạm từ BankQ.
                </p>
              </div>
              <button type="button" onClick={() => onOpenZone('video-stem')} className="tbs-btn-card w-full">
                {isTeacher ? 'Mở Xưởng Video STEM' : '🔒 Đăng nhập GV để mở Video STEM'} <ArrowRight className="h-4 w-4" />
              </button>
            </Tilt3D>

            {/* Thẻ 6: Cộng Đồng, Lab 3D Oxyz & Quản Trị Cloud */}
            <Tilt3D
              c1={ZONE_VISUALS.community.c1}
              c2={ZONE_VISUALS.community.c2}
              onClick={handleCardClick('community')}
              className="flex cursor-pointer flex-col justify-between gap-4 p-6"
            >
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="tbs-cube">
                    <Globe2 className="h-6 w-6" />
                  </div>
                  <span className="tbs-chip">
                    <ShieldCheck className="h-3 w-3" /> LAB 3D &amp; CLOUD
                  </span>
                </div>
                <h2 className="tbs-display text-lg font-extrabold">Cộng Đồng, Lab 3D Oxyz &amp; Cloud</h2>
                <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Thư viện Mở (Clone 1 chạm), Hỏi–Đáp Socratic, Infographic A4, Phòng Lab Hình học 3D Oxyz &amp; Quản trị tài khoản, lưu trữ tập trung.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button type="button" onClick={() => onOpenZone('community')} className="tbs-btn-card px-3 text-[12.5px]">
                  Cộng Đồng &amp; Oxyz
                </button>
                <button type="button" onClick={() => onOpenZone('system')} className="tbs-btn-card is-ghost px-3 text-[12.5px]">
                  <Database className="h-3.5 w-3.5" /> {isTeacher ? 'Admin Cloud' : '🔒 Admin'}
                </button>
              </div>
            </Tilt3D>
          </div>
          {isFreeCandidate && (
            <div className="tbs-card border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs font-semibold text-amber-800 dark:text-amber-200">
              🎯 <strong>Bạn đang xem ở chế độ Khách / Thí sinh tự do:</strong> Bạn có thể vào <strong>Phòng Thi</strong> &amp; <strong>Vũ Trụ Game 3D</strong> để trải nghiệm ngay (không lưu kết quả). Để lưu điểm hoặc truy cập khu vực Giáo viên / Quản trị, vui lòng bấm <strong>Đăng nhập</strong> ở góc trên bên phải.
            </div>
          )}
        </div>
      )}

      {/* ===================== TAB 2: KHO BANKQ & INFOGRAPHIC A4 ===================== */}
      {portalTab === 'library' && (
        <div className="tbs-fade-up space-y-5">
          <section className="tbs-card space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="tbs-display text-base font-extrabold">
                  Kho Ngân hàng BankQ Liên cấp K1–K12 ({totalQ.toLocaleString('vi-VN')} câu)
                </h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Chọn nhanh khối lớp bên dưới để xem câu hỏi mẫu hoặc mở toàn bộ trong Studio GV.
                </p>
              </div>
              <button type="button" onClick={() => onOpenZone('authoring')} className="tbs-btn-primary px-4 py-2 text-xs">
                Mở toàn bộ BankQ &amp; Soạn đề →
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12">
              {Array.from({ length: 12 }, (_, idx) => idx + 1).map((g) => {
                const count = manifest?.grades[String(g)]?.count ?? 0;
                const active = selectedGrade === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setSelectedGrade(g)}
                    className={`tbs-grade-chip rounded-xl px-2 py-2 text-center ${active ? 'tbs-btn-primary' : ''}`}
                    style={!active ? { background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' } : undefined}
                  >
                    <div className="text-xs font-bold">Khối {g}</div>
                    <div className="tbs-mono text-sm font-black">{count}</div>
                  </button>
                );
              })}
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {sampleQuestions.map((q) => (
                <div
                  key={q.id}
                  className="tbs-card-interactive rounded-2xl p-4 text-xs"
                  style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="tbs-mono rounded-lg px-2 py-0.5 font-bold" style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}>
                      {q.id}
                    </span>
                    <span style={{ color: 'var(--text-muted)' }}>{q.type} · {q.level}</span>
                  </div>
                  <div className="text-sm"><MathText text={q.stem} /></div>
                </div>
              ))}
            </div>
          </section>

          <InfographicStudioPanel />
        </div>
      )}

      {/* ===================== TAB 3: TRA CỨU 4 PHẠM VI & BẢNG VÀNG 3D PODIUM ===================== */}
      {portalTab === 'leaderboard' && <PortalLeaderboardPanel zone2Grades={zone2Grades} />}

      {/* ===================== TAB 4: BẢNG TIN CHUYÊN MÔN 2 CỘT ===================== */}
      {portalTab === 'board' && (
        <div className="tbs-fade-up space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="tbs-cube shrink-0" style={{ '--c1': '#f59e0b', '--c2': '#ea580c' } as CSSProperties}>
                <Bell className="h-6 w-6" />
              </div>
              <div>
                <h2 className="tbs-display text-xl font-black">Bảng Tin Chuyên Môn TBS</h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Thông báo lịch kiểm tra, mã đề ôn tập &amp; cập nhật mới nhất của CLB Vui Học Toán TBS
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="tbs-card flex items-center gap-2 px-3.5 py-2 text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
                <CalendarDays className="h-4 w-4 text-indigo-500" />
                Hôm nay: {new Date().toLocaleDateString('vi-VN')}
              </div>
              {isTeacher && editingNotice && (
                <button
                  type="button"
                  onClick={() => setEditingNotice(false)}
                  className="tbs-pill-btn text-xs"
                >
                  Hủy
                </button>
              )}
              {isTeacher && (
                <button
                  type="button"
                  onClick={() => (editingNotice ? handleSaveBoard() : setEditingNotice(true))}
                  className="tbs-btn-gold inline-flex items-center gap-1.5 px-4 py-2 text-xs"
                >
                  {editingNotice ? <Save className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
                  {editingNotice ? 'Lưu & Xuất Bản Bảng Tin' : 'Biên soạn Bảng Tin'}
                </button>
              )}
            </div>
          </div>

          {noticeSavedToast && (
            <div className="rounded-2xl bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              ✓ Đã lưu &amp; xuất bản Bảng Tin Chuyên Môn TBS thành công!
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Cột trái: Tin đáng chú ý + Sự kiện sắp tới */}
            <div className="space-y-5">
              <div
                className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-orange-500 via-amber-500 to-amber-600 p-6 text-white shadow-xl"
                style={{ boxShadow: '0 var(--depth) 0 -1px #b45309, 0 20px 36px -18px rgba(245, 158, 11, 0.65)' }}
              >
                <Megaphone className="pointer-events-none absolute -bottom-4 -right-4 h-24 w-24 rotate-12 text-white/15" />
                <h3 className="relative z-10 mb-2 text-lg font-black uppercase tracking-wide">Tin Tức Đáng Chú Ý</h3>
                <p className="relative z-10 mb-4 text-[13px] leading-relaxed text-white/90">
                  Các thông báo quan trọng, lịch thi định kỳ và mã đề luyện tập mới nhất trong tuần.
                </p>
                <div className="relative z-10 rounded-2xl border border-white/30 bg-white/20 p-3.5 text-[13px] font-semibold backdrop-blur-sm">
                  Thường xuyên theo dõi bảng tin để không bỏ lỡ các kỳ thi thử và hoạt động CLB!
                </div>
              </div>

              <div className="tbs-card space-y-3.5 p-6">
                <h3 className="flex items-center gap-2 border-b pb-2.5 text-base font-extrabold" style={{ borderColor: 'var(--border-subtle)' }}>
                  <CalendarDays className="h-4 w-4 text-rose-500" /> Sự Kiện Sắp Tới
                </h3>
                {editingNotice ? (
                  <textarea
                    value={boardEvents}
                    onChange={(e) => setBoardEvents(e.target.value)}
                    rows={5}
                    placeholder="Mỗi dòng là một sự kiện..."
                    className="w-full rounded-xl p-3 text-xs outline-none"
                    style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-strong)' }}
                  />
                ) : (
                  <ul className="space-y-3">
                    {eventLines.map((ev, i) => {
                      const dots = ['bg-emerald-500', 'bg-indigo-500', 'bg-rose-500', 'bg-amber-500', 'bg-violet-500'];
                      return (
                        <li key={i} className="flex items-start gap-2.5 text-[13px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                          <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${dots[i % dots.length]}`} />
                          <span>{ev}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>

            {/* Cột phải: Nội dung Bảng Tin chính */}
            <div className="lg:col-span-2">
              <div className="tbs-card relative flex h-full flex-col overflow-hidden p-6 sm:p-8">
                <div className="absolute right-0 top-0 flex items-center gap-1.5 rounded-bl-2xl bg-gradient-to-r from-indigo-600 to-sky-500 px-5 py-2 text-xs font-extrabold uppercase tracking-wider text-white shadow">
                  <Bell className="h-3.5 w-3.5" /> Tin Tuần / Tháng
                </div>
                <div className="flex-1 pt-6">
                  {editingNotice ? (
                    <div className="space-y-3">
                      {/* Thanh công cụ chèn nhanh chuẩn v4-unified */}
                      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border p-2 text-[11px]" style={{ background: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}>
                        <span className="px-1 font-extrabold" style={{ color: 'var(--text-muted)' }}>Chèn nhanh:</span>
                        <button
                          type="button"
                          onClick={() => appendNoticeSnippet('• Mã đề ôn tập tuần này: **T12-GK1** (Thời gian: 45 phút, chế độ Tự Luyện).')}
                          className="tbs-pill-btn !py-1 !text-[11px]"
                        >
                          + Mã Đề
                        </button>
                        <button
                          type="button"
                          onClick={() => appendNoticeSnippet('• Lịch kiểm tra định kỳ: Thứ Sáu lúc 14h00 — Học sinh mang theo thẻ SBD & vào Phòng Thi TBS.')}
                          className="tbs-pill-btn !py-1 !text-[11px]"
                        >
                          + Lịch Thi
                        </button>
                        <button
                          type="button"
                          onClick={() => appendNoticeSnippet('• Công thức trọng tâm tuần: $\\int_a^b f(x)\\,dx = F(b) - F(a)$ và $y\' = 3ax^2 + 2bx + c$.')}
                          className="tbs-pill-btn !py-1 !text-[11px]"
                        >
                          + Công thức KaTeX
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setNoticeText(DEFAULT_NOTICE);
                            setBoardEvents(DEFAULT_EVENTS);
                          }}
                          className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 font-bold hover:underline"
                          style={{ color: 'var(--accent-primary)' }}
                        >
                          <RotateCcw className="h-3 w-3" /> Mẫu gốc
                        </button>
                      </div>

                      <div className="grid gap-3 md:grid-cols-2">
                        <div>
                          <div className="mb-1 text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                            Nội dung soạn thảo (Hỗ trợ công thức $...$ KaTeX)
                          </div>
                          <textarea
                            value={noticeText}
                            onChange={(e) => setNoticeText(e.target.value)}
                            rows={11}
                            className="tbs-mono w-full rounded-2xl p-3.5 text-xs leading-relaxed outline-none"
                            style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-strong)' }}
                          />
                        </div>
                        <div>
                          <div className="mb-1 text-[11px] font-bold" style={{ color: 'var(--accent-primary)' }}>
                            Xem trước trực tiếp (Live Preview)
                          </div>
                          <div
                            className="h-[238px] overflow-y-auto whitespace-pre-line rounded-2xl border p-3.5 text-xs leading-relaxed"
                            style={{ background: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                          >
                            <MathText text={noticeText} />
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="whitespace-pre-line text-sm leading-relaxed sm:text-[15px]" style={{ color: 'var(--text-secondary)' }}>
                      <MathText text={noticeText} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB 5: DANH BẠ LIÊN KẾT STEM & AI (CRUD ĐẦY ĐỦ) ===================== */}
      {portalTab === 'links' && (
        <div
          className="tbs-zone-hero tbs-fade-up space-y-5 !p-5 sm:!p-7 text-xs"
          style={{ '--c1': '#0284c7', '--c2': '#7c3aed' } as CSSProperties}
        >
          <div className="relative z-10 flex flex-col justify-between gap-4 border-b pb-4 md:flex-row md:items-center" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-center gap-3.5">
              <div className="tbs-cube shrink-0">
                <Link2 className="h-6 w-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="tbs-display text-lg font-black sm:text-xl">Danh Bạ Liên Kết Toán Học &amp; AI</h2>
                  <span className="tbs-chip">{links.length} công cụ</span>
                </div>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Truy cập nhanh trợ lý AI soạn giảng, đồ thị 2D/3D, SGK điện tử và các tiện ích hệ sinh thái TBS
                </p>
              </div>
            </div>

            {isTeacher && (
              <button
                type="button"
                onClick={() => openLinksManager()}
                className="tbs-btn-primary inline-flex shrink-0 items-center justify-center gap-2 px-4 py-2.5 text-xs"
              >
                <Pencil className="h-3.5 w-3.5" /> Cập Nhật Liên Kết
              </button>
            )}
          </div>

          <div className="relative z-10 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'ai', 'stem', 'docs', 'tbs'] as const).map((cat) => {
                const count = cat === 'all' ? links.length : links.filter((l) => l.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setLinkCat(cat)}
                    className={`tbs-pill-btn ${linkCat === cat ? 'is-active' : ''}`}
                  >
                    {CATEGORY_LABELS[cat]} <span className="opacity-75">({count})</span>
                  </button>
                );
              })}
            </div>
            <div className="relative sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
              <input
                value={linkQuery}
                onChange={(e) => setLinkQuery(e.target.value)}
                placeholder="Tìm nhanh liên kết..."
                className="w-full rounded-xl border py-2 pl-8 pr-3 outline-none"
                style={{ background: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
              />
            </div>
          </div>

          {filteredLinks.length === 0 ? (
            <div className="relative z-10 rounded-2xl border-2 border-dashed p-10 text-center text-sm" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
              Không tìm thấy liên kết phù hợp.
            </div>
          ) : (
            <div className="relative z-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredLinks.map((lk) => {
                const origIdx = links.indexOf(lk);
                const meta = ICON_CONFIG[lk.icon] ?? ICON_CONFIG.link;
                const Icon = meta.Icon;
                const internalZone: ZoneId | null =
                  lk.url === '#authoring' ? 'authoring' : lk.url === '#exam-grading' ? 'exam-grading' : null;

                const inner = (
                  <>
                    <div
                      className="tbs-cube shrink-0"
                      style={{ '--c1': meta.c1, '--c2': meta.c2, height: '2.75rem', width: '2.75rem' } as CSSProperties}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="tbs-chip !px-2 !py-0.5 !text-[10px]">{CATEGORY_LABELS[lk.category]}</span>
                        {!internalZone && <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-60" />}
                      </div>
                      <div className="truncate text-sm font-extrabold">{lk.title}</div>
                      <p className="line-clamp-2 text-xs" style={{ color: 'var(--text-secondary)' }}>{lk.desc}</p>
                      <div className="tbs-mono truncate text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {getHostname(lk.url)}
                      </div>
                    </div>
                  </>
                );

                return (
                  <div key={`${lk.url}_${origIdx}`} className="group relative">
                    <Tilt3D c1={meta.c1} c2={meta.c2} max={5} className="h-full p-0">
                      {internalZone ? (
                        <button
                          type="button"
                          onClick={() => onOpenZone(internalZone)}
                          className="flex h-full w-full items-start gap-3.5 p-4 pt-5 text-left"
                        >
                          {inner}
                        </button>
                      ) : (
                        <a
                          href={lk.url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex h-full w-full items-start gap-3.5 p-4 pt-5"
                        >
                          {inner}
                        </a>
                      )}
                    </Tilt3D>

                    {isTeacher && (
                      <button
                        type="button"
                        onClick={() => openLinksManager(origIdx)}
                        title="Chỉnh sửa liên kết này"
                        className="absolute right-2.5 top-3 z-10 flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500 text-white opacity-0 shadow-md transition hover:bg-amber-600 group-hover:opacity-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================== TAB 6: SỔ TAY HƯỚNG DẪN & GÓI SKILL AI ===================== */}
      {portalTab === 'guide' && <HandbookSkillsPanel />}

      {/* ===================== MODAL QUẢN LÝ LIÊN KẾT ===================== */}
      {linksModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-4"
            onClick={() => setLinksModalOpen(false)}
          >
            <div
              className="tbs-card tbs-fade-up flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b px-5 py-4" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="flex items-center gap-3">
                  <div className="tbs-cube !h-10 !w-10">
                    <Link2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold">Cập Nhật Danh Bạ Liên Kết Toán Học</h3>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Thêm mới, chỉnh sửa, sắp xếp thứ tự hiển thị</p>
                  </div>
                </div>
                <button type="button" onClick={() => setLinksModalOpen(false)} className="tbs-icon-btn" aria-label="Đóng">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
                <form
                  onSubmit={handleAddOrUpdateDraftLink}
                  className="space-y-3 rounded-2xl border p-4"
                  style={{ background: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
                >
                  <div className="flex items-center gap-1.5 font-extrabold" style={{ color: 'var(--accent-primary)' }}>
                    <Plus className="h-4 w-4" />
                    {editingLinkIdx >= 0 ? `Đang sửa liên kết #${editingLinkIdx + 1}` : 'Thêm Liên Kết Mới'}
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      value={linkForm.title}
                      onChange={(e) => setLinkForm((f) => ({ ...f, title: e.target.value }))}
                      placeholder="Tên liên kết (VD: Máy tính Desmos) *"
                      className="rounded-xl border px-3 py-2 font-semibold"
                      style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                    />
                    <input
                      type="text"
                      value={linkForm.url}
                      onChange={(e) => setLinkForm((f) => ({ ...f, url: e.target.value }))}
                      placeholder="Đường dẫn URL (https://...) *"
                      className="tbs-mono rounded-xl border px-3 py-2"
                      style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                    />
                    <input
                      type="text"
                      value={linkForm.desc}
                      onChange={(e) => setLinkForm((f) => ({ ...f, desc: e.target.value }))}
                      placeholder="Mô tả ngắn gọn công dụng..."
                      className="rounded-xl border px-3 py-2"
                      style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={linkForm.category}
                        onChange={(e) => setLinkForm((f) => ({ ...f, category: e.target.value as Exclude<LinkCategory, 'all'> }))}
                        className="rounded-xl border px-2.5 py-2 font-semibold"
                        style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                      >
                        <option value="ai">AI &amp; Trợ lý</option>
                        <option value="stem">Đồ thị &amp; STEM</option>
                        <option value="docs">Tài liệu &amp; SGK</option>
                        <option value="tbs">Hệ sinh thái TBS</option>
                      </select>
                      <select
                        value={linkForm.icon}
                        onChange={(e) => setLinkForm((f) => ({ ...f, icon: e.target.value as LinkIconKey }))}
                        className="rounded-xl border px-2.5 py-2 font-semibold"
                        style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                      >
                        {Object.entries(ICON_CONFIG).map(([key, cfg]) => (
                          <option key={key} value={key}>{cfg.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    {editingLinkIdx >= 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingLinkIdx(-1);
                          setLinkForm({ title: '', url: '', desc: '', category: 'ai', icon: 'link' });
                        }}
                        className="tbs-pill-btn"
                      >
                        Hủy sửa
                      </button>
                    )}
                    <button type="submit" className="tbs-btn-emerald px-4 py-1.5 text-xs">
                      {editingLinkIdx >= 0 ? 'Cập nhật mục này' : 'Thêm vào danh sách'}
                    </button>
                  </div>
                </form>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold">Danh sách hiện có ({draftLinks.length})</span>
                    <button
                      type="button"
                      onClick={() => setDraftLinks(DEFAULT_LINKS.map((l) => ({ ...l })))}
                      className="inline-flex items-center gap-1 font-bold hover:underline"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Khôi phục mẫu 12 liên kết
                    </button>
                  </div>

                  <div className="max-h-60 divide-y overflow-y-auto rounded-2xl border" style={{ borderColor: 'var(--border-subtle)' }}>
                    {draftLinks.map((item, idx) => (
                      <div key={`${item.url}_${idx}`} className="flex items-center justify-between gap-2 px-3.5 py-2.5" style={{ background: 'var(--bg-surface)' }}>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-bold">{item.title}</div>
                          <div className="tbs-mono truncate text-[11px]" style={{ color: 'var(--text-muted)' }}>{item.url}</div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() =>
                              setDraftLinks((prev) => {
                                const arr = [...prev];
                                [arr[idx - 1], arr[idx]] = [arr[idx]!, arr[idx - 1]!];
                                return arr;
                              })
                            }
                            className="tbs-icon-btn disabled:opacity-30"
                            title="Di chuyển lên"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === draftLinks.length - 1}
                            onClick={() =>
                              setDraftLinks((prev) => {
                                const arr = [...prev];
                                [arr[idx], arr[idx + 1]] = [arr[idx + 1]!, arr[idx]!];
                                return arr;
                              })
                            }
                            className="tbs-icon-btn disabled:opacity-30"
                            title="Di chuyển xuống"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLinkIdx(idx);
                              setLinkForm({ ...item });
                            }}
                            className="tbs-icon-btn text-amber-600"
                            title="Sửa"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDraftLinks((prev) => prev.filter((_, i) => i !== idx))}
                            className="tbs-icon-btn text-rose-600"
                            title="Xóa"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t px-5 py-3.5" style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-surface-2)' }}>
                <button type="button" onClick={() => setLinksModalOpen(false)} className="tbs-pill-btn">
                  Đóng
                </button>
                <button type="button" onClick={handleSaveAllLinks} className="tbs-btn-primary inline-flex items-center gap-1.5 px-5 py-2 text-xs">
                  <Save className="h-3.5 w-3.5" /> Lưu Danh Bạ Liên Kết
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
