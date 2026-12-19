import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('private portfolio view is not shareable and denied access renders a clean state', async () => {
  const page = await readFile(new URL('../src/pages/student/Portfolio.jsx', import.meta.url), 'utf8');
  assert.match(page, /const isPrivate = data\.visibility === "private"/);
  assert.match(page, /if \(loadError\)/);
  assert.match(page, /!isPrivate && \(/);
  assert.match(page, /Portofolio privat/);
  assert.doesNotMatch(page, /restricted/i);
});

test('settings only offer public and private visibility', async () => {
  const page = await readFile(new URL('../src/pages/student/Settings.jsx', import.meta.url), 'utf8');
  const preferences = await readFile(new URL('../src/components/settings/PreferenceSettings.jsx', import.meta.url), 'utf8');
  const copy = await readFile(new URL('../src/utils/settingsLanguage.js', import.meta.url), 'utf8');
  for (const source of [page, preferences, copy]) assert.doesNotMatch(source, /restricted/i);
  assert.match(preferences, /isPublic \? 'private' : 'public'/);
});
