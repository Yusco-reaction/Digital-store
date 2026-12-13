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

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
