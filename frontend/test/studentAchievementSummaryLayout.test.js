import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const page = await readFile(new URL('../src/pages/student/Achievements.jsx', import.meta.url), 'utf8');
const styles = await readFile(new URL('../src/pages/student/achievements.css', import.meta.url), 'utf8');

test('student summary uses isolated classes instead of admin summary classes', () => {
  assert.match(page, /className="student-achievement-summary"/);
  assert.match(page, /student-achievement-summary-card student-achievement-summary-/);
  assert.doesNotMatch(page, /className=[^\n]*[`"]achievement-summary-card/);
});

test('desktop bento places total left, verified center, and pending above rejected right', () => {
  assert.match(styles, /grid-template-areas:\s*'total verified pending' 'total verified rejected'/);
  for (const [key, area] of [['total', 'total'], ['verified', 'verified'], ['pending', 'pending'], ['rejected', 'rejected']]) {
    assert.match(styles, new RegExp(`\\[data-summary='${key}'\\]\\s*\\{\\s*grid-area: ${area};`));
  }
  assert.match(styles, /\.student-achievement-summary-dark\s*\{[^{]*background: var\(--color-primary\);/);
  assert.match(styles, /\.student-achievement-summary-lime\s*\{\s*background: var\(--color-accent\);/);
  assert.match(styles, /\.student-achievement-summary-white\s*\{\s*background: var\(--color-surface\);/);
});

test('phone summary stacks in reading order', () => {
  assert.match(styles, /grid-template-areas: 'total' 'verified' 'pending' 'rejected'/);
});
