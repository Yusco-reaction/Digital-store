import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  normalizeEnvValue,
  normalizeSupabaseUrl,
  validateSupabaseUrl,
} from '../utils/supabaseEnv';

function readSupabaseUrl(): string {
  try {
    return normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
  } catch {
    return '';
  }
}

function readSupabasePublishableKey(): string {
  try {
    return (
      normalizeEnvValue(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) ||
      normalizeEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY) ||
      normalizeEnvValue(import.meta.env.VITE_SUPABASE_KEY)
    );
  } catch {
    return '';
  }
}

export const SUPABASE_URL = readSupabaseUrl();
export const SUPABASE_PUBLISHABLE_KEY = readSupabasePublishableKey();

export function hasValidSupabaseEnv(url: string, publishableKey: string): boolean {
  if (!publishableKey) return false;
  return validateSupabaseUrl(url).valid;
}

const urlValidation = validateSupabaseUrl(SUPABASE_URL);

export const isSupabaseConfigured = hasValidSupabaseEnv(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

export const supabaseConfigError = isSupabaseConfigured
  ? null
  : !urlValidation.valid
    ? urlValidation.reason === 'dashboard_url'
      ? 'VITE_SUPABASE_URL is pointing to supabase.com/dashboard instead of your Project API URL (https://ueknctulphuprokpmlla.supabase.co).'
      : urlValidation.reason === 'redirect_url'
        ? 'VITE_SUPABASE_URL contains a redirect link instead of https://ueknctulphuprokpmlla.supabase.co.'
        : 'Supabase URL is missing or invalid. Set VITE_SUPABASE_URL to https://ueknctulphuprokpmlla.supabase.co.'
    : 'Supabase publishable key is missing. Add VITE_SUPABASE_PUBLISHABLE_KEY (or SUPABASE_ANON_KEY) in Secrets / Environment Variables to enable sign in.';

/**
 * In-memory token storage adapter:
 * - Access & refresh JWTs remain strictly in JS memory and are NEVER persisted to
 *   localStorage or sessionStorage (mitigating XSS token theft).
 * - Only short-lived PKCE `-code-verifier` keys are bridged through sessionStorage
 *   across OAuth redirects and immediately cleared once read or removed.
 */
function createSecureAuthStorage() {
  const memoryTokens = new Map<string, string>();

  const purgeLegacyBrowserTokens = () => {
    if (typeof window === 'undefined') return;
    for (const store of [window.localStorage, window.sessionStorage]) {
      try {
        const keysToDelete: string[] = [];
        for (let i = 0; i < store.length; i += 1) {
          const k = store.key(i);
          if (k && /^sb-.*-auth-token/.test(k)) {
            keysToDelete.push(k);
          }
        }
        for (const k of keysToDelete) {
          store.removeItem(k);
        }
      } catch {
        // Ignore storage access errors in restricted frames
      }
    }
  };

  purgeLegacyBrowserTokens();

  const isPkceVerifierKey = (key: string) => key.endsWith('-code-verifier');

  return {
    getItem(key: string): string | null {
      const memValue = memoryTokens.get(key);
      if (memValue !== undefined) {
        return memValue;
      }
      if (typeof window !== 'undefined' && isPkceVerifierKey(key)) {
        try {
          return window.sessionStorage.getItem(key);
        } catch {
          return null;
        }
      }
      return null;
    },
    setItem(key: string, value: string): void {
      memoryTokens.set(key, value);
      if (typeof window !== 'undefined' && isPkceVerifierKey(key)) {
        try {
          window.sessionStorage.setItem(key, value);
        } catch {
          // Ignore storage quota errors
        }
      }
    },
    removeItem(key: string): void {
      memoryTokens.delete(key);
      if (typeof window !== 'undefined') {
        try {
          window.sessionStorage.removeItem(key);
          window.localStorage.removeItem(key);
        } catch {
          // Ignore storage errors
        }
      }
    },
  };
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: createSecureAuthStorage(),
      },
    })
  : null;
