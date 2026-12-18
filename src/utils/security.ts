export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_PRODUCT_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_JSON_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

const ALLOWED_IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif']);

const DANGEROUS_EXTENSIONS = new Set([
  'html',
  'htm',
  'xhtml',
  'svg',
  'svgz',
  'xml',
  'js',
  'mjs',
  'cjs',
  'jsx',
  'ts',
  'tsx',
  'php',
  'phtml',
  'asp',
  'aspx',
  'jsp',
  'cgi',
  'pl',
  'py',
  'rb',
  'sh',
  'bash',
  'zsh',
  'bat',
  'cmd',
  'ps1',
  'vbs',
  'wsf',
  'exe',
  'dll',
  'msi',
  'scr',
  'com',
  'jar',
  'elf',
]);

const DANGEROUS_MIMES = new Set([
  'text/html',
  'application/xhtml+xml',
  'image/svg+xml',
  'application/javascript',
  'text/javascript',
  'application/ecmascript',
  'application/x-javascript',
  'application/x-httpd-php',
  'application/x-sh',
  'application/x-msdownload',
  'application/x-dosexec',
]);

const ALLOWED_DOWNLOAD_DATA_MIME_PREFIXES = [
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
  'application/octet-stream',
  'application/json',
  'text/plain',
  'text/csv',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'audio/',
  'video/',
];

export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function isBlockedInternalHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;

  if (
    host === 'localhost' ||
    host === 'localhost.localdomain' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal' ||
    host === 'ip6-localhost' ||
    host === 'ip6-loopback'
  ) {
    return true;
  }

  // Block IPv6 loopback, link-local, unique-local, and IPv4-mapped IPv6 addresses
  if (host.includes(':')) {
    if (
      host === '::' ||
      host === '::1' ||
      host.startsWith('fe80:') ||
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('::ffff:')
    ) {
      return true;
    }
    return false;
  }

  // Block integer / hex obfuscated IPv4 literals (e.g. 2130706433 or 0x7f000001)
  if (/^(0x[0-9a-f]+|\d+|0[0-7]+)$/i.test(host)) {
    return true;
  }

  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ipv4Match) {
    return false;
  }

  const octets = ipv4Match.slice(1).map((n) => Number(n));
  if (octets.some((n) => n < 0 || n > 255)) {
    return true;
  }

  const [a, b] = octets;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // Carrier-grade NAT

  return false;
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    if (parsed.username || parsed.password) {
      return false;
    }
    if (isBlockedInternalHostname(parsed.hostname)) {
      return false;
    }
    return parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

export function isSafeRasterDataImageUrl(rawUrl: string): boolean {
  return /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(rawUrl.trim());
}

export function isSafePublicAssetUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) {
    return false;
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('\\')) {
    return true;
  }
  if (trimmed.startsWith('blob:')) {
    return true;
  }
  if (isSafeRasterDataImageUrl(trimmed)) {
    return true;
  }
  return isSafeHttpUrl(trimmed);
}

export function isSafeDataDownloadUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) {
    return false;
  }
  if (trimmed.startsWith('blob:')) {
    return true;
  }
  if (trimmed.toLowerCase().startsWith('data:')) {
    const header = trimmed.slice(5).split(',')[0]?.toLowerCase() ?? '';
    const mime = header.split(';')[0]?.trim() ?? '';
    if (!mime || DANGEROUS_MIMES.has(mime)) {
      return false;
    }
    return ALLOWED_DOWNLOAD_DATA_MIME_PREFIXES.some(
      (prefix) => mime === prefix || (prefix.endsWith('/') && mime.startsWith(prefix))
    );
  }
  return isSafeHttpUrl(trimmed);
}

export function sanitizeInternalRedirectPath(
  rawPath: string | null | undefined,
  fallback = '/profile'
): string {
  const candidate = (rawPath ?? '').trim();
  if (!candidate) return fallback;
  if (/[\u0000-\u001f\u007f\\]/.test(candidate)) return fallback;
  if (!candidate.startsWith('/') || candidate.startsWith('//')) return fallback;
  if (/^\/[a-z][a-z0-9+.-]*:/i.test(candidate)) return fallback;
  return candidate;
}

export function isSafeNavigationPath(rawPath: string): boolean {
  const trimmed = rawPath.trim();
  if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !trimmed.includes('\\');
  }
  return isSafeHttpUrl(trimmed);
}

export function sanitizeMailtoEmail(rawEmail: string): string | null {
  const trimmed = rawEmail.trim();
  if (!trimmed || /[\r\n\u0000-\u001f\u007f<>/?&#]/.test(trimmed)) {
    return null;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function stripPrototypePollution<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripPrototypePollution(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        continue;
      }
      clean[key] = stripPrototypePollution(entry);
    }
    return clean as T;
  }
  return value;
}

export function detectImageSignature(
  bytes: Uint8Array
): 'image/png' | 'image/jpeg' | 'image/gif' | 'image/webp' | null {
  if (bytes.length < 4) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // GIF87a / GIF89a
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return 'image/gif';
  }

  // WEBP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }

  return null;
}

export function detectDangerousFileHeader(bytes: Uint8Array): string | null {
  if (bytes.length >= 2 && bytes[0] === 0x4d && bytes[1] === 0x5a) {
    return 'Executable Windows binaries (PE/MZ) are not allowed.';
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x7f &&
    bytes[1] === 0x45 &&
    bytes[2] === 0x4c &&
    bytes[3] === 0x46
  ) {
    return 'Executable Linux binaries (ELF) are not allowed.';
  }
  if (bytes.length >= 2 && bytes[0] === 0x23 && bytes[1] === 0x21) {
    return 'Shell script files are not allowed.';
  }

  const headText = new TextDecoder('utf-8', { fatal: false })
    .decode(bytes.subarray(0, 256))
    .trimStart()
    .toLowerCase();

  if (
    headText.startsWith('<!doctype html') ||
    headText.startsWith('<html') ||
    headText.startsWith('<script') ||
    headText.startsWith('<svg') ||
    (headText.startsWith('<?xml') && headText.includes('<svg'))
  ) {
    return 'Active HTML or SVG markup files are blocked for security.';
  }

  return null;
}

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  detectedMime?: string;
}

async function readFileHeaderBytes(file: File, length = 512): Promise<Uint8Array> {
  const slice = file.slice(0, length);
  const buffer = await slice.arrayBuffer();
  return new Uint8Array(buffer);
}

export async function validateImageUploadFile(
  file: File,
  maxBytes = MAX_IMAGE_UPLOAD_BYTES
): Promise<FileValidationResult> {
  if (!file || file.size <= 0) {
    return { valid: false, error: 'Selected image file is empty.' };
  }
  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `Image is too large. Maximum allowed size is ${Math.round(maxBytes / (1024 * 1024))} MB.`,
    };
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: 'Only PNG, JPG, JPEG, WEBP, or GIF images are supported (SVG is blocked).',
    };
  }

  const mime = (file.type || '').toLowerCase();
  if (mime && !ALLOWED_IMAGE_MIMES.has(mime)) {
    return {
      valid: false,
      error: 'Unsupported image MIME type. Use PNG, JPEG, WEBP, or GIF.',
    };
  }

  const bytes = await readFileHeaderBytes(file, 256);
  const detected = detectImageSignature(bytes);
  if (!detected) {
    return {
      valid: false,
      error: 'File content does not match a valid PNG, JPEG, GIF, or WEBP image signature.',
    };
  }

  return { valid: true, detectedMime: detected };
}

export async function validateProductUploadFile(
  file: File,
  maxBytes = MAX_PRODUCT_UPLOAD_BYTES
): Promise<FileValidationResult> {
  if (!file || file.size <= 0) {
    return { valid: false, error: 'Selected product file is empty.' };
  }
  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `File exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB upload limit.`,
    };
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (DANGEROUS_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: `Files with .${ext} extension cannot be uploaded directly. Package source assets inside a .zip or .pdf.`,
    };
  }

  const mime = (file.type || '').toLowerCase();
  if (mime && DANGEROUS_MIMES.has(mime)) {
    return {
      valid: false,
      error: 'Active HTML, SVG, script, or executable MIME types are blocked.',
    };
  }

  const bytes = await readFileHeaderBytes(file, 512);
  const dangerousHeader = detectDangerousFileHeader(bytes);
  if (dangerousHeader) {
    return { valid: false, error: dangerousHeader };
  }

  return { valid: true, detectedMime: mime || 'application/octet-stream' };
}

export async function validateJsonBackupFile(
  file: File,
  maxBytes = MAX_JSON_UPLOAD_BYTES
): Promise<{ valid: boolean; data?: unknown; error?: string }> {
  if (!file || file.size <= 0) {
    return { valid: false, error: 'Selected JSON file is empty.' };
  }
  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `JSON file is too large (max ${Math.round(maxBytes / (1024 * 1024))} MB).`,
    };
  }
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (ext !== 'json') {
    return { valid: false, error: 'Only .json backup files are accepted.' };
  }
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    return { valid: true, data: stripPrototypePollution(parsed) };
  } catch {
    return { valid: false, error: 'Invalid JSON file format.' };
  }
}

export function generateSecureId(prefix = 'id'): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return `${prefix}-${globalThis.crypto.randomUUID()}`;
  }
  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}-${hex}`;
}

export function generateReceiptCode(): string {
  const bytes = new Uint8Array(4);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  }
  const value =
    (((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0) % 90000000 +
    10000000;
  return `DS-${value}`;
}

const rateLimitStore = new Map<string, number[]>();

export function consumeRateLimit(
  key: string,
  maxAttempts: number,
  windowMs: number,
  nowMs = Date.now()
): { allowed: boolean; retryAfterSec: number; remaining: number } {
  const cutoff = nowMs - windowMs;
  const existing = (rateLimitStore.get(key) ?? []).filter((ts) => ts > cutoff);
  if (existing.length >= maxAttempts) {
    const oldest = existing[0] ?? nowMs;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000));
    rateLimitStore.set(key, existing);
    return { allowed: false, retryAfterSec, remaining: 0 };
  }
  const next = [...existing, nowMs];
  rateLimitStore.set(key, next);
  return {
    allowed: true,
    retryAfterSec: 0,
    remaining: Math.max(0, maxAttempts - next.length),
  };
}

export function resetRateLimit(key: string): void {
  rateLimitStore.delete(key);
}

export function validateStrongPassword(password: string): { valid: boolean; error?: string } {
  if (!password || password.length < 8) {
    return {
      valid: false,
      error: 'Password must be at least 8 characters and include letters and numbers.',
    };
  }
  if (password.length > 128) {
    return {
      valid: false,
      error: 'Password must not exceed 128 characters.',
    };
  }
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  if (!hasLetter || !hasDigit) {
    return {
      valid: false,
      error: 'Password must include both letters and numbers for stronger protection.',
    };
  }
  return { valid: true };
}

export async function verifyHmacWebhookSignature(params: {
  payload: string;
  signatureHex: string;
  timestampHeader: string | number;
  secret: string;
  maxSkewSeconds?: number;
  nowMs?: number;
}): Promise<{ valid: boolean; reason?: string }> {
  const maxSkewSeconds = params.maxSkewSeconds ?? 300;
  const nowMs = params.nowMs ?? Date.now();
  const tsNum = Number(params.timestampHeader);
  if (!Number.isFinite(tsNum) || tsNum <= 0) {
    return { valid: false, reason: 'invalid_timestamp' };
  }
  const tsMs = tsNum > 1e12 ? tsNum : tsNum * 1000;
  if (Math.abs(nowMs - tsMs) > maxSkewSeconds * 1000) {
    return { valid: false, reason: 'timestamp_expired' };
  }
  if (!params.secret || !params.signatureHex) {
    return { valid: false, reason: 'missing_signature' };
  }

  const encoder = new TextEncoder();
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(params.secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signedInput = `${Math.floor(tsMs / 1000)}.${params.payload}`;
  const macBuffer = await globalThis.crypto.subtle.sign('HMAC', key, encoder.encode(signedInput));
  const expectedHex = Array.from(new Uint8Array(macBuffer), (b) => b.toString(16).padStart(2, '0')).join('');
  const providedHex = params.signatureHex.trim().toLowerCase().replace(/^sha256=/, '');

  if (expectedHex.length !== providedHex.length) {
    return { valid: false, reason: 'signature_mismatch' };
  }
  let diff = 0;
  for (let i = 0; i < expectedHex.length; i += 1) {
    diff |= expectedHex.charCodeAt(i) ^ providedHex.charCodeAt(i);
  }
  return diff === 0 ? { valid: true } : { valid: false, reason: 'signature_mismatch' };
}

export function sanitizeErrorForDisplay(message: string, isProd = false): string {
  const trimmed = message.trim();
  if (!trimmed) {
    return 'Something went wrong. Please try again.';
  }
  if (!isProd) {
    return trimmed;
  }
  const looksInternal =
    /(postgres|pgrst|row-level security|violates|relation\s+"|column\s+"|syntax error|stack|supabase\.sql|schema\s+cache|permission denied for|constraint\s+")/i.test(
      trimmed
    );
  if (looksInternal) {
    return 'Unable to complete this request right now. Please sign in or try again shortly.';
  }
  return trimmed;
}
