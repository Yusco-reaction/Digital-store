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

export function resolvePortalPath(path: string, portalMode: PortalMode): string {
  const clean = path.trim() || '/';
  if (portalMode === 'user') {
    if (clean === '/store') return '/';
    return clean.startsWith('/') ? clean : `/${clean}`;
  }
  if (portalMode === 'admin') {
    return '/';
  }
  return clean.startsWith('/') ? clean : `/${clean}`;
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
  const cleanPath = path.startsWith('/') ? path : `/${path}`;

  if (portalMode === 'combined') {
    if (targetPortal === 'admin') {
      return { external: false, url: '/' };
    }
    return { external: false, url: cleanPath === '/' ? '/store' : cleanPath };
  }

  if (portalMode === 'admin' && targetPortal === 'user') {
    const base = normalizeBaseUrl(envConfig?.userPortalUrl || DEFAULT_USER_PORTAL_URL);
    const normalizedPath = cleanPath === '/store' ? '/' : cleanPath;
    return {
      external: true,
      url: `${base}${normalizedPath === '/' ? '' : normalizedPath}`,
    };
  }

  if (portalMode === 'user' && targetPortal === 'admin') {
    const base = normalizeBaseUrl(envConfig?.adminPortalUrl || DEFAULT_ADMIN_PORTAL_URL);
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

export function getEnvPortalConfig(): PortalEnvConfig {
  try {
    const meta = import.meta as unknown as { env?: Record<string, string | undefined> };
    return {
      userPortalUrl: meta.env?.VITE_USER_PORTAL_URL,
      adminPortalUrl: meta.env?.VITE_ADMIN_PORTAL_URL,
    };
  } catch {
    return {};
  }
}
