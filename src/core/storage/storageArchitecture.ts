/**
 * TBS Math Universe — 4-Layer Unified Storage Architecture (Spark Plan Optimized)
 * Single Firebase Project: tpn123-cb59c (asia-southeast1)
 * + Layer 2: Static CDN JSON packs (/data/*.json — 0 DB reads)
 * + Layer 3: Cloudflare R2 (10GB free, 0 egress) -> Drive 3-tier fallback + YouTube Unlisted
 * + Layer 4: Google Drive 5TB & Google Sheets master archive
 */

import { assetUrl } from '@core/assetUrl';

export interface MediaCdnSettings {
  r2PublicBaseUrl: string;
  preferR2OverDrive: boolean;
}

export const UNIFIED_STORAGE_REGISTRY = {
  schema: 'tbs-storage-architecture/v4',
  targetScale: 'K1-K12 School & Community (Spark Free Tier -> Blaze Seamless Upgrade)',
  layer1_firebase: {
    projectId: 'tpn123-cb59c',
    hostingUrl: 'https://tpn123-cb59c.web.app',
    rtdbUrl: 'https://tpn123-cb59c-default-rtdb.asia-southeast1.firebasedatabase.app',
    region: 'asia-southeast1',
    plan: 'spark-free',
    upgradeSeam: 'blaze-cloud-functions',
  },
  layer2_staticCdn: {
    baseUrl: assetUrl('data'),
    manifestPath: assetUrl('data/bankq-manifest.json'),
    taxonomyPath: assetUrl('data/taxonomy-k1-12.json'),
    gradePackPattern: assetUrl('data/bankq-k{grade}.json'),
  },
  layer3_mediaOffload: {
    r2FreeTierGb: 10,
    driveImagesFolderId: '1SF1FZAyt_QvRbIgljgNKOV6dckjHzEzm',
    youtubeHost: 'https://www.youtube-nocookie.com/embed/',
  },
  layer4_masterArchive: {
    bankqSheetId: '1NH6kjk06qdVdYmoXRHhUB-X1HKxyKD7KvztmlFFqxr4',
    hotroSheetId: '1CQLHNdPjGpSN2BOkj3EFrlMwsISGGZoztp4UcT_2WlA',
    hotroBackupFolderId: '1BtOQ-AkU9uQJCO9TVrvaMhgY_LoALV7Q',
    chamDiemSheetId: '1ZOOb42T6u6UzSlNp48syAPzy-hoJ2Y8Ga2GvvgblnGY',
    chamDiemDriveFolderId: '1A9Mz9SP8UDS-VavgzUAA2V_aYwIx6Qe4',
    vuiHocToanTrackerSheetId: '1KVAon1ZayOMqSM9m6Mra_Yepr5K5R8QIdaWlZLSg-i4',
  },
} as const;

const CDN_STORAGE_KEY = 'tbs_universe_media_cdn_v4';

export function loadMediaCdnSettings(): MediaCdnSettings {
  try {
    const raw = localStorage.getItem(CDN_STORAGE_KEY);
    if (!raw) return { r2PublicBaseUrl: '', preferR2OverDrive: true };
    const parsed = JSON.parse(raw) as Partial<MediaCdnSettings>;
    return {
      r2PublicBaseUrl: typeof parsed.r2PublicBaseUrl === 'string' ? parsed.r2PublicBaseUrl.trim() : '',
      preferR2OverDrive: parsed.preferR2OverDrive !== false,
    };
  } catch {
    return { r2PublicBaseUrl: '', preferR2OverDrive: true };
  }
}

export function saveMediaCdnSettings(settings: MediaCdnSettings): void {
  const cleanBase = settings.r2PublicBaseUrl.trim().replace(/\/+$/, '');
  localStorage.setItem(
    CDN_STORAGE_KEY,
    JSON.stringify({ r2PublicBaseUrl: cleanBase, preferR2OverDrive: settings.preferR2OverDrive })
  );
}

export function extractGoogleDriveFileId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{20,60}$/.test(trimmed)) return trimmed;
  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{15,})/,
    /drive\.google\.com\/open\?id=([a-zA-Z0-9_-]{15,})/,
    /drive\.google\.com\/uc\?(?:[^#]*&)?id=([a-zA-Z0-9_-]{15,})/,
    /drive\.google\.com\/thumbnail\?(?:[^#]*&)?id=([a-zA-Z0-9_-]{15,})/,
    /lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]{15,})/,
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m?.[1]) return m[1];
  }
  return null;
}

/**
 * Resolves a math image reference into an ordered fallback chain:
 * Cloudflare R2 (webp -> png) -> Google Drive lh3 -> Drive thumbnail -> Drive uc.
 */
export function resolveMathImageUrls(ref: string, cdn?: MediaCdnSettings): string[] {
  const driveId = extractGoogleDriveFileId(ref);
  if (!driveId) {
    return ref.trim() ? [ref.trim()] : [];
  }
  const activeCdn = cdn ?? loadMediaCdnSettings();
  const urls: string[] = [];
  if (activeCdn.preferR2OverDrive && activeCdn.r2PublicBaseUrl) {
    const base = activeCdn.r2PublicBaseUrl.replace(/\/+$/, '');
    urls.push(`${base}/${driveId}.webp`, `${base}/${driveId}.png`);
  }
  urls.push(
    `https://lh3.googleusercontent.com/d/${driveId}=w1600`,
    `https://drive.google.com/thumbnail?id=${driveId}&sz=w1600`,
    `https://drive.google.com/uc?export=view&id=${driveId}`
  );
  return urls;
}

export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  const patterns = [
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube(?:-nocookie)?\.com\/watch\?(?:[^#]*&)?v=([a-zA-Z0-9_-]{11})/,
    /youtube(?:-nocookie)?\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube(?:-nocookie)?\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m?.[1]) return m[1];
  }
  return null;
}

export function buildYouTubeNoCookieEmbedUrl(input: string): string | null {
  const videoId = extractYouTubeVideoId(input);
  if (!videoId) return null;
  return `${UNIFIED_STORAGE_REGISTRY.layer3_mediaOffload.youtubeHost}${videoId}?rel=0&modestbranding=1`;
}

/**
 * Deterministic 64-bit FNV-1a hex content hash for deduplicating math questions
 * across BankQ, ExTest, S.Tex Studio, and Community imports.
 */
export function computeCanonicalQuestionHash(stem: string, options: string[] = []): string {
  const normalized = [stem, ...options]
    .join('\n')
    .toLowerCase()
    .replace(/\\(dfrac|tfrac)\b/g, '\\frac')
    .replace(/\\(left|right|displaystyle)\b/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\$\s+/g, '$')
    .replace(/\s+\$/g, '$')
    .trim();

  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < normalized.length; i++) {
    const c = normalized.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c ^ (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return (
    (h1 >>> 0).toString(16).padStart(8, '0') +
    (h2 >>> 0).toString(16).padStart(8, '0')
  );
}
