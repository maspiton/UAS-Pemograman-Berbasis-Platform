import test from 'node:test';
import assert from 'node:assert/strict';
import { validatePasswordChange } from '../src/utils/studentSettings.js';
import { settingsText } from '../src/utils/settingsLanguage.js';

const valid = { currentPassword: 'Password123', newPassword: 'Different456', confirmPassword: 'Different456' };
test('settings accepts a valid password change', () => {
  assert.deepEqual(validatePasswordChange(valid), {});
});
test('settings requires old password, strong new password, and matching confirmation', () => {
  assert.equal(validatePasswordChange({ ...valid, currentPassword: '' }).currentPassword, 'required');
  assert.equal(validatePasswordChange({ ...valid, newPassword: 'short' }).newPassword, 'passwordRules');
  assert.equal(validatePasswordChange({ ...valid, confirmPassword: 'Other789' }).confirmPassword, 'passwordMismatch');
  assert.equal(validatePasswordChange({ ...valid, newPassword: valid.currentPassword }).newPassword, 'passwordSame');
});
test('password byte limits handle multibyte characters', () => {
  assert.equal(validatePasswordChange({ ...valid, newPassword: 'A1' + '界'.repeat(24) }).newPassword, 'passwordLength');
});
test('settings copy translates security, preferences and errors', () => {
  assert.equal(settingsText('en', 'security'), 'Account Security');
  assert.equal(settingsText('id', 'save'), 'Simpan Pengaturan');
  assert.equal(settingsText('en', 'currentPasswordIncorrect'), 'The current password is incorrect.');
});
test('combined preferences card has localized title and description', () => {
  assert.equal(settingsText('id', 'preferences'), 'Preferensi Akun');
  assert.equal(settingsText('en', 'preferences'), 'Account Preferences');
  for (const language of ['id', 'en']) {
    for (const key of ['preferencesNote', 'languageHelp', 'visibilityNote', 'publicNote', 'privateNote', 'restrictedNote']) {
      assert.notEqual(settingsText(language, key), key);
    }
  }
});
