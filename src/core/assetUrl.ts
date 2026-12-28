/**
 * Resolves a public static asset path relative to Vite's configured `base` (`/` or `/lms-math-dth/`).
 * Keeps Firebase Hosting (`/`), local dev (`/`), and GitHub Pages subpath (`/lms-math-dth/`) all working identically.
 */
export function assetUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = relativePath.replace(/^\/+/, '');
  return `${normalizedBase}${cleanPath}`;
}

/**
 * Returns the full browser base URL of the deployed app (always ending with `/`),
 * e.g. `https://hungdt.web.app/` or `https://tailieutoantbs-art.github.io/lms-math-dth/`.
 */
export function getAppBaseUrl(): string {
  if (typeof window === 'undefined') return 'https://hungdt.web.app/';
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return new URL(normalizedBase, window.location.origin).toString();
}
