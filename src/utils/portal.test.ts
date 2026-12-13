import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAuthRedirectUrl,
  buildCrossPortalUrl,
  DEFAULT_ADMIN_PORTAL_URL,
  DEFAULT_USER_PORTAL_URL,
  isAdminRoutePath,
  parseAuthCallbackUrl,
  resolvePortalPath,
} from './portal';

test('resolvePortalPath keeps user routes root-relative in standalone user portal', () => {
  assert.equal(resolvePortalPath('/store', 'user'), '/');
  assert.equal(resolvePortalPath('/browse?q=python', 'user'), '/browse?q=python');
  assert.equal(resolvePortalPath('/browse', 'admin'), '/');
  assert.equal(resolvePortalPath('/store', 'combined'), '/store');
});

test('isAdminRoutePath recognizes admin and root dashboard routes', () => {
  assert.equal(isAdminRoutePath('/'), true);
  assert.equal(isAdminRoutePath('/admin'), true);
  assert.equal(isAdminRoutePath('/admin/orders'), true);
  assert.equal(isAdminRoutePath('/store'), false);
  assert.equal(isAdminRoutePath('/browse'), false);
});

test('buildCrossPortalUrl resolves internal SPA links in combined mode and external URLs in split portals', () => {
  assert.deepEqual(buildCrossPortalUrl('user', '/more', 'combined'), {
    external: false,
    url: '/more',
  });

  assert.deepEqual(buildCrossPortalUrl('user', '/store', 'admin'), {
    external: true,
    url: DEFAULT_USER_PORTAL_URL,
  });

  assert.deepEqual(
    buildCrossPortalUrl('user', '/more', 'admin', {
      userPortalUrl: 'https://custom-user.onrender.com/',
    }),
    {
      external: true,
      url: 'https://custom-user.onrender.com/more',
    }
  );

  assert.deepEqual(buildCrossPortalUrl('admin', '/', 'user'), {
    external: true,
    url: DEFAULT_ADMIN_PORTAL_URL,
  });
});

test('buildAuthRedirectUrl never falls back to localhost and prefers live public origin', () => {
  assert.equal(
    buildAuthRedirectUrl('/auth', 'user', 'http://localhost:3000'),
    `${DEFAULT_USER_PORTAL_URL}/auth`
  );
  assert.equal(
    buildAuthRedirectUrl('/', 'admin', 'http://127.0.0.1:3000'),
    DEFAULT_ADMIN_PORTAL_URL
  );
  assert.equal(
    buildAuthRedirectUrl('/auth', 'user', 'https://ibn-store-user.onrender.com'),
    'https://ibn-store-user.onrender.com/auth'
  );
  assert.equal(
    buildAuthRedirectUrl('/auth', 'combined', 'https://ais-dev-example.run.app/'),
    'https://ais-dev-example.run.app/auth'
  );
});

test('parseAuthCallbackUrl extracts PKCE codes, hash tokens, recovery flags, and errors', () => {
  assert.deepEqual(parseAuthCallbackUrl('?code=abc-123', ''), {
    hasAuthTokens: true,
    isRecovery: false,
    errorMessage: null,
  });
  assert.deepEqual(
    parseAuthCallbackUrl('', '#access_token=tok&type=recovery'),
    {
      hasAuthTokens: true,
      isRecovery: true,
      errorMessage: null,
    }
  );
  assert.deepEqual(
    parseAuthCallbackUrl('?error=access_denied&error_description=Email+link+is+invalid+or+has+expired', ''),
    {
      hasAuthTokens: true,
      isRecovery: false,
      errorMessage: 'Email link is invalid or has expired',
    }
  );
});
