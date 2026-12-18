import { isSafeHttpUrl, sanitizeInternalRedirectPath } from './security';

export type PortalMode = 'user' | 'admin' | 'combined';

export const DEFAULT_USER_PORTAL_URL = 'https://ibn-store-user.onrender.com';
export const DEFAULT_ADMIN_PORTAL_URL = 'https://ibn-store-admin.onrender.com';

export interface PortalEnvConfig {
  userPortalUrl?: string;
  adminPortalUrl?: string;
}

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function isLocalhostOrigin(origin: string): boolean {
  try {
    const parsed = new URL(origin);
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '[::1]'
    );
  } catch {
    return true;
  }
}

export function resolvePortalPath(path: string, portalMode: PortalMode): string {
  const clean = sanitizeInternalRedirectPath(path, '/');
  if (portalMode === 'user') {
    if (clean === '/store') return '/';
    return clean;
  }
  if (portalMode === 'admin') {
    return '/';
  }
  return clean;
}

export function isAdminRoutePath(pathname: string): boolean {
  const clean = pathname.split('?')[0].trim();
  return (
    clean === '/' ||
    clean === '' ||
    clean === '/admin' ||
    clean === '/admin.html' ||
    clean.startsWith('/admin/')
  );
}

export function buildCrossPortalUrl(
  targetPortal: 'user' | 'admin',
  path: string,
  portalMode: PortalMode,
  envConfig?: PortalEnvConfig
): { external: boolean; url: string } {
  const cleanPath = sanitizeInternalRedirectPath(path, '/');

  if (portalMode === 'combined') {
    if (targetPortal === 'admin') {
      return { external: false, url: '/' };
    }
    return { external: false, url: cleanPath === '/' ? '/store' : cleanPath };
  }

  if (portalMode === 'admin' && targetPortal === 'user') {
    const rawUserUrl = normalizeBaseUrl(envConfig?.userPortalUrl || '');
    const base =
      rawUserUrl && isSafeHttpUrl(rawUserUrl) ? rawUserUrl : DEFAULT_USER_PORTAL_URL;
    const normalizedPath = cleanPath === '/store' ? '/' : cleanPath;
    return {
      external: true,
      url: `${base}${normalizedPath === '/' ? '' : normalizedPath}`,
    };
  }

  if (portalMode === 'user' && targetPortal === 'admin') {
    const rawAdminUrl = normalizeBaseUrl(envConfig?.adminPortalUrl || '');
    const base =
      rawAdminUrl && isSafeHttpUrl(rawAdminUrl) ? rawAdminUrl : DEFAULT_ADMIN_PORTAL_URL;
    return {
      external: true,
      url: `${base}${cleanPath === '/' ? '' : cleanPath}`,
    };
  }

  return {
    external: false,
    url: resolvePortalPath(cleanPath, portalMode),
  };
}

export function buildAuthRedirectUrl(
  path: string,
  portalMode: PortalMode,
  currentOrigin?: string,
  envConfig?: PortalEnvConfig
): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const fallbackBase =
    portalMode === 'admin'
      ? normalizeBaseUrl(envConfig?.adminPortalUrl || DEFAULT_ADMIN_PORTAL_URL)
      : normalizeBaseUrl(envConfig?.userPortalUrl || DEFAULT_USER_PORTAL_URL);

  const origin =
    currentOrigin && !isLocalhostOrigin(currentOrigin)
      ? normalizeBaseUrl(currentOrigin)
      : fallbackBase;

  return `${origin}${cleanPath === '/' ? '' : cleanPath}`;
}

export function parseAuthCallbackUrl(search: string, hash: string): {
  hasAuthTokens: boolean;
  isRecovery: boolean;
  errorMessage: string | null;
} {
  const searchParams = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const hashClean = hash.startsWith('#') ? hash.slice(1) : hash;
  const hashParams = new URLSearchParams(hashClean);

  const rawError =
    searchParams.get('error_description') ||
    hashParams.get('error_description') ||
    searchParams.get('error') ||
    hashParams.get('error');

  const type = searchParams.get('type') || hashParams.get('type') || '';
  const hasCode = searchParams.has('code');
  const hasToken = hashParams.has('access_token') || searchParams.has('token_hash');

  return {
    hasAuthTokens: hasCode || hasToken || Boolean(rawError),
    isRecovery: type.toLowerCase() === 'recovery',
    errorMessage: rawError ? rawError.replace(/\+/g, ' ').trim() : null,
  };
}

export function getEnvPortalConfig(): PortalEnvConfig {
  try {
    return {
      userPortalUrl: import.meta.env?.VITE_USER_PORTAL_URL,
      adminPortalUrl: import.meta.env?.VITE_ADMIN_PORTAL_URL,
    };
  } catch {
    return {};
  }
}
