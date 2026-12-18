import assert from 'node:assert/strict';
import test from 'node:test';
import {
  consumeRateLimit,
  detectDangerousFileHeader,
  detectImageSignature,
  escapeLikePattern,
  generateReceiptCode,
  generateSecureId,
  isBlockedInternalHostname,
  isSafeDataDownloadUrl,
  isSafeHttpUrl,
  isSafeNavigationPath,
  isSafePublicAssetUrl,
  resetRateLimit,
  sanitizeErrorForDisplay,
  sanitizeInternalRedirectPath,
  sanitizeMailtoEmail,
  stripPrototypePollution,
  validateImageUploadFile,
  validateProductUploadFile,
  validateStrongPassword,
  verifyHmacWebhookSignature,
} from './security';

test('escapeLikePattern escapes SQL LIKE wildcards cleanly', () => {
  assert.equal(escapeLikePattern('user%name_1\\test'), 'user\\%name\\_1\\\\test');
});

test('SSRF & URL helpers block internal IPs, metadata hosts, javascript URIs, and open redirects', () => {
  assert.equal(isBlockedInternalHostname('127.0.0.1'), true);
  assert.equal(isBlockedInternalHostname('169.254.169.254'), true);
  assert.equal(isBlockedInternalHostname('10.0.0.5'), true);
  assert.equal(isBlockedInternalHostname('192.168.1.10'), true);
  assert.equal(isBlockedInternalHostname('localhost'), true);
  assert.equal(isBlockedInternalHostname('ibnstore.store'), false);

  assert.equal(isSafeHttpUrl('https://ibnstore.store/files/guide'), true);
  assert.equal(isSafeHttpUrl('http://127.0.0.1:8080/admin'), false);
  assert.equal(isSafeHttpUrl('http://169.254.169.254/latest/meta-data'), false);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('https://user@evil.com/path'), false);

  assert.equal(sanitizeInternalRedirectPath('/profile?tab=orders'), '/profile?tab=orders');
  assert.equal(sanitizeInternalRedirectPath('//evil.com'), '/profile');
  assert.equal(sanitizeInternalRedirectPath('https://evil.com'), '/profile');
  assert.equal(sanitizeInternalRedirectPath('javascript:alert(1)'), '/profile');

  assert.equal(isSafeNavigationPath('/faq'), true);
  assert.equal(isSafeNavigationPath('https://ibnstore.store/guide'), true);
  assert.equal(isSafeNavigationPath('//evil.com'), false);
  assert.equal(isSafeNavigationPath('httpjavascript:alert(1)'), false);

  assert.equal(sanitizeMailtoEmail('support@ibnstore.store'), 'support@ibnstore.store');
  assert.equal(sanitizeMailtoEmail('a@b.com\ncc:evil@x.com'), null);
});

test('public asset and download URL validators block SVG/HTML XSS payloads', () => {
  assert.equal(isSafePublicAssetUrl('/assets/cover.png'), true);
  assert.equal(isSafePublicAssetUrl('data:image/png;base64,AAAA'), true);
  assert.equal(isSafePublicAssetUrl('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isSafeDataDownloadUrl('data:application/pdf;base64,AAAA'), true);
  assert.equal(isSafeDataDownloadUrl('data:text/html;base64,PHNjcmlwdD4='), false);
  assert.equal(isSafeDataDownloadUrl('data:image/svg+xml;base64,PHN2Zz4='), false);
});

test('stripPrototypePollution removes __proto__, constructor, and prototype keys recursively', () => {
  const raw = JSON.parse('{"name":"test","__proto__":{"isAdmin":true},"nested":{"constructor":{"x":1}}}');
  const cleaned = stripPrototypePollution(raw) as Record<string, unknown>;
  assert.equal(cleaned.name, 'test');
  assert.equal(Object.prototype.hasOwnProperty.call(cleaned, '__proto__'), false);
  assert.equal(
    Object.prototype.hasOwnProperty.call(cleaned.nested as Record<string, unknown>, 'constructor'),
    false
  );
});

test('magic-byte and file upload validators enforce real binary signatures and block active scripts', async () => {
  const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
  assert.equal(detectImageSignature(pngBytes), 'image/png');

  const fakePng = new File(['<svg onload="alert(1)"></svg>'], 'evil.png', { type: 'image/png' });
  const fakeImgRes = await validateImageUploadFile(fakePng);
  assert.equal(fakeImgRes.valid, false);

  const realPng = new File([pngBytes], 'cover.png', { type: 'image/png' });
  const realImgRes = await validateImageUploadFile(realPng);
  assert.equal(realImgRes.valid, true);

  assert.ok(detectDangerousFileHeader(new Uint8Array([0x4d, 0x5a, 0x90, 0x00])));
  const htmlProduct = new File(['<html><script>alert(1)</script></html>'], 'notes.html', {
    type: 'text/html',
  });
  const htmlRes = await validateProductUploadFile(htmlProduct);
  assert.equal(htmlRes.valid, false);

  const pdfProduct = new File(['%PDF-1.7 sample content'], 'guide.pdf', { type: 'application/pdf' });
  const pdfRes = await validateProductUploadFile(pdfProduct);
  assert.equal(pdfRes.valid, true);
});

test('CSPRNG IDs, rate limiter, strong password, webhook HMAC, and prod error sanitizer work accurately', async () => {
  const id1 = generateSecureId('ord');
  const id2 = generateSecureId('ord');
  assert.notEqual(id1, id2);
  assert.match(generateReceiptCode(), /^DS-\d{8}$/);

  const key = 'test-rate-limit';
  resetRateLimit(key);
  assert.equal(consumeRateLimit(key, 2, 60_000, 1000).allowed, true);
  assert.equal(consumeRateLimit(key, 2, 60_000, 2000).allowed, true);
  assert.equal(consumeRateLimit(key, 2, 60_000, 3000).allowed, false);
  resetRateLimit(key);

  assert.equal(validateStrongPassword('123456').valid, false);
  assert.equal(validateStrongPassword('password').valid, false);
  assert.equal(validateStrongPassword('Salama2026').valid, true);

  const payload = '{"event":"payment.completed","amount":10000}';
  const ts = 1766000000;
  const secret = 'snippe-test-secret';
  const enc = new TextEncoder();
  const cryptoKey = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await globalThis.crypto.subtle.sign('HMAC', cryptoKey, enc.encode(`${ts}.${payload}`));
  const sigHex = Array.from(new Uint8Array(sigBuf), (b) => b.toString(16).padStart(2, '0')).join('');

  const validSig = await verifyHmacWebhookSignature({
    payload,
    signatureHex: sigHex,
    timestampHeader: ts,
    secret,
    nowMs: ts * 1000 + 30_000,
  });
  assert.equal(validSig.valid, true);

  const expiredSig = await verifyHmacWebhookSignature({
    payload,
    signatureHex: sigHex,
    timestampHeader: ts,
    secret,
    nowMs: ts * 1000 + 900_000,
  });
  assert.equal(expiredSig.valid, false);

  assert.equal(
    sanitizeErrorForDisplay('new row violates row-level security policy for table "orders"', true).includes(
      'row-level security'
    ),
    false
  );
});
