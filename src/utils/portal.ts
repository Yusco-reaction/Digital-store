export type PortalMode = 'combined' | 'user' | 'admin';

const ADMIN_ONLY_PREFIXES = ['/admin'];

export function isAdminRoutePath(pathname: string): boolean {
  const clean = pathname.split('?')[0] || '/';
  return (
    clean === '/' ||
    clean === '' ||
    clean === '/admin' ||
    clean === '/admin.html' ||
    ADMIN_ONLY_PREFIXES.some((prefix) => clean.startsWith(`${prefix}/`))
  );
}

export function normalizePortalPath(rawPath: string, portalMode: PortalMode): string {
  const [rawPathname = '/', search = ''] = rawPath.split('?');
  const suffix = search ? `?${search}` : '';

  if (portalMode === 'combined') {
    return rawPath || '/';
  }

  if (portalMode === 'user') {
    if (isAdminRoutePath(rawPathname) || rawPathname === '/user.html') {
      return `/store${suffix}`;
    }
    return `${rawPathname}${suffix}`;
  }

  // portalMode === 'admin'
  return `/${suffix}`;
}

export function shouldExitOnAndroidBack(pathname: string, portalMode: PortalMode): boolean {
  const clean = pathname.split('?')[0] || '/';
  if (portalMode === 'admin') {
    return true;
  }
  if (portalMode === 'user') {
    return clean === '/' || clean === '' || clean === '/store' || clean === '/user.html';
  }
  return clean === '/' || clean === '' || clean === '/store';
}

export interface CapacitorTargetSpec {
  target: 'user' | 'admin';
  appId: string;
  appName: string;
  webDir: string;
  apkFilename: string;
}

export const CAPACITOR_TARGET_SPECS: Record<'user' | 'admin', CapacitorTargetSpec> = {
  user: {
    target: 'user',
    appId: 'com.digitalsoko.user',
    appName: 'DigitalSoko',
    webDir: 'dist-user',
    apkFilename: 'digitalsoko-user-portal.apk',
  },
  admin: {
    target: 'admin',
    appId: 'com.digitalsoko.admin',
    appName: 'DigitalSoko Admin',
    webDir: 'dist-admin',
    apkFilename: 'digitalsoko-admin-dashboard.apk',
  },
};
