/** Resolve public assets safely under any Vite base path (`/` or `/<repo>/`). */
export function assetUrl(path) {
  const base = import.meta.env.BASE_URL || '/';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = String(path).replace(/^\/+/, '');
  return `${cleanBase}${cleanPath}`;
}
