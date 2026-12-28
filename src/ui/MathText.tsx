import { useMemo, useState } from 'react';
import katex from 'katex';
import { ExternalLink, Image as ImageIcon, PlayCircle, X, ZoomIn } from 'lucide-react';
import {
  buildYouTubeNoCookieEmbedUrl,
  resolveMathImageUrls,
} from '@core/storage/storageArchitecture';
import { sanitizeInlineSvg } from '@core/storage/imageTools';

interface MathTextProps {
  text: string;
  className?: string;
}

export type MathToken =
  | { kind: 'text'; value: string }
  | { kind: 'inline'; value: string }
  | { kind: 'display'; value: string }
  | { kind: 'image'; ref: string }
  | { kind: 'svg'; markup: string }
  | { kind: 'video'; ref: string };

const katexCache = new Map<string, string>();
const MAX_CACHE = 500;

function renderFormula(tex: string, displayMode: boolean): string {
  const key = `${displayMode ? 'D' : 'I'}:${tex}`;
  const cached = katexCache.get(key);
  if (cached !== undefined) return cached;

  let html: string;
  try {
    html = katex.renderToString(tex, {
      displayMode,
      throwOnError: false,
      strict: false,
    });
  } catch {
    html = tex;
  }

  if (katexCache.size >= MAX_CACHE) {
    const firstKey = katexCache.keys().next().value;
    if (firstKey) katexCache.delete(firstKey);
  }
  katexCache.set(key, html);
  return html;
}

/**
 * Parses mixed Vietnamese Math text containing inline/display KaTeX (`$...$`, `$$...$$`),
 * inline image refs (`[Hình: ...]`), inline SVG diagrams (`[SVG: <svg>...</svg>]`),
 * and YouTube embeds (`[Video: ...]` / `[YouTube: ...]`).
 */
export function tokenizeMathText(text: string): MathToken[] {
  const tokens: MathToken[] = [];
  const re =
    /\[Hình:\s*([^\]]+)\]|\[SVG:\s*(<svg[\s\S]*?<\/svg>)\]|\[(?:Video|YouTube):\s*([^\]]+)\]|\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/gi;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) {
      tokens.push({ kind: 'text', value: text.slice(last, m.index) });
    }
    if (m[1] !== undefined) {
      tokens.push({ kind: 'image', ref: m[1].trim() });
    } else if (m[2] !== undefined) {
      tokens.push({ kind: 'svg', markup: sanitizeInlineSvg(m[2].trim()) });
    } else if (m[3] !== undefined) {
      tokens.push({ kind: 'video', ref: m[3].trim() });
    } else if (m[4] !== undefined) {
      tokens.push({ kind: 'display', value: m[4] });
    } else if (m[5] !== undefined) {
      tokens.push({ kind: 'inline', value: m[5] });
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) {
    tokens.push({ kind: 'text', value: text.slice(last) });
  }
  return tokens;
}

function FallbackMathImage({ imageRef }: { imageRef: string }) {
  const isDataUrl = imageRef.startsWith('data:image/');
  const urls = useMemo(
    () => (isDataUrl ? [imageRef] : resolveMathImageUrls(imageRef)),
    [imageRef, isDataUrl]
  );
  const [urlIdx, setUrlIdx] = useState(0);
  const [failedAll, setFailedAll] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  if (failedAll || urls.length === 0) {
    return (
      <a
        href={imageRef}
        target="_blank"
        rel="noreferrer"
        className="my-2 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium"
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          color: 'var(--accent-primary)',
        }}
      >
        <ImageIcon className="h-3.5 w-3.5" />
        Mở hình vẽ minh họa
        <ExternalLink className="h-3 w-3" />
      </a>
    );
  }

  const activeSrc = urls[urlIdx]!;

  return (
    <span className="my-2 block">
      <button
        type="button"
        onClick={() => setLightboxOpen(true)}
        className="group relative inline-block cursor-zoom-in rounded-xl border bg-white p-1.5 shadow-sm transition hover:shadow-md"
        style={{ borderColor: 'var(--border-subtle)' }}
        title="Bấm để phóng to hình vẽ"
      >
        <img
          src={activeSrc}
          alt="Hình vẽ Toán học"
          loading="lazy"
          onError={() => {
            if (urlIdx + 1 < urls.length) {
              setUrlIdx(urlIdx + 1);
            } else {
              setFailedAll(true);
            }
          }}
          className="max-h-60 object-contain"
        />
        <span className="pointer-events-none absolute bottom-2 right-2 flex items-center gap-1 rounded-md bg-slate-900/75 px-1.5 py-0.5 text-[10px] font-medium text-white opacity-0 transition group-hover:opacity-100">
          <ZoomIn className="h-3 w-3" /> Phóng to
        </span>
      </button>

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
          onClick={() => setLightboxOpen(false)}
        >
          <div className="relative max-h-[90vh] max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="absolute -right-2 -top-2 rounded-full bg-slate-900 p-2 text-white shadow-lg"
              aria-label="Đóng ảnh phóng to"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={activeSrc}
              alt="Hình vẽ Toán học phóng to"
              className="max-h-[85vh] max-w-full rounded-2xl bg-white p-2 object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
    </span>
  );
}

/**
 * XSS-safe, LRU-cached KaTeX + 3-tier R2/Drive/DataURL Image (with Lightbox) +
 * Sanitized inline SVG + YouTube Unlisted rich renderer.
 */
export function MathText({ text, className }: MathTextProps) {
  const tokens = useMemo(() => tokenizeMathText(text), [text]);

  return (
    <span className={className}>
      {tokens.map((tok, idx) => {
        if (tok.kind === 'text') {
          return <span key={idx}>{tok.value}</span>;
        }
        if (tok.kind === 'image') {
          return <FallbackMathImage key={`${idx}-${tok.ref}`} imageRef={tok.ref} />;
        }
        if (tok.kind === 'svg') {
          return (
            <span
              key={idx}
              className="my-2 block max-w-md rounded-xl border bg-white p-2 shadow-sm"
              style={{ borderColor: 'var(--border-subtle)' }}
              dangerouslySetInnerHTML={{ __html: tok.markup }}
            />
          );
        }
        if (tok.kind === 'video') {
          const embed = buildYouTubeNoCookieEmbedUrl(tok.ref);
          if (!embed) return null;
          return (
            <span
              key={idx}
              className="my-2 block max-w-md overflow-hidden rounded-xl border"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <span
                className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold"
                style={{ background: 'var(--bg-surface)' }}
              >
                <PlayCircle className="h-3.5 w-3.5 text-rose-500" />
                Video bài giảng YouTube
              </span>
              <iframe
                src={embed}
                title="Video bài giảng Toán học"
                className="aspect-video w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </span>
          );
        }
        return (
          <span
            key={idx}
            dangerouslySetInnerHTML={{
              __html: renderFormula(tok.value, tok.kind === 'display'),
            }}
          />
        );
      })}
    </span>
  );
}
