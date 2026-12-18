import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { adminFavoriteCopy, favoriteInitials, formatFavoriteAward, portfolioUrl } from '../src/utils/adminFavoriteLanguage.js';
import { wrapFavoritePosition } from '../src/hooks/useAdminFavoriteCarousel.js';
import { adminFavoriteService } from '../src/services/adminFavoriteService.js';

test('admin favorites translations match and initials handle whitespace', () => {
  assert.deepEqual(Object.keys(adminFavoriteCopy.id).sort(), Object.keys(adminFavoriteCopy.en).sort());
  assert.equal(favoriteInitials('  Mahasiswa  Pengujian Tiga '), 'MP');
  assert.equal(favoriteInitials(''), 'M');
  assert.equal(portfolioUrl('12345/67890'), '/portfolio/12345%2F67890');
});

test('favorite highlights label bare ranks without changing existing award descriptions', () => {
  assert.equal(formatFavoriteAward('satu'), 'Juara satu');
  assert.equal(formatFavoriteAward('dua'), 'Juara dua');
  assert.equal(formatFavoriteAward(' TIGA '), 'Juara tiga');
  assert.equal(formatFavoriteAward('1'), 'Juara 1');
  assert.equal(formatFavoriteAward('Juara dua'), 'Juara dua');
  assert.equal(formatFavoriteAward('Juara Harapan 1'), 'Juara Harapan 1');
  assert.equal(formatFavoriteAward('Finalis'), 'Finalis');
  assert.equal(formatFavoriteAward(null), '');
  const card = readFileSync(new URL('../src/components/admin-favorites/AdminFavoriteCard.jsx', import.meta.url), 'utf8');
  assert.match(card, /formatFavoriteAward\(achievement.award\)/);
});

test('carousel wrapping stays in the middle copy, including reverse movement', () => {
  for (const position of [-100, 0, 100, 400, 900, 1200]) {
    const result = wrapFavoritePosition(position, 400);
    assert.ok(result >= 400 && result < 800);
    assert.equal(Math.abs((result - position) % 400), 0);
  }
  assert.equal(wrapFavoritePosition(12, 0), 12);
  assert.equal(wrapFavoritePosition(450, 400), 450);
});

test('admin favorites API scopes requests to admin routes and sends credentials', async () => {
  const previous = global.fetch;
  const calls = [];
  global.fetch = async (url, options) => { calls.push({ url, options }); return { ok: true, json: async () => ({ items: [] }) }; };
  try {
    await adminFavoriteService.list({ search: 'A & B', studyProgram: 'Sistem Informasi' });
    await adminFavoriteService.remove('42');
    await adminFavoriteService.discover({ search: '', studyProgram: '' });
    await adminFavoriteService.add('12345');
    assert.match(calls[0].url, /^\/api\/admin\/favorites\?search=A\+%26\+B/);
    assert.equal(calls[0].options.method, 'GET');
    assert.equal(calls[1].url, '/api/admin/favorites/42');
    assert.equal(calls[1].options.method, 'DELETE');
    assert.equal(calls[1].options.headers['Content-Type'], 'application/json');
    assert.match(calls[2].url, /^\/api\/admin\/favorites\/discover\?/);
    assert.equal(calls[3].options.method, 'POST');
    assert.deepEqual(JSON.parse(calls[3].options.body), { nim: '12345' });
    calls.forEach(({ options }) => assert.equal(options.credentials, 'include'));
  } finally { global.fetch = previous; }
});

test('admin discovery is the initial view and carousel requires three portfolios', () => {
  const page = readFileSync(new URL('../src/pages/admin/AdminFavorites.jsx', import.meta.url), 'utf8');
  const hook = readFileSync(new URL('../src/hooks/useAdminFavoriteCarousel.js', import.meta.url), 'utf8');
  assert.match(page, /useState\('public'\)/);
  assert.match(page, /data.items.length >= 3/);
  assert.match(page, /onSave=\{saveFavorite\}/);
  assert.match(page, /af-summary-button/);
  assert.match(page, /result\.totalSaved/);
  assert.match(page, /savedCount\.toLocaleString/);
  assert.match(hook, /items.length < 3 \|\| !enabled/);
  assert.doesNotMatch(hook, /items.length < 2|items.length > 1/);
});
