import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { summarizeDashboard } from '../src/utils/studentDashboard.js';

test('empty dashboard data has no invented records', () => {
  const summary = summarizeDashboard();
  assert.equal(summary.total, 0);
  assert.equal(summary.verified, 0);
  assert.deepEqual(summary.years, []);
  assert.deepEqual(summary.categories, []);
  assert.deepEqual(summary.activities, []);
});

test('dashboard summarizes counts, years and categories without mutating records', () => {
  const data = { achievements: [
    { status: 'verified', year: 2025, category: 'Akademik' },
    { status: 'pending', year: 2024, category: 'Olahraga' },
    { status: 'rejected', year: 2025, category: 'Akademik' },
  ], organizations: [{}], trainings: [{}, {}], activities: [] };
  const before = structuredClone(data);
  const summary = summarizeDashboard(data);
  assert.equal(summary.total, 3);
  assert.equal(summary.verified, 1);
  assert.equal(summary.pending, 1);
  assert.equal(summary.rejected, 1);
  assert.equal(summary.organizations, 1);
  assert.equal(summary.trainings, 2);
  assert.deepEqual(summary.years, [{ label: '2024', value: 1 }, { label: '2025', value: 2 }]);
  assert.deepEqual(summary.categories, [{ label: 'Akademik', value: 2 }, { label: 'Olahraga', value: 1 }]);
  assert.deepEqual(data, before);
});

test('activities are newest first and limited to five', () => {
  const activities = Array.from({ length: 7 }, (_, id) => ({ id, createdAt: `2026-01-0${id + 1}T12:00:00Z` }));
  assert.deepEqual(summarizeDashboard({ activities }).activities.map(item => item.id), [6, 5, 4, 3, 2]);
  assert.equal(activities[0].id, 0);
});

test('dashboard handles database status casing and activity dates', () => {
  const summary = summarizeDashboard({ achievements: [
    { status: 'Pending', activityDate: '2026-02-26', category: 'Akademik' },
    { status: 'Verified', activityDate: '2025-01-10', category: 'Teknologi' },
    { status: 'Rejected', activityDate: '2026-01-10', category: 'Akademik' },
  ] });
  assert.equal(summary.total, 3);
  assert.equal(summary.pending, 1);
  assert.equal(summary.verified, 1);
  assert.equal(summary.rejected, 1);
  assert.deepEqual(summary.years, [{ label: '2025', value: 1 }, { label: '2026', value: 2 }]);
});

test('dashboard loads session data and supports retry instead of remaining a placeholder', async () => {
  const page = await readFile(new URL('../src/pages/student/Dashboard.jsx', import.meta.url), 'utf8');
  assert.match(page, /api\('student\/dashboard', null, 'GET'\)/);
  assert.match(page, /data \?\? remoteData/);
  assert.match(page, /setRefresh\(value => value \+ 1\)/);
  assert.match(page, /return \(\) => \{ active = false; \}/);
});
