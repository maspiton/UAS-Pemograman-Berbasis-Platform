import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyAchievement, achievementPayload, validateAchievement, readAchievementFile, achievementPageNumbers, formatAchievementDate, achievementFileBlob } from '../src/utils/studentAchievements.js';
import { achievementText } from '../src/utils/achievementLanguage.js';
import { readFile } from 'node:fs/promises';

const achievement = { ...emptyAchievement, name: 'Lomba Ilmiah', category: 'Akademik', level: 'Nasional', organizer: 'Universitas', activityDate: '2025-04-10', award: 'Juara 1' };
test('achievement table reserves room for localized statuses and non-shrinking actions', async () => {
  const css = await readFile(new URL('../src/pages/student/achievements.css', import.meta.url), 'utf8');
  assert.match(css, /\.achievement-table-wrap\s*\{[^}]*overflow-x:\s*auto/s);
  assert.match(css, /\.achievement-table th:nth-child\(7\),\s*\.achievement-table td:nth-child\(7\)\s*\{[^}]*width:\s*180px/s);
  assert.match(css, /\.achievement-table td:last-child \.achievement-row-actions,\s*\.achievement-table td:last-child \.achievement-icon\s*\{\s*flex-shrink:\s*0/s);
  assert.match(css, /\.achievement-row-actions\s*\{[^}]*gap:\s*4px/s);
});

test('achievement form validates required fields, dates and description limits', () => {
  assert.deepEqual(validateAchievement(achievement), {});
  assert.equal(Object.keys(validateAchievement(emptyAchievement)).length, 6);
  assert.ok(validateAchievement({ ...achievement, activityDate: '2025-02-30' }).activityDate);
  assert.ok(validateAchievement({ ...achievement, activityDate: '2999-01-01' }).activityDate);
  assert.ok(validateAchievement({ ...achievement, description: 'x'.repeat(3001) }).description);
});
test('edit payload excludes status, owner, ID and other read-only metadata', () => {
  assert.deepEqual(achievementPayload({ ...achievement, id: '1', userId: '2', status: 'Verified', rejectionReason: 'reason' }), achievement);
});
test('file validation rejects unsupported, oversized and empty attachments before reading', async () => {
  await assert.rejects(readAchievementFile({ type: 'image/svg+xml', size: 100, name: 'x.svg' }));
  await assert.rejects(readAchievementFile({ type: 'application/pdf', size: 100, name: 'x.pdf' }, true));
  await assert.rejects(readAchievementFile({ type: 'image/png', size: 3 * 1024 * 1024, name: 'x.png' }));
  await assert.rejects(readAchievementFile({ type: 'image/png', size: 0, name: 'x.png' }));
});
test('achievement interface translates labels while preserving student-provided content', () => {
  assert.equal(achievementText('en', 'Prestasi Saya'), 'My Achievements');
  assert.equal(achievementText('id', 'Prestasi Saya'), 'Prestasi Saya');
  assert.equal(achievementText('en', 'Lomba Ilmiah'), 'Lomba Ilmiah');
  assert.equal(achievementText('en', 'Internasional'), 'International');
  assert.equal(achievementText('en', 'Ringkasan prestasi'), 'Achievement overview');
});

test('pagination keeps first, current, neighboring and last pages with gaps', () => {
  assert.deepEqual(achievementPageNumbers(1, 1), [1]);
  assert.deepEqual(achievementPageNumbers(1, 8).filter(Number.isInteger), [1, 2, 8]);
  assert.deepEqual(achievementPageNumbers(5, 10).filter(Number.isInteger), [1, 4, 5, 6, 10]);
  assert.equal(achievementPageNumbers(5, 10).filter(value => typeof value === 'string').length, 2);
  assert.deepEqual(achievementPageNumbers(10, 10).filter(Number.isInteger), [1, 9, 10]);
});

test('achievement dates are localized safely and tolerate invalid dates', () => {
  assert.equal(formatAchievementDate('invalid', 'id'), '—');
  assert.match(formatAchievementDate('2025-04-10', 'en', 'long'), /10 April 2025/);
  assert.match(formatAchievementDate('2025-04-10', 'id', 'long'), /10 April 2025/);
});

test('certificate preview blobs preserve PDF bytes and MIME type', async () => {
  const content = '%PDF-1.7\ncertificate';
  const blob = achievementFileBlob({ type: 'application/pdf', data: btoa(content) });
  assert.equal(blob.type, 'application/pdf');
  assert.equal(await blob.text(), content);
});

test('detail and grouped form labels have English translations', () => {
  for (const text of ['Informasi prestasi', 'Detail kegiatan', 'Dokumen pendukung', 'Pratinjau sertifikat', 'Deskripsi belum ditambahkan.', 'Hapus notifikasi', 'Filter aktif', 'Baris per halaman']) {
    assert.notEqual(achievementText('en', text), text);
    assert.equal(achievementText('id', text), text);
  }
});
