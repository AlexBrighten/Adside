import type { SiteIntel } from '@/types/adside';

export const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export const REQUEST_TIMEOUT_MS = 12_000;

export function normalizeUrl(rawUrl: string): { url: string; domain: string } {
  let cleaned = rawUrl.trim();
  if (!/^https?:\/\//i.test(cleaned)) {
    cleaned = `https://${cleaned}`;
  }
  const parsed = new URL(cleaned);
  let domain = (parsed.hostname || '').toLowerCase();
  if (domain.startsWith('www.')) {
    domain = domain.slice(4);
  }
  return { url: cleaned, domain };
}

export function isBlockedHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) {
    return true;
  }
  if (host === '::1' || host === '0:0:0:0:0:0:0:1' || host.startsWith('fe80:') || host.startsWith('fc') || host.startsWith('fd')) {
    return true;
  }
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    ) {
      return true;
    }
  }
  return false;
}

export function assertSafePublicUrl(rawUrl: string): { url: string; domain: string } {
  const { url, domain } = normalizeUrl(rawUrl);
  const parsed = new URL(url);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are supported.');
  }
  if (!domain || !domain.includes('.') || isBlockedHostname(parsed.hostname)) {
    throw new Error('Please provide a valid public domain URL.');
  }
  return { url, domain };
}

export function normalizeDomainKey(domain: string): string {
  return String(domain || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0];
}

export function safeSlug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'company';
}

export function cleanText(text: string | null | undefined, maxLen = 0): string {
  const collapsed = (text || '').replace(/\s+/g, ' ').trim();
  if (maxLen > 0 && collapsed.length > maxLen) {
    return `${collapsed.slice(0, maxLen - 1).trimEnd()}…`;
  }
  return collapsed;
}

export function inferCompanyName(domain: string, site: SiteIntel, explicitName?: string | null): string {
  if (explicitName && explicitName.trim()) {
    return explicitName.trim();
  }
  if (site.title) {
    const head = site.title.split(/\s+[|\-—:]\s+/)[0]?.trim() || '';
    if (head.length >= 2 && head.length <= 28) {
      return head;
    }
  }
  const root = domain.split('.')[0] || 'company';
  return root.charAt(0).toUpperCase() + root.slice(1);
}

export function formatUtcTimestamp(date = new Date()): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const min = String(date.getUTCMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min} UTC`;
}

export function escapeHtml(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = REQUEST_TIMEOUT_MS
): Promise<Response> {
  return fetch(url, {
    ...init,
    headers: {
      'User-Agent': USER_AGENT,
      ...(init.headers || {}),
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
  });
}
