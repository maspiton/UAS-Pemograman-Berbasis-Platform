import { test } from 'node:test';
import assert from 'node:assert/strict';
import { profileText } from '../src/utils/profileLanguage.js';

test('profile translates labels, actions, validation and photo messages', () => {
  assert.equal(profileText('en', 'Profil Saya'), 'My Profile');
  assert.equal(profileText('en', 'Simpan Perubahan'), 'Save Changes');
  assert.equal(profileText('en', 'Gunakan maksimal 500 karakter.'), 'Use no more than 500 characters.');
  assert.equal(profileText('en', 'Ukuran foto maksimal 5 MB.'), 'The maximum photo size is 5 MB.');
  assert.equal(profileText('en', 'Profil berhasil diperbarui.'), 'Your profile has been updated.');
});

test('profile keeps Indonesian and student-authored information unchanged', () => {
  assert.equal(profileText('id', 'Informasi akademik'), 'Informasi akademik');
  assert.equal(profileText('en', 'Teknik Informatika'), 'Teknik Informatika');
});
