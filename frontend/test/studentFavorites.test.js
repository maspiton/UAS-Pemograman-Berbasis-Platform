import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ALL_PROGRAMS } from '../src/utils/academicPrograms.js';

test('student favorites starts with public discovery and retains saved view and carousel', async () => {
  const page = await readFile(new URL('../src/pages/student/Favorites.jsx', import.meta.url), 'utf8');
  assert.match(page, /\[view, setView\] = useState\('public'\)/);
  assert.match(page, /view === 'public' \? '\/discover' : ''/);
  assert.match(page, /api\('student\/favorites', \{ nim: item\.nim \}, 'POST'\)/);
  assert.match(page, /aria-pressed=\{view === 'saved' \|\| Boolean\(item\.isFavorite\)\}/);
  assert.match(page, /className="favorites-summary"[^>]*onClick=/);
  assert.match(page, /changeView\('saved'\)/);
  assert.match(page, /useFavoriteCarousel\(/);
  assert.match(page, /\[\.\.\.items, \.\.\.items, \.\.\.items\]/);
});

test('student favorites uses the complete shared study program list', async () => {
  const page = await readFile(new URL('../src/pages/student/Favorites.jsx', import.meta.url), 'utf8');
  assert.equal(ALL_PROGRAMS.length, 10);
  assert.match(page, /import \{ ALL_PROGRAMS \} from ["']\.\.\/\.\.\/utils\/academicPrograms\.js["'];/);
  assert.match(page, /ALL_PROGRAMS\.map\(\(program\) =>/);
  assert.doesNotMatch(page, /programs\.map\(\(program\) =>/);
});

test('student carousel only repeats and scrolls automatically with at least three portfolios', async () => {
  const page = await readFile(new URL('../src/pages/student/Favorites.jsx', import.meta.url), 'utf8');
  const hook = await readFile(new URL('../src/hooks/useFavoriteCarousel.js', import.meta.url), 'utf8');
  assert.match(page, /items\.length >= 3 \? \[\.\.\.items, \.\.\.items, \.\.\.items\] : items/);
  assert.match(page, /disabled=\{items\.length < 3 \|\| loading \|\| carousel\.reducedMotion\}/);
  assert.match(hook, /if \(!rail \|\| paused \|\| items\.length < 3\) return undefined/);
  assert.doesNotMatch(hook, /items\.length > 1|items\.length < 2/);
});

test('both sidebar search fields are only rendered while expanded', async () => {
  for (const name of ['AdminSidebar', 'StudentSidebar']) {
    const sidebar = await readFile(new URL(`../src/components/layout/${name}.jsx`, import.meta.url), 'utf8');
    assert.match(sidebar, /\{!collapsed && <label/);
    assert.doesNotMatch(sidebar, /collapsed \? <button[^>]*aria-label=.*Cari menu/);
  }
});
