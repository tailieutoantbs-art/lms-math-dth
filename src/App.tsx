import { useEffect, useMemo, useState } from 'react';
import {
  LogIn,
  LogOut,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  Palette,
  PenTool,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import type { CSSProperties } from 'react';
import { assetUrl } from '@core/assetUrl';
import { useAuth } from '@core/auth/AuthContext';
import { canAccessZone } from '@core/auth/rbac';
import { ALL_ZONES, type ThemeMode, type ZoneId } from '@core/navigation/zones';
import type { UnifiedQuestion } from '@core/schemas';
import { AuthModal } from '@ui/auth/AuthModal';
import { CommandPalette } from '@ui/CommandPalette';
import { FloatingScratchpad } from '@ui/FloatingScratchpad';
import { OverviewDashboard } from '@ui/OverviewDashboard';
import { ThemeCustomizerDrawer } from '@ui/ThemeCustomizerDrawer';
import {
  ZONE_VISUALS,
  applyDisplaySettings,
  loadDisplaySettings,
  resolvePaletteColors,
  type DisplaySettings,
} from '@ui/themeSettings';
import { SystemAdminView } from '@zones/system/SystemAdminView';
import { AuthoringZoneView } from '@zones/authoring/AuthoringZoneView';
import {
  ExamGradingZoneView,
  INITIAL_DEMO_STUDENTS,
} from '@zones/examGrading/ExamGradingZoneView';
import { StudentLmsZoneView } from '@zones/studentLms/StudentLmsZoneView';
import { GamificationZoneView } from '@zones/gamification3d/GamificationZoneView';
import { VideoStemZoneView } from '@zones/videoStem/VideoStemZoneView';
import { CommunityZoneView } from '@zones/community/CommunityZoneView';
import {
  buildVideoProjectFromExamTex,
  buildVideoProjectFromQuestion,
} from '@core/video/stemSubEngines';
import type { VideoProject } from '@core/video/videoTypes';
import type { GradedStudentRecord } from '@core/exam/scoringEngine';

const DEFAULT_ACTIVE_EXAM_TEX = `\\begin{ex}%[T12C01B01-NB-MC-001]
Cho hàm số $y = x^3 - 3x + 2$. Số điểm cực trị của hàm số đã cho là
\\choice
{\\True $2$}
{$1$}
{$0$}
{$3$}
\\loigiai{
Ta có $y' = 3x^2 - 3 = 0 \\Leftrightarrow x = \\pm 1$. Vì $y'$ đổi dấu qua cả hai nghiệm nên hàm số có $2$ điểm cực trị.
}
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
\\loigiai{
Ta có $I = \\left. x^3 \\right|_0^2 = 2^3 - 0^3 = 8$.
}
\\end{ex}`;

const TOP_NAV_ORDER: ZoneId[] = [
  'overview',
  'exam-grading',
  'authoring',
  'gamification-3d',
  'student-lms',
  'video-stem',
  'community',
  'system',
];

export function App() {
  const {
    firebaseUser,
    profile,
    isAuthenticated,
    isAccountActive,
    effectiveRole,
    previewRole,
    setPreviewRole,
    logout,
  } = useAuth();

  const [activeZone, setActiveZone] = useState<ZoneId>('overview');
  const [display, setDisplay] = useState<DisplaySettings>(loadDisplaySettings);
  const [activeDocTitle, setActiveDocTitle] = useState('De_Minh_Hoa_Toan12_CV7991.tex');
  const [activeExamTex, setActiveExamTex] = useState(DEFAULT_ACTIVE_EXAM_TEX);
  const [zone2Grades, setZone2Grades] = useState<GradedStudentRecord[]>(INITIAL_DEMO_STUDENTS);
  const [incomingVideoProject, setIncomingVideoProject] = useState<VideoProject | null>(null);
  const [openComposeTrigger, setOpenComposeTrigger] = useState(0);
  const [requestedRoomCode, setRequestedRoomCode] = useState<string>('');
  const [studentLockActive, setStudentLockActive] = useState(false);

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [scratchpadOpen, setScratchpadOpen] = useState(false);
  const [displayOpen, setDisplayOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [navNotice, setNavNotice] = useState<string | null>(null);

  const updateDisplay = (patch: Partial<DisplaySettings>) => setDisplay((d) => ({ ...d, ...patch }));
  const setTheme = (theme: ThemeMode) => updateDisplay({ theme });

  useEffect(() => {
    applyDisplaySettings(display);
  }, [display]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      document.removeEventListener('fullscreenchange', onFs);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
        setScratchpadOpen(false);
        setDisplayOpen(false);
        setAuthModalOpen(false);
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const visibleNavZones = useMemo(() => {
    const allowedSet = new Set(
      ALL_ZONES.filter((z) =>
        canAccessZone(z.id, z.allowedRoles, isAuthenticated, effectiveRole, isAccountActive)
      ).map((z) => z.id)
    );
    return TOP_NAV_ORDER.filter((id) => allowedSet.has(id));
  }, [isAuthenticated, effectiveRole, isAccountActive]);

  useEffect(() => {
    if (!visibleNavZones.includes(activeZone)) {
      setActiveZone('overview');
    }
  }, [activeZone, visibleNavZones]);

  const isOwnerEmail =
    isAuthenticated &&
    (firebaseUser?.email ?? '').trim().toLowerCase() === 'tailieutoantbs@gmail.com' &&
    isAccountActive;
  const canSwitchPreview = isAuthenticated && (profile?.role === 'super_admin' || isOwnerEmail);
  const activeColors = resolvePaletteColors(display);

  const selectZone = (id: ZoneId) => {
    if (!visibleNavZones.includes(id)) {
      const label = ZONE_VISUALS[id]?.label ?? id;
      if (!isAuthenticated) {
        setNavNotice(
          `Phân khu "${label}" yêu cầu đăng nhập tài khoản được phân quyền. Vui lòng đăng nhập để sử dụng.`
        );
        setAuthModalOpen(true);
      } else if (!isAccountActive) {
        setNavNotice(
          `Tài khoản của bạn hiện đang bị tạm khóa. Vui lòng liên hệ Quản trị viên để mở khóa.`
        );
      } else {
        setNavNotice(
          `Phân khu "${label}" chỉ dành cho vai trò được phân quyền (Giáo viên / Tổ trưởng / Quản trị viên).`
        );
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setNavNotice(null);
    setActiveZone(id);
    setMobileNavOpen(false);
    setDisplayOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cycleTheme = () => {
    setTheme(
      display.theme === 'academic-light' ? 'studio-dark' : display.theme === 'studio-dark' ? 'arena-led' : 'academic-light'
    );
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore
    }
  };

  const renderNavButton = (zoneId: ZoneId, compact = false) => {
    const { label, Icon, c1, c2 } = ZONE_VISUALS[zoneId];
    const isActive = activeZone === zoneId;
    return (
      <button
        key={zoneId}
        type="button"
        onClick={() => selectZone(zoneId)}
        aria-current={isActive ? 'page' : undefined}
        className={`tbs-nav-item ${isActive ? 'is-active' : ''} ${compact ? 'justify-start' : 'shrink-0'}`}
        style={{ '--c1': c1, '--c2': c2 } as CSSProperties}
      >
        <span className="tbs-nav-ico">
          <Icon className="h-[14px] w-[14px]" />
        </span>
        <span>{label}</span>
      </button>
    );
  };

  return (
    <div className="tbs-canvas-bg flex min-h-screen flex-col">
      {/* ===================== THANH ĐIỀU HƯỚNG TRÊN CÙNG ===================== */}
      <header className="tbs-topbar sticky top-0 z-40 text-[14px]">
        <div className="mx-auto flex h-[64px] max-w-[1600px] items-center justify-between gap-[8px] px-[10px] min-[1360px]:px-[16px]">
          {/* Thương hiệu */}
          <div className="flex shrink-0 items-center gap-[6px]">
            {!studentLockActive && (
              <button
                type="button"
                onClick={() => setMobileNavOpen((v) => !v)}
                className="tbs-icon-btn min-[1180px]:hidden"
                aria-label="Mở menu điều hướng"
              >
                {mobileNavOpen ? <X className="h-[18px] w-[18px]" /> : <Menu className="h-[18px] w-[18px]" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => !studentLockActive && selectZone('overview')}
              className="group flex shrink-0 items-center gap-[9px] text-left"
            >
              <div className="relative shrink-0">
                <img
                  src={assetUrl('logo.png')}
                  alt="EduMath TBS"
                  className="h-[38px] w-[38px] rounded-full bg-white object-contain p-[2px] shadow-md transition group-hover:scale-105"
                  style={{ boxShadow: '0 0 0 2px var(--accent-ring), 0 4px 10px -4px var(--tbs-primary-glow)' }}
                />
                <span
                  className={`absolute -bottom-[2px] -right-[2px] h-[11px] w-[11px] rounded-full border-2 border-white dark:border-slate-900 ${
                    isOnline ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                  title={isOnline ? 'Đang trực tuyến' : 'Đang ngoại tuyến (PWA)'}
                />
              </div>
              <div className="whitespace-nowrap leading-tight">
                <div className="tbs-display tbs-gradient-text text-[14px] font-black tracking-tight min-[1440px]:text-[16px]">
                  EDUMATH TBS
                </div>
                <div className="hidden text-[10.5px] font-bold min-[1440px]:block" style={{ color: 'var(--text-muted)' }}>
                  CLB Vui Học Toán TBS · K1–12
                </div>
              </div>
            </button>
          </div>

          {/* Điều hướng phân khu */}
          {!studentLockActive && (
            <nav
              aria-label="Điều hướng phân khu"
              className="tbs-nav-rail hidden min-w-0 items-center gap-[3px] overflow-x-auto p-[4px] min-[1180px]:flex [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {visibleNavZones.map((zoneId) => renderNavButton(zoneId))}
            </nav>
          )}

          {/* Tiện ích nhanh */}
          <div className="flex shrink-0 items-center gap-[4px]">
            {!studentLockActive && (
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                title="Tìm nhanh (Ctrl + K)"
                className="tbs-icon-btn hidden sm:inline-flex"
              >
                <Search className="h-[16px] w-[16px]" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setScratchpadOpen((v) => !v)}
              title="Bảng trắng nháp"
              className="tbs-btn-gold hidden shrink-0 items-center gap-[5px] whitespace-nowrap px-[9px] py-[7px] text-[12px] sm:inline-flex"
            >
              <PenTool className="h-[14px] w-[14px] shrink-0" />
              <span className="hidden min-[1560px]:inline">Bảng nháp</span>
            </button>

            <button
              type="button"
              onClick={cycleTheme}
              className="tbs-icon-btn"
              title="Đổi chế độ: Sáng / Tối / Đấu trường LED"
            >
              {display.theme === 'academic-light' ? (
                <Moon className="h-[16px] w-[16px]" />
              ) : display.theme === 'studio-dark' ? (
                <Zap className="h-[16px] w-[16px] text-amber-400" />
              ) : (
                <Sun className="h-[16px] w-[16px] text-amber-400" />
              )}
            </button>

            {/* Mở ngăn kéo Tùy chỉnh giao diện & gam màu */}
            <button
              type="button"
              onClick={() => setDisplayOpen(true)}
              className="inline-flex items-center gap-[5px] rounded-[10px] border px-[8px] py-[6px] text-[12px] font-bold transition hover:opacity-90"
              style={{ background: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
              title="Tùy chỉnh gam màu & giao diện"
              aria-expanded={displayOpen}
            >
              <span
                className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-full text-white shadow-sm"
                style={{ background: `linear-gradient(135deg, ${activeColors.primary}, ${activeColors.secondary})` }}
              >
                <Palette className="h-[11px] w-[11px]" />
              </span>
              <span className="hidden min-[1560px]:inline">Màu sắc</span>
            </button>

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="tbs-icon-btn hidden min-[1420px]:inline-flex"
              title="Toàn màn hình"
            >
              {isFullscreen ? <Minimize2 className="h-[16px] w-[16px]" /> : <Maximize2 className="h-[16px] w-[16px]" />}
            </button>

            {isAuthenticated ? (
              <div className="flex items-center gap-[4px] pl-[2px]">
                <button
                  type="button"
                  onClick={() => selectZone('system')}
                  className="hidden max-w-[140px] items-center gap-[4px] truncate rounded-full border px-[9px] py-[5px] text-[11.5px] font-bold sm:inline-flex"
                  style={{
                    background: 'var(--accent-soft)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--accent-primary)',
                  }}
                >
                  <Sparkles className="h-[12px] w-[12px] shrink-0" />
                  <span className="truncate">{profile?.displayName || firebaseUser?.email}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="tbs-icon-btn text-rose-600"
                  title="Đăng xuất"
                >
                  <LogOut className="h-[16px] w-[16px]" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="tbs-btn-primary inline-flex items-center gap-[5px] whitespace-nowrap px-[12px] py-[7px] text-[12px]"
              >
                <LogIn className="h-[14px] w-[14px]" />
                Đăng nhập
              </button>
            )}
          </div>
        </div>

        {/* Menu di động */}
        {!studentLockActive && mobileNavOpen && (
          <div
            className="border-t px-3 pb-3 pt-2 min-[1180px]:hidden"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {visibleNavZones.map((zoneId) => renderNavButton(zoneId, true))}
            </div>
          </div>
        )}
      </header>

      {/* ===================== NỘI DUNG PHÂN KHU ===================== */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-5 sm:px-5 md:py-6">
        {navNotice && (
          <div className="tbs-card mb-4 flex flex-wrap items-center justify-between gap-2 border-amber-500/50 bg-amber-500/10 px-4 py-3 text-xs font-bold text-amber-800 dark:text-amber-200">
            <span>🔒 {navNotice}</span>
            <div className="flex items-center gap-2">
              {!isAuthenticated && (
                <button
                  type="button"
                  onClick={() => {
                    setNavNotice(null);
                    setAuthModalOpen(true);
                  }}
                  className="tbs-btn-primary px-3 py-1 text-xs"
                >
                  Đăng nhập
                </button>
              )}
              <button type="button" onClick={() => setNavNotice(null)} className="tbs-icon-btn" aria-label="Đóng thông báo">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
        {activeZone === 'overview' ? (
          <OverviewDashboard
            onOpenZone={selectZone}
            onLaunchExamCode={(code) => {
              setRequestedRoomCode(code);
              selectZone('exam-grading');
            }}
            zone2Grades={zone2Grades}
          />
        ) : activeZone === 'system' && visibleNavZones.includes('system') ? (
          <SystemAdminView />
        ) : activeZone === 'authoring' && visibleNavZones.includes('authoring') ? (
          <AuthoringZoneView
            docTitle={activeDocTitle}
            onChangeDocTitle={setActiveDocTitle}
            tex={activeExamTex}
            onChangeTex={setActiveExamTex}
            openComposeTrigger={openComposeTrigger}
            onPushToExamZone={() => selectZone('exam-grading')}
            onDispatchToExamRoom={(code, title, nextTex) => {
              setActiveDocTitle(title.endsWith('.tex') ? title : `${title}.tex`);
              setActiveExamTex(nextTex);
              setRequestedRoomCode(code);
              selectZone('exam-grading');
            }}
            onJumpToGames={() => selectZone('gamification-3d')}
            onCreateVideoFromQuestion={(q: UnifiedQuestion) => {
              setIncomingVideoProject(buildVideoProjectFromQuestion(q));
              selectZone('video-stem');
            }}
            onCreateVideoFromActiveExam={() => {
              setIncomingVideoProject(
                buildVideoProjectFromExamTex(activeDocTitle.replace(/\.tex$/i, ''), activeExamTex)
              );
              selectZone('video-stem');
            }}
          />
        ) : activeZone === 'exam-grading' ? (
          <ExamGradingZoneView
            examTitle={activeDocTitle.replace(/\.tex$/i, '')}
            examTex={activeExamTex}
            initialRoomCode={requestedRoomCode}
            students={zone2Grades}
            onChangeStudents={setZone2Grades}
            onSelectManagedExam={(code, title, nextTex) => {
              setActiveDocTitle(title.endsWith('.tex') ? title : `${title}.tex`);
              setActiveExamTex(nextTex);
              setRequestedRoomCode(code);
            }}
          />
        ) : activeZone === 'student-lms' && visibleNavZones.includes('student-lms') ? (
          <StudentLmsZoneView
            zone2Grades={zone2Grades}
            studentLockActive={studentLockActive}
            onToggleStudentLock={setStudentLockActive}
          />
        ) : activeZone === 'gamification-3d' ? (
          <GamificationZoneView />
        ) : activeZone === 'video-stem' && visibleNavZones.includes('video-stem') ? (
          <VideoStemZoneView
            activeExamTitle={activeDocTitle.replace(/\.tex$/i, '')}
            activeExamTex={activeExamTex}
            incomingProject={incomingVideoProject}
            onConsumeIncomingProject={() => setIncomingVideoProject(null)}
          />
        ) : (
          <CommunityZoneView
            onCloneToAuthoring={(title, tex) => {
              setActiveDocTitle(title);
              setActiveExamTex(tex);
              setOpenComposeTrigger((n) => n + 1);
              selectZone('authoring');
            }}
            onLaunchMockExam={(title, tex) => {
              setActiveDocTitle(`${title}.tex`);
              setActiveExamTex(tex);
              selectZone('exam-grading');
            }}
          />
        )}
      </main>

      {!studentLockActive && (
        <footer
          className="mt-4 border-t px-4 py-3 text-center text-[11px]"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
        >
          <span className="inline-flex items-center gap-1.5 font-bold">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            EDUMATH TBS · CLB Vui Học Toán TBS · Trường TH–THCS–THPT Thanh Bình
          </span>
        </footer>
      )}

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        allowedZones={visibleNavZones}
        onSelectZone={selectZone}
        onChangeTheme={setTheme}
      />
      <ThemeCustomizerDrawer
        open={displayOpen}
        onClose={() => setDisplayOpen(false)}
        display={display}
        onChange={setDisplay}
        canSwitchPreview={canSwitchPreview}
        effectiveRole={effectiveRole}
        previewRole={previewRole}
        onChangePreviewRole={setPreviewRole}
      />
      <FloatingScratchpad open={scratchpadOpen} onClose={() => setScratchpadOpen(false)} />
      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}
