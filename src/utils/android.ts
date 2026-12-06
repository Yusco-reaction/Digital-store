import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { type PortalMode, shouldExitOnAndroidBack } from './portal';

export async function syncAndroidStatusBar(theme: 'light' | 'dark'): Promise<void> {
  if (typeof window === 'undefined' || !Capacitor.isNativePlatform()) {
    return;
  }
  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setStyle({
      style: theme === 'dark' ? Style.Dark : Style.Light,
    });
    await StatusBar.setBackgroundColor({
      color: theme === 'dark' ? '#0F141F' : '#FFFFFF',
    });
  } catch {
    // Ignore unsupported platform calls
  }
}

export function setupAndroidHardwareBackButton(
  getPortalMode: () => PortalMode,
  getPathname: () => string
): () => void {
  if (typeof window === 'undefined' || !Capacitor.isNativePlatform()) {
    return () => {};
  }

  let removed = false;
  let listenerHandle: { remove: () => Promise<void> } | null = null;

  CapacitorApp.addListener('backButton', ({ canGoBack }) => {
    const mode = getPortalMode();
    const pathname = getPathname();
    if (!shouldExitOnAndroidBack(pathname, mode) && (canGoBack || window.history.length > 1)) {
      window.history.back();
      return;
    }
    CapacitorApp.exitApp().catch(() => {
      // Ignore exit errors
    });
  })
    .then((handle) => {
      if (removed) {
        handle.remove().catch(() => {});
      } else {
        listenerHandle = handle;
      }
    })
    .catch(() => {
      // Ignore listener setup failures on non-native environments
    });

  return () => {
    removed = true;
    listenerHandle?.remove().catch(() => {});
  };
}
