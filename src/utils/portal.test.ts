import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAPACITOR_TARGET_SPECS,
  isAdminRoutePath,
  normalizePortalPath,
  shouldExitOnAndroidBack,
} from './portal';

test('normalizePortalPath isolates user and admin portals cleanly', () => {
  assert.equal(normalizePortalPath('/', 'combined'), '/');
  assert.equal(normalizePortalPath('/store?q=ai', 'combined'), '/store?q=ai');

  assert.equal(normalizePortalPath('/', 'user'), '/store');
  assert.equal(normalizePortalPath('/admin', 'user'), '/store');
  assert.equal(normalizePortalPath('/user.html', 'user'), '/store');
  assert.equal(normalizePortalPath('/browse?cat=Courses', 'user'), '/browse?cat=Courses');
  assert.equal(normalizePortalPath('/more', 'user'), '/more');

  assert.equal(normalizePortalPath('/store', 'admin'), '/');
  assert.equal(normalizePortalPath('/?autostart=1', 'admin'), '/?autostart=1');
});

test('isAdminRoutePath and shouldExitOnAndroidBack identify root screens accurately', () => {
  assert.equal(isAdminRoutePath('/'), true);
  assert.equal(isAdminRoutePath('/admin/settings'), true);
  assert.equal(isAdminRoutePath('/store'), false);

  assert.equal(shouldExitOnAndroidBack('/store', 'user'), true);
  assert.equal(shouldExitOnAndroidBack('/', 'user'), true);
  assert.equal(shouldExitOnAndroidBack('/browse', 'user'), false);
  assert.equal(shouldExitOnAndroidBack('/more', 'user'), false);
  assert.equal(shouldExitOnAndroidBack('/', 'admin'), true);
});

test('CAPACITOR_TARGET_SPECS define independent package IDs and APK filenames', () => {
  assert.equal(CAPACITOR_TARGET_SPECS.user.appId, 'com.digitalsoko.user');
  assert.equal(CAPACITOR_TARGET_SPECS.user.appName, 'DigitalSoko');
  assert.equal(CAPACITOR_TARGET_SPECS.user.apkFilename, 'digitalsoko-user-portal.apk');

  assert.equal(CAPACITOR_TARGET_SPECS.admin.appId, 'com.digitalsoko.admin');
  assert.equal(CAPACITOR_TARGET_SPECS.admin.appName, 'DigitalSoko Admin');
  assert.equal(CAPACITOR_TARGET_SPECS.admin.apkFilename, 'digitalsoko-admin-dashboard.apk');

  assert.notEqual(CAPACITOR_TARGET_SPECS.user.appId, CAPACITOR_TARGET_SPECS.admin.appId);
  assert.notEqual(CAPACITOR_TARGET_SPECS.user.webDir, CAPACITOR_TARGET_SPECS.admin.webDir);
});
