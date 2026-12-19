import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reportCopy, reportCategory, reportStatus } from '../src/utils/adminReportLanguage.js';
import { buildReportWorkbook, filterDescription, reportColumns, reportCounts, reportValues } from '../src/utils/adminReportExport.js';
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

test('report workbook uses seven styled columns, filtered metrics, and text NIM values', async () => {
  const items = [
    { studentName: 'A', nim: '001240901105000', program: 'Informatika', category: 'Seni', name: 'One', year: 2026, status: 'Verified' },
    { studentName: 'B', nim: '1240901105000', program: 'Informatika', category: 'Seni', name: 'Two', year: 2025, status: 'Pending' },
    { studentName: 'C', nim: '3', program: 'Informatika', category: 'Seni', name: 'Three', year: 2024, status: 'Rejected' },
  ];
  assert.deepEqual(reportCounts(items), { total: 3, verified: 1, pending: 1, rejected: 1 });
  const workbook = await buildReportWorkbook(items, {}, reportCopy.id, 'id');
  const sheet = workbook.getWorksheet('Prestasi');
  assert.equal(sheet.columnCount, 7);
  assert.equal(sheet.getCell('A1').value, 'Statistik & Laporan Prestasi Mahasiswa');
  assert.equal(sheet.getCell('A2').value, 'Student Portfolio — Fakultas Sains dan Teknologi, UIN Syarif Hidayatullah Jakarta');
  assert.equal(sheet.getCell('A4').value, 'Total prestasi: 3');
  assert.equal(sheet.getCell('C4').value, 'Terverifikasi: 1');
  assert.equal(sheet.getCell('E4').value, 'Menunggu verifikasi: 1');
  assert.equal(sheet.getCell('G4').value, 'Ditolak: 1');
  assert.equal(sheet.getCell('B6').value, '001240901105000');
  assert.equal(sheet.getCell('B6').numFmt, '@');
  assert.equal(sheet.getCell('H5').fill, undefined);
  assert.equal(sheet.autoFilter.to, 'G5');
  assert.equal(sheet.getCell('A5').fill.fgColor.argb, 'FF1E3A8A');
  assert.equal(sheet.getCell('G6').fill.fgColor.argb, 'FFDCFCE7');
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
