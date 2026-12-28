import type { CSSProperties, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { ZoneId } from '@core/navigation/zones';
import { ZONE_VISUALS } from './themeSettings';

export interface ZoneTab<T extends string> {
  id: T;
  label: string;
  Icon: LucideIcon;
  /** Huy hiệu nhỏ (VD: số bài cần đối chiếu). */
  badge?: string | number;
}

interface ZoneHeaderProps<T extends string> {
  zone: ZoneId;
  title: ReactNode;
  subtitle?: ReactNode;
  eyebrow?: ReactNode;
  actions?: ReactNode;
  tabs?: ReadonlyArray<ZoneTab<T>>;
  activeTab?: T;
  onTabChange?: (id: T) => void;
}

/**
 * Tiêu đề phân khu dạng thẻ 3D thống nhất: khối icon nổi, ruy-băng màu nhận diện,
 * hàng tab 3D bấm lún. Màu tab theo gam màu người dùng chọn.
 */
export function ZoneHeader<T extends string>({
  zone,
  title,
  subtitle,
  eyebrow,
  actions,
  tabs,
  activeTab,
  onTabChange,
}: ZoneHeaderProps<T>) {
  const visual = ZONE_VISUALS[zone];
  const Icon = visual.Icon;

  return (
    <section
      className="tbs-zone-hero tbs-fade-up"
      style={{ '--c1': visual.c1, '--c2': visual.c2 } as CSSProperties}
    >
      <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="tbs-cube shrink-0" aria-hidden>
            <Icon className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            {eyebrow && <div className="tbs-eyebrow">{eyebrow}</div>}
            <h1 className="tbs-display truncate text-lg font-black leading-tight md:text-2xl">{title}</h1>
            {subtitle && (
              <p className="mt-0.5 text-xs leading-relaxed md:text-[13px]" style={{ color: 'var(--text-secondary)' }}>
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>

      {tabs && tabs.length > 0 && (
        <div
          role="tablist"
          className="relative z-10 mt-4 flex gap-2 overflow-x-auto pb-1.5 pt-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map(({ id, label, Icon: TabIcon, badge }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange?.(id)}
                className={`tbs-tab ${active ? 'is-active' : ''}`}
              >
                <TabIcon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
                {badge !== undefined && badge !== 0 && badge !== '' && <span className="tbs-tab-badge">{badge}</span>}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
