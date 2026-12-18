import { isBlockedInternalHostname, sanitizeErrorForDisplay } from './security';

export function normalizeEnvValue(value: unknown): string {
  if (typeof value !== 'string') return '';
  let trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function normalizeSupabaseUrl(raw: unknown): string {
  const cleaned = normalizeEnvValue(raw);
  if (!cleaned) return '';

  try {
    const parsed = new URL(cleaned);
    if (
      (parsed.hostname === 'www.google.com' || parsed.hostname === 'google.com') &&
      parsed.pathname === '/url'
    ) {
      const target = parsed.searchParams.get('q') || parsed.searchParams.get('url');
      if (target) {
        return normalizeSupabaseUrl(target);
      }
    }

    const host = parsed.hostname.toLowerCase();
    const isSupabaseProjectHost =
      host.endsWith('.supabase.co') ||
      host.endsWith('.supabase.in') ||
      host.endsWith('.supabase.net');
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    if (
      isSupabaseProjectHost &&
      /^\/(rest|auth|storage|functions|graphql|realtime)\/v\d+(\/.*)?$/i.test(cleanPath)
    ) {
      return parsed.origin;
    }

    return parsed.toString().replace(/\/+$/, '');
  } catch {
    return cleaned.replace(/\/+$/, '');
  }
}

export function validateSupabaseUrl(
  rawUrl: string
): { valid: true } | { valid: false; reason: 'missing' | 'invalid_format' | 'dashboard_url' | 'redirect_url' } {
  const url = normalizeSupabaseUrl(rawUrl);
  if (!url) {
    return { valid: false, reason: 'missing' };
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { valid: false, reason: 'invalid_format' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { valid: false, reason: 'invalid_format' };
  }

  const host = parsed.hostname.toLowerCase();
  if (host === 'supabase.com' || host.endsWith('.supabase.com')) {
    return { valid: false, reason: 'dashboard_url' };
  }
  if (host === 'google.com' || host === 'www.google.com') {
    return { valid: false, reason: 'redirect_url' };
  }
  if (isBlockedInternalHostname(host)) {
    return { valid: false, reason: 'invalid_format' };
  }

  return { valid: true };
}

export function formatSupabaseErrorMessage(error: unknown, supabaseUrl?: string): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message: unknown }).message)
        : String(error ?? '');
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();

  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('load failed')
  ) {
    let hostNote = '';
    if (supabaseUrl) {
      try {
        hostNote = ` (${new URL(supabaseUrl).host})`;
      } catch {
        hostNote = '';
      }
    }
    return `Unable to reach Supabase${hostNote}. Verify VITE_SUPABASE_URL is set to your exact https://<project>.supabase.co URL (not a google.com/url redirect or dashboard link) and check your internet connection.`;
  }

  const isProd = Boolean(
    typeof import.meta !== 'undefined' &&
      (import.meta as { env?: { PROD?: boolean } }).env?.PROD
  );
  return sanitizeErrorForDisplay(trimmed || 'Unexpected Supabase request error.', isProd);
}
