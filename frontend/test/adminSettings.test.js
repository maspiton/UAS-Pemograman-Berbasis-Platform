import test from 'node:test';
import assert from 'node:assert/strict';
import { accountInitials, adminPreferencesChanged, defaultAdminPreferences } from '../src/utils/adminSettings.js';
import { adminSettingsText } from '../src/utils/adminSettingsLanguage.js';
import { validatePasswordChange } from '../src/utils/studentSettings.js';

test('admin preference changes include language and both system controls', () => {
  assert.equal(adminPreferencesChanged(null, null), false);
  assert.equal(adminPreferencesChanged(defaultAdminPreferences, { ...defaultAdminPreferences }), false);
  for (const changes of [{ language: 'en' }, { notifications: false }, { compactDisplay: true }]) {
    assert.equal(adminPreferencesChanged(defaultAdminPreferences, { ...defaultAdminPreferences, ...changes }), true);
  }
});

test('avatar uses real account initials with a safe fallback', () => {
  assert.equal(accountInitials('  Admin Sistem Kampus  '), 'AS');
  assert.equal(accountInitials(''), 'A');
  assert.equal(accountInitials(null), 'A');
});

test('admin settings copy is available in both languages including password errors', () => {
  for (const key of ['title', 'account', 'system', 'notificationsNote', 'compactDisplayNote', 'resetNote', 'passwordRules', 'currentPasswordIncorrect', 'passwordRateLimit', 'save']) {
    for (const language of ['id', 'en']) assert.notEqual(adminSettingsText(language, key), key);
  }
});

test('admin password rules reject reuse, mismatch and bcrypt overflow', () => {
  const password = { currentPassword: 'OldPassword1', newPassword: 'NewPassword2', confirmPassword: 'NewPassword2' };
  assert.deepEqual(validatePasswordChange(password), {});
  assert.equal(validatePasswordChange({ ...password, newPassword: password.currentPassword }).newPassword, 'passwordSame');
  assert.equal(validatePasswordChange({ ...password, confirmPassword: 'different' }).confirmPassword, 'passwordMismatch');
  assert.equal(validatePasswordChange({ ...password, newPassword: 'A1' + '界'.repeat(24) }).newPassword, 'passwordLength');
});
