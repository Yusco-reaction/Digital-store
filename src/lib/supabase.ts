import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function readEnvString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function readSupabaseUrl(): string {
  try {
    return readEnvString(import.meta.env.VITE_SUPABASE_URL);
  } catch {
    return '';
  }
}

function readSupabasePublishableKey(): string {
  try {
    return (
      readEnvString(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) ||
      readEnvString(import.meta.env.VITE_SUPABASE_ANON_KEY)
    );
  } catch {
    return '';
  }
}

export const SUPABASE_URL = readSupabaseUrl();
export const SUPABASE_PUBLISHABLE_KEY = readSupabasePublishableKey();

export function hasValidSupabaseEnv(url: string, publishableKey: string): boolean {
  if (!url || !publishableKey) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const isSupabaseConfigured = hasValidSupabaseEnv(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

export const supabaseConfigError = isSupabaseConfigured
  ? null
  : !SUPABASE_URL
    ? 'Supabase URL is missing. Add VITE_SUPABASE_URL in Secrets / Environment Variables.'
    : 'Supabase publishable key is missing. Add VITE_SUPABASE_PUBLISHABLE_KEY (or SUPABASE_ANON_KEY) in Secrets / Environment Variables to enable sign in.';

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
