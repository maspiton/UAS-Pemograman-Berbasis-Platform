import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reportCopy, reportCategory, reportStatus } from '../src/utils/adminReportLanguage.js';
import { filterDescription, reportColumns, reportValues } from '../src/utils/adminReportExport.js';
import { adminReportService } from '../src/services/adminReportService.js';

test('report copy has matching Indonesian and English keys', () => {
  assert.deepEqual(Object.keys(reportCopy.id).sort(), Object.keys(reportCopy.en).sort());
  assert.equal(reportCopy.id.summary.length, 5);
  assert.equal(reportStatus('Verified', reportCopy.id), 'Terverifikasi');
  assert.equal(reportCategory('Seni', 'en'), 'Arts');
  for (const language of ['id', 'en']) {
    for (const key of ['overview', 'studentScope', 'verifiedShare', 'achievementsUnit', 'recap', 'recapNote', 'groupBy', 'byProgram', 'byYear', 'share']) {
      assert.ok(reportCopy[language][key], `${language}.${key} must be translated`);
    }
  }
});

test('export rows preserve student IDs, user content and formula-like text as strings', () => {
  const item = { studentName: '=SUM(A1:A9)', nim: '00123456789012345678', program: '', category: 'Seni', name: '<script>test</script>', year: 2026, status: 'Verified' };
  const values = reportValues(item, reportCopy.en, 'en');
  assert.equal(values.length, reportColumns(reportCopy.en).length);
  assert.equal(values[0], item.studentName);
  assert.equal(values[1], item.nim);
  assert.equal(values[2], reportCopy.en.unknown);
  assert.equal(values[4], item.name);
  assert.equal(filterDescription({ program: 'Informatika', category: 'Seni', year: '2026', startDate: '', endDate: '' }, reportCopy.en, 'en'), 'Study program: Informatika • Achievement category: Arts • Period: All');
  assert.equal(filterDescription({ program: '', category: '', startDate: '2023', endDate: '2026' }, reportCopy.en, 'en'), 'Study program: All • Achievement category: All • Period: 2023–2026');
});

test('report service encodes filters and includes session credentials for all results', async () => {
  const previous = global.fetch;
  const requests = [];
  global.fetch = async (url, options) => { requests.push({ url, options }); return { ok: true, json: async () => ({ items: [] }) }; };
  try {
    await adminReportService.list({ program: 'A & B', page: 2 });
    await adminReportService.all({ category: 'Seni' });
    assert.match(requests[0].url, /program=A\+%26\+B/);
    assert.equal(requests[1].url, '/api/admin/reports/all?category=Seni');
    requests.forEach(({ options }) => { assert.equal(options.method, 'GET'); assert.equal(options.credentials, 'include'); });
  } finally { global.fetch = previous; }
});
