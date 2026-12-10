import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { activityCopy, activityActionKeys } from '../src/utils/adminActivityLanguage.js';
import { adminActivityService } from '../src/services/adminActivityService.js';

test('activity copy covers six actions in both languages', () => {
  assert.deepEqual(Object.keys(activityCopy.id).sort(), Object.keys(activityCopy.en).sort());
  assert.equal(activityActionKeys.length, 6);
  for (const language of ['id', 'en']) for (const action of activityActionKeys) assert.ok(activityCopy[language].actions[action]);
});

test('activity filters omit the user dropdown but retain text search, action and dates', () => {
  const page = readFileSync(new URL('../src/pages/admin/AdminActivity.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /name="userId"|draft.userId|data.users.map|userId: ''/);
  for (const name of ['search', 'action', 'startDate', 'endDate']) assert.ok(page.includes(`name="${name}"`));
});

test('delete buttons have solid red backgrounds overriding base and hover styles', () => {
  const css = readFileSync(new URL('../src/pages/admin/admin-activity.css', import.meta.url), 'utf8');
  assert.match(css, /\.activity-button\.activity-delete-button, \.activity-detail-button\.activity-delete-button\s*\{[^}]*color: #fff;[^}]*background: #dc2626;/);
  assert.match(css, /\.activity-dialog \.activity-delete-button:hover:not\(:disabled\)\s*\{[^}]*background-color: #b91c1c/);
  assert.match(css, /\.activity-filters \.activity-type \{ grid-column: span 2;/);
});

test('activity service encodes filters and uses read-only credentialed requests', async () => {
  const original = global.fetch;
  const calls = [];
  global.fetch = async (path, options) => { calls.push({ path, options }); return { ok: true, json: async () => ({}) }; };
  try {
    await adminActivityService.list({ search: 'nama & data', page: 2 });
    await adminActivityService.detail('7');
    assert.equal(new URL(calls[0].path, 'http://localhost').searchParams.get('search'), 'nama & data');
    assert.equal(calls[1].path, '/api/admin/activity/7');
    for (const call of calls) { assert.equal(call.options.method, 'GET'); assert.equal(call.options.credentials, 'include'); }
  } finally { global.fetch = original; }
});

test('activity removal sends a credentialed JSON DELETE request', async () => {
  const original = global.fetch;
  let call;
  global.fetch = async (path, options) => { call = { path, options }; return { ok: true, json: async () => ({}) }; };
  try {
    await adminActivityService.remove('7');
    assert.equal(call.path, '/api/admin/activity/7');
    assert.equal(call.options.method, 'DELETE');
    assert.equal(call.options.credentials, 'include');
    assert.equal(call.options.headers['Content-Type'], 'application/json');
    assert.equal(call.options.body, '{}');
  } finally { global.fetch = original; }
});
