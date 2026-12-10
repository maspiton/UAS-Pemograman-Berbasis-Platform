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
  for (const [key, area] of [['total', 'total'], ['Verified', 'verified'], ['Pending', 'pending'], ['Rejected', 'rejected']]) {
    assert.ok(styles.includes(`[data-summary='${key}'] { grid-area: ${area}; }`));
  }
  assert.match(styles, /\.student-achievement-summary-dark\s*\{ background: #1f2937;/);
  assert.match(styles, /\.student-achievement-summary-lime\s*\{ background: #a3e635;/);
  assert.match(styles, /\.student-achievement-summary-white\s*\{ background: #ffffff;/);
});

test('phone summary stacks in reading order', () => {
  assert.match(styles, /grid-template-areas: 'total' 'verified' 'pending' 'rejected'/);
});
