/**
 * URL safety helpers. Only ordinary http(s) web links are ever navigated to.
 * Dangerous schemes (javascript:, data:, vbscript:, file:, blob:, etc.) are
 * rejected before any call to window.open / location.assign.
 */

const SCHEME_PATTERN = /^[a-zA-Z][a-zA-Z\d+\-.]*:/;
const CONTROL_CHARS = /[\u0000-\u001F\u007F-\u009F]/;

export function sanitizeUrl(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 4096) return null;
  if (CONTROL_CHARS.test(trimmed)) return null;

  let candidate = trimmed;
  if (candidate.startsWith('//')) candidate = `https:${candidate}`;
  else if (!SCHEME_PATTERN.test(candidate)) candidate = `https://${candidate}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  if (parsed.username || parsed.password) return null;
  if (!parsed.hostname) return null;
  // Reject malformed hosts such as "https://." or whitespace-containing hosts.
  if (parsed.hostname.startsWith('.') || parsed.hostname.endsWith('.') || /\s/.test(parsed.hostname)) {
    return null;
  }
  return parsed.href;
}

export function isValidUrl(raw: string): boolean {
  return sanitizeUrl(raw) !== null;
}

export function hostnameOf(raw: string): string | null {
  const safe = sanitizeUrl(raw);
  if (!safe) return null;
  return new URL(safe).hostname;
}

export function faviconUrlFor(hostname: string): string {
  return `https://icons.duckduckgo.com/ip3/${encodeURIComponent(hostname)}.ico`;
}

export const SEARCH_PROVIDERS = {
  google: { label: 'Google', url: 'https://www.google.com/search?q=' },
  duckduckgo: { label: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
  bing: { label: 'Bing', url: 'https://www.bing.com/search?q=' },
  brave: { label: 'Brave Search', url: 'https://search.brave.com/search?q=' },
  youtube: { label: 'YouTube', url: 'https://www.youtube.com/results?search_query=' },
  wikipedia: { label: 'Wikipedia', url: 'https://en.wikipedia.org/w/index.php?search=' },
} as const;

export type SearchProvider = keyof typeof SEARCH_PROVIDERS;

export function buildSearchUrl(provider: SearchProvider, query: string): string | null {
  const definition = SEARCH_PROVIDERS[provider];
  if (!definition) return null;
  return `${definition.url}${encodeURIComponent(query.trim())}`;
}

/** Only raster images from our allow-list may be embedded in imported backups. */
export function isAllowedDataUrl(dataUrl: unknown): dataUrl is string {
  return (
    typeof dataUrl === 'string' &&
    /^data:image\/(png|jpeg|webp|gif);base64,[a-zA-Z0-9+/=\s]+$/.test(dataUrl) &&
    dataUrl.length <= 12 * 1024 * 1024
  );
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, body] = dataUrl.split(',');
  const mime = /data:([^;]+);/.exec(header)?.[1] ?? 'application/octet-stream';
  const binary = atob(body.replace(/\s/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Could not read image.'));
    reader.readAsDataURL(blob);
  });
}
