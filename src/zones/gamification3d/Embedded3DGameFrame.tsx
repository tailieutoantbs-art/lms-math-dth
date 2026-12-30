import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ExternalLink, Maximize2, Minimize2, Sparkles } from 'lucide-react';
import { assetUrl } from '@core/assetUrl';
import { useAuth } from '@core/auth/AuthContext';

interface Embedded3DGameFrameProps {
  /** Relative path under public/, e.g. 'vui-hoc-toan/VUI_HOC_TOAN_TBS_GAMES/k12_tho_san_hang_s_3d.html' */
  enginePath: string;
  title: string;
  subtitle?: string;
  freeUnlockAll3D?: boolean;
  onClose?: () => void;
  closeLabel?: string;
}

/**
 * Renders the full bespoke original Three.js / Canvas 2D game from `VUI_HOC_TOAN_TBS`
 * with unified RBAC bridge (authenticated save vs guest free-play no-save) + Fullscreen controls.
 */
export function Embedded3DGameFrame({
  enginePath,
  title,
  subtitle,
  freeUnlockAll3D = false,
  onClose,
  closeLabel = 'Chọn thế giới khác',
}: Embedded3DGameFrameProps) {
  const { firebaseUser, profile, isAuthenticated, isFreeCandidate, effectiveRole } = useAuth();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const iframeSrc = useMemo(() => {
    const base = assetUrl(enginePath);
    const params = new URLSearchParams({
      embed: '1',
      auth: isAuthenticated ? '1' : '0',
      role: isAuthenticated ? effectiveRole : 'guest',
      uid: firebaseUser?.uid ?? 'guest',
      name: profile?.displayName || firebaseUser?.email || (isAuthenticated ? 'Học sinh TBS' : 'Thí sinh Tự do'),
      freeUnlock: freeUnlockAll3D ? '1' : '0',
    });
    return `${base}?${params.toString()}`;
  }, [enginePath, isAuthenticated, effectiveRole, firebaseUser?.uid, firebaseUser?.email, profile?.displayName, freeUnlockAll3D]);

  // Sync live auth state changes into an already-loaded iframe
  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(
        {
          type: 'tbs-auth-sync',
          isAuth: isAuthenticated,
          role: isAuthenticated ? effectiveRole : 'guest',
          uid: firebaseUser?.uid ?? 'guest',
          name: profile?.displayName || firebaseUser?.email || (isAuthenticated ? 'Học sinh TBS' : 'Thí sinh Tự do'),
          freeUnlock: freeUnlockAll3D,
        },
        '*'
      );
    } catch {
      // ignore
    }
  }, [isAuthenticated, effectiveRole, firebaseUser?.uid, firebaseUser?.email, profile?.displayName, freeUnlockAll3D]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && hostRef.current) {
        await hostRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // ignore
    }
  };

  return (
    <div
      ref={hostRef}
      className="tbs-card overflow-hidden p-0"
      style={{ background: '#070b14' }}
    >
      {/* Top Engine Toolbar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
        style={{ background: 'var(--bg-surface)', borderBottom: '1px solid var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-center gap-2">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="tbs-pill-btn inline-flex items-center gap-1 font-bold"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> {closeLabel}
            </button>
          )}
          <div className="leading-tight">
            <div className="flex items-center gap-1.5 font-extrabold">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              <span>{title}</span>
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                Bản gốc 3D Đầy đủ
              </span>
            </div>
            {subtitle && (
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {subtitle}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold ${
              isFreeCandidate
                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {isFreeCandidate ? '🎯 Chơi Tự Do (Không lưu)' : '✅ Đã đăng nhập (Lưu XP & Sao)'}
          </span>

          <a
            href={iframeSrc}
            target="_blank"
            rel="noreferrer"
            className="tbs-pill-btn inline-flex items-center gap-1"
            title="Mở bản 3D đầy đủ ở tab riêng"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Tab mới
          </a>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="tbs-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-xs"
            title="Phóng toàn màn hình để trình chiếu hoặc chơi mượt nhất"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            {isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
          </button>
        </div>
      </div>

      {/* Embedded Full Original 3D Game Canvas */}
      <iframe
        ref={iframeRef}
        src={iframeSrc}
        title={title}
        allow="fullscreen; autoplay; microphone"
        className={`w-full border-0 bg-slate-950 ${isFullscreen ? 'h-[calc(100vh-48px)]' : 'h-[76vh] min-h-[640px]'}`}
      />
    </div>
  );
}
