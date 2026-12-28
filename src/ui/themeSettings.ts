import {
  BookOpenCheck,
  ClipboardCheck,
  Database,
  Film,
  Gamepad2,
  Globe2,
  GraduationCap,
  Home,
  type LucideIcon,
} from 'lucide-react';
import type { ThemeMode, ZoneId } from '@core/navigation/zones';

/* ============================================================================
 * GAM MÀU TÙY CHỈNH (PRESET + MÀU TỰ CHỌN)
 * Mỗi gam gồm 2 màu: primary (chủ đạo) + secondary (nhấn/gradient).
 * Toàn bộ nút, tab, thẻ 3D, hero và nền đều suy ra từ 2 biến CSS này.
 * ============================================================================ */

export interface PalettePreset {
  id: string;
  name: string;
  primary: string;
  secondary: string;
}

export const PALETTE_PRESETS: PalettePreset[] = [
  { id: 'indigo', name: 'Chàm Cyan', primary: '#4f46e5', secondary: '#06b6d4' },
  { id: 'ocean', name: 'Đại dương', primary: '#0284c7', secondary: '#14b8a6' },
  { id: 'emerald', name: 'Ngọc lục bảo', primary: '#059669', secondary: '#84cc16' },
  { id: 'gold', name: 'Hoàng kim', primary: '#d97706', secondary: '#f43f5e' },
  { id: 'rose', name: 'Hồng ruby', primary: '#e11d48', secondary: '#f59e0b' },
  { id: 'violet', name: 'Tím thủy tinh', primary: '#7c3aed', secondary: '#ec4899' },
  { id: 'sunset', name: 'Hoàng hôn', primary: '#ea580c', secondary: '#db2777' },
  { id: 'aurora', name: 'Cực quang', primary: '#0d9488', secondary: '#8b5cf6' },
];

export interface DisplaySettings {
  theme: ThemeMode;
  paletteId: string; // preset id hoặc 'custom'
  customPrimary: string;
  customSecondary: string;
  fx3d: boolean;
  fontScale: number;
}

export const DEFAULT_DISPLAY_SETTINGS: DisplaySettings = {
  theme: 'academic-light',
  paletteId: 'indigo',
  customPrimary: '#2563eb',
  customSecondary: '#f97316',
  fx3d: true,
  fontScale: 100,
};

const STORAGE_KEY = 'tbs_universe_display_v5';
const HEX_RE = /^#[0-9a-f]{6}$/i;

export function loadDisplaySettings(): DisplaySettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DISPLAY_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<DisplaySettings>;
    const theme: ThemeMode =
      parsed.theme === 'studio-dark' || parsed.theme === 'arena-led' ? parsed.theme : 'academic-light';
    const paletteId =
      parsed.paletteId === 'custom' || PALETTE_PRESETS.some((p) => p.id === parsed.paletteId)
        ? (parsed.paletteId as string)
        : DEFAULT_DISPLAY_SETTINGS.paletteId;
    return {
      theme,
      paletteId,
      customPrimary: HEX_RE.test(parsed.customPrimary ?? '') ? parsed.customPrimary! : DEFAULT_DISPLAY_SETTINGS.customPrimary,
      customSecondary: HEX_RE.test(parsed.customSecondary ?? '')
        ? parsed.customSecondary!
        : DEFAULT_DISPLAY_SETTINGS.customSecondary,
      fx3d: parsed.fx3d !== false,
      fontScale:
        typeof parsed.fontScale === 'number' && parsed.fontScale >= 85 && parsed.fontScale <= 125
          ? parsed.fontScale
          : 100,
    };
  } catch {
    return DEFAULT_DISPLAY_SETTINGS;
  }
}

export function resolvePaletteColors(s: DisplaySettings): { primary: string; secondary: string } {
  if (s.paletteId === 'custom') return { primary: s.customPrimary, secondary: s.customSecondary };
  const preset = PALETTE_PRESETS.find((p) => p.id === s.paletteId) ?? PALETTE_PRESETS[0]!;
  return { primary: preset.primary, secondary: preset.secondary };
}

/** Ghi cài đặt vào <html> (data-attributes + CSS variables) và lưu localStorage. */
export function applyDisplaySettings(s: DisplaySettings): void {
  const root = document.documentElement;
  const { primary, secondary } = resolvePaletteColors(s);
  root.setAttribute('data-theme', s.theme);
  root.setAttribute('data-fx', s.fx3d ? '3d' : 'flat');
  root.style.setProperty('--tbs-primary', primary);
  root.style.setProperty('--tbs-primary-2', secondary);
  root.style.fontSize = `${s.fontScale}%`;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', primary);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // ignore quota / private mode
  }
}

/* ============================================================================
 * MÀU NHẬN DIỆN TỪNG PHÂN KHU (dùng cho icon 3D, viền thẻ, tiêu đề phân khu)
 * ============================================================================ */

export interface ZoneVisual {
  label: string;
  Icon: LucideIcon;
  c1: string;
  c2: string;
}

export const ZONE_VISUALS: Record<ZoneId, ZoneVisual> = {
  overview: { label: 'Trang chủ', Icon: Home, c1: 'var(--tbs-primary)', c2: 'var(--tbs-primary-2)' },
  'exam-grading': { label: 'Phòng thi', Icon: ClipboardCheck, c1: '#4f46e5', c2: '#06b6d4' },
  authoring: { label: 'Studio & Đề', Icon: BookOpenCheck, c1: '#f59e0b', c2: '#ef4444' },
  'gamification-3d': { label: 'KhoGame 3D', Icon: Gamepad2, c1: '#10b981', c2: '#06b6d4' },
  'student-lms': { label: 'HS 360°', Icon: GraduationCap, c1: '#14b8a6', c2: '#84cc16' },
  'video-stem': { label: 'Video STEM', Icon: Film, c1: '#ec4899', c2: '#f97316' },
  community: { label: 'Cộng đồng', Icon: Globe2, c1: '#8b5cf6', c2: '#d946ef' },
  system: { label: 'Admin Cloud', Icon: Database, c1: '#0ea5e9', c2: '#10b981' },
};
