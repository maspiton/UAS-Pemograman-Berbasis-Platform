import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dashboard = readFileSync(new URL('../src/pages/admin/AdminDashboard.jsx', import.meta.url), 'utf8');

test('admin dashboard has exactly nine primary cards with three cards per color', () => {
  const tones = [...dashboard.matchAll(/tone: '(dark|lime|white)'/g)].map(match => match[1]);
  const panels = [...dashboard.matchAll(/<article className="admin-panel(?: (dark-panel|lime-panel))?">/g)];
  const counts = { dark: 0, lime: 0, white: 0 };
  for (const tone of tones) counts[tone]++;
  for (const panel of panels) counts[panel[1] === 'dark-panel' ? 'dark' : panel[1] === 'lime-panel' ? 'lime' : 'white']++;
  assert.equal(tones.length + panels.length, 9);
  assert.deepEqual(counts, { dark: 3, lime: 3, white: 3 });
});

test('admin dashboard uses the requested colors for yearly chart and student activity', () => {
  assert.match(dashboard, /key: 'rejected',[\s\S]*?tone: 'white'/);
  assert.match(dashboard, /<article className="admin-panel">\s*<SectionHeader icon=\{BarChart3\}/);
  assert.match(dashboard, /<article className="admin-panel lime-panel"><SectionHeader icon=\{Activity\}/);
});

test('admin dashboard fetches session data, avoids placeholder zeros and offers retry', () => {
  assert.match(dashboard, /api\('admin\/dashboard', null, 'GET'\)/);
  assert.match(dashboard, /data \?\? remoteData/);
  assert.match(dashboard, /available \? dashboard.summary\[card.key\][^}]*: '—'/);
  assert.match(dashboard, /setRefresh\(value => value \+ 1\)/);
  assert.match(dashboard, /return \(\) => \{ active = false; \}/);
  assert.match(dashboard, /timeLabel: formatDate\(item.createdAt\)/);
});

test('all submissions action has no arrow character and is aligned by panel flow', () => {
  assert.doesNotMatch(dashboard, /Lihat semua pengajuan[^<]*<span[^>]*>→/);
  const css = readFileSync(new URL('../src/pages/admin/admin-dashboard.css', import.meta.url), 'utf8');
  assert.match(css, /\.admin-view-all[^}]*margin-top: auto/);
});

test('year chart bars share the bottom baseline instead of centering vertically', () => {
  const css = readFileSync(new URL('../src/pages/admin/admin-dashboard.css', import.meta.url), 'utf8');
  assert.match(css, /\.admin-year-bar-wrap\s*\{[^}]*align-items: flex-end/);
  assert.match(css, /\.admin-year-bar\s*\{[^}]*margin: 0 auto;/);
  assert.doesNotMatch(css, /\.admin-year-bar\s*\{[^}]*margin: auto;/);
});
