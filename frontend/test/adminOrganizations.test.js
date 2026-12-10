import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adminOrganizationCopy, validMembershipYear } from '../src/utils/adminOrganizationLanguage.js';
import { adminOrganizationService } from '../src/services/adminOrganizationService.js';

test('admin organization copy has complete Indonesian and English labels', () => {
  assert.deepEqual(Object.keys(adminOrganizationCopy('id')), Object.keys(adminOrganizationCopy('en')));
  assert.equal(adminOrganizationCopy('unknown'), adminOrganizationCopy('id'));
  for (const value of Object.values(adminOrganizationCopy('en'))) assert.equal(typeof value, 'string');
});

test('membership filter accepts only supported four-digit years or an empty filter', () => {
  for (const year of ['', '1900', '2026', '9999']) assert.equal(validMembershipYear(year), true);
  for (const year of ['1899', '202', 'abcd', '20260', '2026 ']) assert.equal(validMembershipYear(year), false);
});

test('admin organization service uses credentialed read-only requests', async () => {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return { ok: true, json: async () => ({ items: [] }) };
  };
  try {
    await adminOrganizationService.list({ search: 'Himpunan & Ketua', year: '2026' });
    await adminOrganizationService.detail('123');
    assert.match(calls[0].url, /search=Himpunan\+%26\+Ketua/);
    assert.equal(calls[1].url, '/api/admin/organizations/123');
    for (const { options } of calls) {
      assert.equal(options.method, 'GET');
      assert.equal(options.credentials, 'include');
      assert.equal(options.body, undefined);
    }
  } finally { globalThis.fetch = original; }
});
