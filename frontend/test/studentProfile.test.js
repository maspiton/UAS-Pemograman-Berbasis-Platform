import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyProfile, validateProfile, prepareProfilePhoto } from '../src/utils/studentProfile.js';

test('profile accepts valid identity and optional empty supporting fields', () => {
  assert.deepEqual(validateProfile({ ...emptyProfile, name: 'Mahasiswa UIN', nim: '1234567890', email: 'mahasiswa@example.com' }), {});
});
test('profile validates identity, lengths and phone', () => {
  const errors = validateProfile({ ...emptyProfile, bio: 'x'.repeat(501), phone: 'invalid' });
  for (const key of ['name', 'nim', 'email', 'bio', 'phone']) assert.ok(errors[key]);
});
test('profile rejects unsupported or oversized photos before decoding', async () => {
  await assert.rejects(prepareProfilePhoto({ type: 'image/svg+xml', size: 100 }), /JPG, PNG/);
  await assert.rejects(prepareProfilePhoto({ type: 'image/png', size: 6 * 1024 * 1024 }), /5 MB/);
});
