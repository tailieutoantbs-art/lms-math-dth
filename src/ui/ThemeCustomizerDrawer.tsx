import { createPortal } from 'react-dom';
import {
  ArrowLeftRight,
  Box,
  Check,
  Moon,
  Palette,
  RotateCcw,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import { ROLE_META } from '@core/auth/rbac';
import type { ThemeMode } from '@core/navigation/zones';
import type { UserRole } from '@core/schemas';
import {
  DEFAULT_DISPLAY_SETTINGS,
  PALETTE_PRESETS,
  resolvePaletteColors,
  type DisplaySettings,
} from './themeSettings';

interface ThemeCustomizerDrawerProps {
  open: boolean;
  onClose: () => void;
  display: DisplaySettings;
  onChange: (next: DisplaySettings) => void;
  canSwitchPreview: boolean;
  effectiveRole: UserRole;
  previewRole: UserRole | null;
  onChangePreviewRole: (role: UserRole) => void;
}

const THEME_MODES: Array<{ id: ThemeMode; label: string; Icon: typeof Sun }> = [
  { id: 'academic-light', label: 'Sáng', Icon: Sun },
  { id: 'studio-dark', label: 'Tối', Icon: Moon },
  { id: 'arena-led', label: 'LED', Icon: Zap },
];

const QUICK_COLORS = [
  '#2563eb',
  '#4f46e5',
  '#7c3aed',
  '#e11d48',
  '#ea580c',
  '#d97706',
  '#059669',
  '#06b6d4',
];

export function ThemeCustomizerDrawer({
  open,
  onClose,
  display,
  onChange,
  canSwitchPreview,
  effectiveRole,
  previewRole,
  onChangePreviewRole,
}: ThemeCustomizerDrawerProps) {
  if (!open) return null;

  const update = (patch: Partial<DisplaySettings>) => onChange({ ...display, ...patch });
  const activeColors = resolvePaletteColors(display);
  const activePreset = PALETTE_PRESETS.find((p) => p.id === display.paletteId);
  const activeName = display.paletteId === 'custom' ? 'Tự phối màu' : (activePreset?.name ?? 'Chàm Cyan');

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex justify-end bg-slate-950/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Tùy chỉnh giao diện & gam màu"
    >
      {/* Ngăn kéo bên phải cố định, khóa cỡ chữ px để không bao giờ bị tràn khi phóng A+ */}
      <aside
        onClick={(e) => e.stopPropagation()}
        className="tbs-fade-up flex h-full w-full max-w-[380px] flex-col text-[13px] shadow-2xl"
        style={{
          background: 'var(--bg-surface)',
          color: 'var(--text-primary)',
          borderLeft: '1px solid var(--border-subtle)',
        }}
      >
        {/* Sticky Header — Nút đóng luôn hiện rõ 100% */}
        <div
          className="flex shrink-0 items-center justify-between gap-3 px-[18px] py-[14px]"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center gap-[10px]">
            <span
              className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] text-white shadow-md"
              style={{ background: `linear-gradient(135deg, ${activeColors.primary}, ${activeColors.secondary})` }}
            >
              <Palette className="h-[18px] w-[18px]" />
            </span>
            <div className="leading-tight">
              <div className="text-[15px] font-black">Tùy chỉnh Giao diện</div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Thay đổi áp dụng tức thì toàn trang
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng tùy chỉnh"
            className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] border font-bold transition hover:bg-rose-500/15 hover:text-rose-600"
            style={{ background: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>

        {/* Thân cuộn mượt */}
        <div className="flex-1 space-y-[18px] overflow-y-auto px-[18px] py-[16px]">
          {/* Xem trước gam màu đang chọn */}
          <div
            className="flex items-center justify-between rounded-[16px] px-[14px] py-[12px] text-white shadow-lg"
            style={{
              background: `linear-gradient(135deg, ${activeColors.primary} 0%, ${activeColors.secondary} 100%)`,
            }}
          >
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-white/80">Gam màu đang áp dụng</div>
              <div className="text-[15px] font-black">{activeName}</div>
            </div>
            <div className="tbs-mono rounded-full bg-black/20 px-[10px] py-[4px] text-[11px] font-bold backdrop-blur-sm">
              {display.fx3d ? '3D Bật' : 'Phẳng'} · {display.fontScale}%
            </div>
          </div>

          {/* 1. Chế độ Sáng / Tối / LED */}
          <section className="space-y-[8px]">
            <div className="text-[12px] font-extrabold" style={{ color: 'var(--text-secondary)' }}>
              1. Chế độ hiển thị
            </div>
            <div className="grid grid-cols-3 gap-[8px]">
              {THEME_MODES.map(({ id, label, Icon }) => {
                const active = display.theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => update({ theme: id })}
                    className={`tbs-tab justify-center !px-[10px] !py-[8px] !text-[12px] ${active ? 'is-active' : ''}`}
                  >
                    <Icon className="h-[14px] w-[14px]" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. 8 Gam màu có sẵn (có tên rõ ràng + dấu tick) */}
          <section className="space-y-[8px]">
            <div className="text-[12px] font-extrabold" style={{ color: 'var(--text-secondary)' }}>
              2. Chọn nhanh 8 gam màu đẹp
            </div>
            <div className="grid grid-cols-2 gap-[8px]">
              {PALETTE_PRESETS.map((p) => {
                const active = display.paletteId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => update({ paletteId: p.id })}
                    className="flex items-center gap-[9px] rounded-[12px] px-[10px] py-[8px] text-left transition hover:-translate-y-[1px]"
                    style={{
                      background: active ? 'var(--accent-soft)' : 'var(--bg-surface-2)',
                      border: active ? `2px solid ${p.primary}` : '1px solid var(--border-subtle)',
                    }}
                  >
                    <span
                      className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[8px] text-white shadow-sm"
                      style={{ background: `linear-gradient(135deg, ${p.primary}, ${p.secondary})` }}
                    >
                      {active && <Check className="h-[14px] w-[14px] stroke-[3]" />}
                    </span>
                    <span className="truncate text-[12px] font-bold">{p.name}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Tự phối 2 màu riêng (dễ bấm + gợi ý nhanh + nút Đảo màu) */}
          <section
            className="space-y-[10px] rounded-[16px] border p-[12px]"
            style={{ background: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-extrabold" style={{ color: 'var(--text-secondary)' }}>
                3. Tự phối màu theo ý thích
              </span>
              <button
                type="button"
                onClick={() =>
                  update({
                    paletteId: 'custom',
                    customPrimary: activeColors.secondary,
                    customSecondary: activeColors.primary,
                  })
                }
                className="inline-flex items-center gap-[4px] rounded-[8px] px-[8px] py-[4px] text-[11px] font-bold transition hover:opacity-80"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
                title="Đổi vị trí Màu chính và Màu nhấn"
              >
                <ArrowLeftRight className="h-[12px] w-[12px]" /> Đảo màu
              </button>
            </div>

            <div className="grid grid-cols-2 gap-[8px]">
              {(
                [
                  { key: 'customPrimary', label: 'Màu chính', val: activeColors.primary },
                  { key: 'customSecondary', label: 'Màu nhấn', val: activeColors.secondary },
                ] as const
              ).map(({ key, label, val }) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center gap-[8px] rounded-[12px] border px-[10px] py-[8px] transition hover:border-[var(--tbs-primary)]"
                  style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                >
                  <input
                    type="color"
                    value={val}
                    onChange={(e) =>
                      update({
                        paletteId: 'custom',
                        customPrimary: key === 'customPrimary' ? e.target.value : activeColors.primary,
                        customSecondary: key === 'customSecondary' ? e.target.value : activeColors.secondary,
                      })
                    }
                    className="h-[28px] w-[28px] shrink-0 cursor-pointer rounded-[6px] border-0 bg-transparent p-0"
                  />
                  <div className="min-w-0 leading-tight">
                    <div className="text-[11.5px] font-extrabold">{label}</div>
                    <div className="tbs-mono text-[10px] uppercase" style={{ color: 'var(--text-muted)' }}>
                      {val}
                    </div>
                  </div>
                </label>
              ))}
            </div>

            {/* Chấm màu nhanh cho Màu chính */}
            <div className="flex items-center justify-between gap-[6px] pt-[2px]">
              <span className="text-[10.5px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                Chọn nhanh màu chính:
              </span>
              <div className="flex items-center gap-[5px]">
                {QUICK_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Chọn màu ${hex}`}
                    onClick={() =>
                      update({
                        paletteId: 'custom',
                        customPrimary: hex,
                        customSecondary: activeColors.secondary,
                      })
                    }
                    className="h-[18px] w-[18px] rounded-full border border-white/60 shadow-sm transition hover:scale-125"
                    style={{
                      background: hex,
                      outline: activeColors.primary.toLowerCase() === hex ? `2px solid ${hex}` : 'none',
                      outlineOffset: '2px',
                    }}
                  />
                ))}
              </div>
            </div>
          </section>

          {/* 4. Hiệu ứng 3D & Cỡ chữ */}
          <section className="space-y-[10px]">
            <div
              className="flex items-center justify-between rounded-[14px] border px-[12px] py-[10px]"
              style={{ background: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center gap-[8px]">
                <Box className="h-[16px] w-[16px]" style={{ color: 'var(--accent-primary)' }} />
                <div>
                  <div className="text-[12.5px] font-extrabold">Hiệu ứng thẻ 3D</div>
                  <div className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                    Nghiêng 3D &amp; khối nổi xúc giác
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={display.fx3d}
                onClick={() => update({ fx3d: !display.fx3d })}
                className="relative h-[24px] w-[44px] shrink-0 rounded-full transition"
                style={{ background: display.fx3d ? 'var(--tbs-primary)' : 'var(--border-strong)' }}
              >
                <span
                  className="absolute top-[2px] h-[20px] w-[20px] rounded-full bg-white shadow transition-all"
                  style={{ left: display.fx3d ? '22px' : '2px' }}
                />
              </button>
            </div>

            <div
              className="space-y-[8px] rounded-[14px] border px-[12px] py-[10px]"
              style={{ background: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center justify-between text-[12px] font-extrabold">
                <span>Cỡ chữ nội dung</span>
                <span className="tbs-mono" style={{ color: 'var(--accent-primary)' }}>
                  {display.fontScale}%
                </span>
              </div>
              <div className="flex items-center gap-[8px]">
                <button
                  type="button"
                  onClick={() => update({ fontScale: Math.max(85, display.fontScale - 5) })}
                  className="tbs-pill-btn !px-[10px] !py-[5px]"
                >
                  A-
                </button>
                <input
                  type="range"
                  min={85}
                  max={125}
                  step={5}
                  value={display.fontScale}
                  onChange={(e) => update({ fontScale: Number(e.target.value) })}
                  className="w-full cursor-pointer"
                  style={{ accentColor: 'var(--tbs-primary)' }}
                />
                <button
                  type="button"
                  onClick={() => update({ fontScale: Math.min(125, display.fontScale + 5) })}
                  className="tbs-pill-btn !px-[10px] !py-[5px]"
                >
                  A+
                </button>
              </div>
            </div>
          </section>

          {/* 5. Góc nhìn vai trò */}
          {canSwitchPreview && (
            <section className="space-y-[6px]">
              <label className="block text-[12px] font-extrabold" style={{ color: 'var(--text-secondary)' }}>
                Xem giao diện với vai trò ({ROLE_META[effectiveRole].shortLabel})
              </label>
              <select
                value={previewRole ?? effectiveRole}
                onChange={(e) => onChangePreviewRole(e.target.value as UserRole)}
                className="w-full rounded-[12px] border px-[12px] py-[9px] text-[12.5px] font-bold"
                style={{ background: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
              >
                {(Object.keys(ROLE_META) as UserRole[]).map((role) => (
                  <option key={role} value={role}>
                    {ROLE_META[role].shortLabel}
                  </option>
                ))}
              </select>
            </section>
          )}
        </div>

        {/* Sticky Footer — Nút Khôi phục + Xong & Đóng luôn dễ bấm */}
        <div
          className="flex shrink-0 items-center justify-between gap-[10px] px-[18px] py-[12px]"
          style={{ borderTop: '1px solid var(--border-subtle)', background: 'var(--bg-surface-2)' }}
        >
          <button
            type="button"
            onClick={() => onChange(DEFAULT_DISPLAY_SETTINGS)}
            className="tbs-pill-btn !py-[8px]"
          >
            <RotateCcw className="h-[14px] w-[14px]" /> Mặc định
          </button>
          <button
            type="button"
            onClick={onClose}
            className="tbs-btn-primary inline-flex flex-1 items-center justify-center gap-[6px] py-[9px] text-[13px]"
          >
            <Check className="h-[15px] w-[15px]" /> Xong &amp; Đóng
          </button>
        </div>
      </aside>
    </div>,
    document.body
  );
}
