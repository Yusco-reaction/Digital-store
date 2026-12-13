import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatSupabaseErrorMessage,
  normalizeEnvValue,
  normalizeSupabaseUrl,
  validateSupabaseUrl,
} from './supabaseEnv';

test('normalizeEnvValue trims whitespace and matching wrapping quotes', () => {
  assert.equal(normalizeEnvValue('  "abc123"  '), 'abc123');
  assert.equal(normalizeEnvValue("  'https://ueknctulphuprokpmlla.supabase.co' "), 'https://ueknctulphuprokpmlla.supabase.co');
  assert.equal(normalizeEnvValue(undefined), '');
});

test('normalizeSupabaseUrl unwraps Google redirect wrapper URLs and strips API subpaths/slashes', () => {
  const wrapped = 'https://www.google.com/url?sa=E&q=https%3A%2F%2Fueknctulphuprokpmlla.supabase.co';
  assert.equal(normalizeSupabaseUrl(wrapped), 'https://ueknctulphuprokpmlla.supabase.co');
  assert.equal(
    normalizeSupabaseUrl('https://ueknctulphuprokpmlla.supabase.co///'),
    'https://ueknctulphuprokpmlla.supabase.co'
  );
  assert.equal(
    normalizeSupabaseUrl('https://ueknctulphuprokpmlla.supabase.co/rest/v1/'),
    'https://ueknctulphuprokpmlla.supabase.co'
  );
  assert.equal(
    normalizeSupabaseUrl('https://ueknctulphuprokpmlla.supabase.co/auth/v1'),
    'https://ueknctulphuprokpmlla.supabase.co'
  );
});

test('validateSupabaseUrl accepts Supabase API URLs and rejects dashboard or invalid URLs', () => {
  assert.deepEqual(validateSupabaseUrl('https://ueknctulphuprokpmlla.supabase.co'), { valid: true });
  assert.deepEqual(validateSupabaseUrl('https://supabase.com/dashboard/project/ueknctulphuprokpmlla'), {
    valid: false,
    reason: 'dashboard_url',
  });
  assert.deepEqual(validateSupabaseUrl('not-a-url'), {
    valid: false,
    reason: 'invalid_format',
  });
  assert.deepEqual(validateSupabaseUrl(''), {
    valid: false,
    reason: 'missing',
  });
});

test('formatSupabaseErrorMessage translates Failed to fetch into an actionable hint', () => {
  const msg = formatSupabaseErrorMessage(
    new TypeError('Failed to fetch'),
    'https://ueknctulphuprokpmlla.supabase.co'
  );
  assert.match(msg, /ueknctulphuprokpmlla\.supabase\.co/);
  assert.match(msg, /VITE_SUPABASE_URL/);
});
