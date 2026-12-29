import { useEffect, useMemo, useState } from 'react';
import { Command, Search, Sparkles, ArrowRight } from 'lucide-react';
import { ALL_ZONES, type ThemeMode, type ZoneId } from '@core/navigation/zones';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  allowedZones?: ZoneId[];
  onSelectZone: (zone: ZoneId) => void;
  onChangeTheme: (theme: ThemeMode) => void;
}

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  hint: string;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  allowedZones,
  onSelectZone,
  onChangeTheme,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const visibleZones = allowedZones
      ? ALL_ZONES.filter((z) => allowedZones.includes(z.id))
      : ALL_ZONES;
    const zoneItems: PaletteItem[] = visibleZones.map((z) => ({
      id: `zone-${z.id}`,
      group: 'Phân khu chức năng',
      label: z.title,
      hint: z.shortLabel,
      run: () => {
        onSelectZone(z.id);
        onClose();
      },
    }));

    const themeItems: PaletteItem[] = [
      {
        id: 'theme-light',
        group: 'Giao diện (Themes)',
        label: 'Chuyển sang Academic Light (Sáng Học thuật)',
        hint: 'Light',
        run: () => {
          onChangeTheme('academic-light');
          onClose();
        },
      },
      {
        id: 'theme-dark',
        group: 'Giao diện (Themes)',
        label: 'Chuyển sang Studio Obsidian Dark (Tối chuyên sâu)',
        hint: 'Dark',
        run: () => {
          onChangeTheme('studio-dark');
          onClose();
        },
      },
      {
        id: 'theme-led',
        group: 'Giao diện (Themes)',
        label: 'Chuyển sang Arena Neon LED (Máy chiếu & Game Show)',
        hint: 'LED',
        run: () => {
          onChangeTheme('arena-led');
          onClose();
        },
      },
    ];

    return [...zoneItems, ...themeItems];
  }, [allowedZones, onChangeTheme, onClose, onSelectZone]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) => i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q) || i.hint.toLowerCase().includes(q)
    );
  }, [items, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 px-4 pt-20 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="tbs-card w-full max-w-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Bảng lệnh nhanh"
      >
        <div
          className="flex items-center gap-3 px-4 py-3.5"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm phân khu, mô-đun hoặc đổi giao diện..."
            className="w-full bg-transparent text-sm outline-none"
            style={{ color: 'var(--text-primary)' }}
          />
          <kbd
            className="tbs-mono rounded px-1.5 py-0.5 text-[11px]"
            style={{ background: 'var(--bg-surface-2)', color: 'var(--text-muted)' }}
          >
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Không tìm thấy lệnh phù hợp.
            </div>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.run}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition hover:opacity-90"
                style={{ color: 'var(--text-primary)' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'var(--accent-soft)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                <div className="flex items-center gap-2.5">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                  <div>
                    <div className="font-medium">{item.label}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {item.group}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                    style={{ background: 'var(--bg-surface-2)', color: 'var(--text-secondary)' }}
                  >
                    {item.hint}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />
                </div>
              </button>
            ))
          )}
        </div>

        <div
          className="flex items-center justify-between px-4 py-2 text-[11px]"
          style={{
            borderTop: '1px solid var(--border-subtle)',
            background: 'var(--bg-surface-2)',
            color: 'var(--text-muted)',
          }}
        >
          <span className="flex items-center gap-1.5">
            <Command className="h-3 w-3" /> TBS Command Palette
          </span>
          <span>Nhấn Ctrl+K bất kỳ lúc nào</span>
        </div>
      </div>
    </div>
  );
}
