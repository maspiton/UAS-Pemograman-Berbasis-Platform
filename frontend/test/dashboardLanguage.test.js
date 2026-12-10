import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dashboardText } from '../src/utils/dashboardLanguage.js';

test('dashboard copy supports Indonesian and English', () => {
  assert.equal(dashboardText('id', 'Total seluruh prestasi'), 'Total seluruh prestasi');
  assert.equal(dashboardText('en', 'Total seluruh prestasi'), 'Total achievements');
  assert.equal(dashboardText('en', 'Menunggu verifikasi'), 'Pending verification');
  assert.equal(dashboardText('en', 'Tanpa kategori'), 'Uncategorized');
});

test('student-provided content is preserved rather than automatically translated', () => {
  assert.equal(dashboardText('en', 'Juara debat fakultas'), 'Juara debat fakultas');
});
