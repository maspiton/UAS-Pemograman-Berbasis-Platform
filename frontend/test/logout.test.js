import { test } from 'node:test';
import assert from 'node:assert/strict';
import { authApi } from '../src/services/authService.js';

test('logout sends JSON and includes the session cookie', async t => {
  let sent;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    sent = { url, options };
    return { ok: true, json: async () => ({ message: 'Anda berhasil keluar.' }) };
  });
  await authApi('logout', {});
  assert.equal(sent.url, '/api/auth/logout');
  assert.equal(sent.options.method, 'POST');
  assert.equal(sent.options.credentials, 'include');
  assert.equal(sent.options.headers['Content-Type'], 'application/json');
  assert.equal(sent.options.body, '{}');
});
