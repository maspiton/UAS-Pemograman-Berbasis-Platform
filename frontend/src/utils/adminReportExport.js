import { reportCategory, reportStatus } from './adminReportLanguage.js';

export function reportColumns(text) {
  return [text.student, text.nim, text.program, text.category, text.achievement, text.year, text.status];
}

export function reportValues(item, text, language) {
  return [item.studentName, String(item.nim || ''), item.program || text.unknown,
    reportCategory(item.category, language), item.name, item.year, reportStatus(item.status, text)];
}

export function filterDescription(filters, text, language) {
  return [filters.program || text.all, filters.category ? reportCategory(filters.category, language) : text.all,
    filters.year || text.all, `${filters.startDate || text.all} – ${filters.endDate || text.all}`].join(' · ');
}

export async function exportReport(items, filters, text, language) {
  const { default: ExcelJS } = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(language === 'en' ? 'Achievements' : 'Prestasi');
  sheet.addRow([text.title]);
  sheet.addRow([text.active, filterDescription(filters, text, language)]);
  sheet.addRow([text.generated, new Date().toLocaleString(language === 'en' ? 'en-GB' : 'id-ID')]);
  sheet.addRow([]);
  sheet.addRow(reportColumns(text));
  // Plain strings remain text cells, never executable spreadsheet formulas.
  items.forEach(item => sheet.addRow(reportValues(item, text, language)));
  sheet.columns.forEach((column, index) => { column.width = [28, 24, 28, 24, 48, 16, 24][index]; });
  sheet.getRow(5).font = { bold: true, color: { argb: 'FF1F2937' } };
  sheet.getRow(5).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFA3E635' } };
  sheet.views = [{ state: 'frozen', ySplit: 5 }];
  sheet.autoFilter = { from: 'A5', to: 'G5' };
  const bytes = await workbook.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `laporan-prestasi-${new Date().toISOString().slice(0, 10)}.xlsx`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function fillPrintWindow(target, items, filters, text, language) {
  const doc = target.document;
  doc.title = text.title;
  doc.documentElement.lang = language;
  const style = doc.createElement('style');
  style.textContent = 'body{font:12px Arial,sans-serif;color:#1e3a8a;margin:28px}h1{font-size:24px}p{line-height:1.6}table{width:100%;border-collapse:collapse}th,td{padding:9px;border:1px solid #d1d5db;text-align:left;overflow-wrap:anywhere}th{background:#f3f4f6}thead{display:table-header-group}tr{break-inside:avoid}@page{size:A4 landscape;margin:12mm}';
  doc.head.append(style);
  const heading = doc.createElement('h1'); heading.textContent = text.title; doc.body.append(heading);
  for (const line of [`${text.active}: ${filterDescription(filters, text, language)}`, `${text.generated}: ${new Date().toLocaleString(language === 'en' ? 'en-GB' : 'id-ID')}`, `${text.total}: ${items.length}`]) {
    const p = doc.createElement('p'); p.textContent = line; doc.body.append(p);
  }
  const table = doc.createElement('table');
  const thead = table.createTHead().insertRow();
  reportColumns(text).forEach(label => { const th = doc.createElement('th'); th.scope = 'col'; th.textContent = label; thead.append(th); });
  const tbody = table.createTBody();
  items.forEach(item => { const row = tbody.insertRow(); reportValues(item, text, language).forEach(value => { row.insertCell().textContent = value; }); });
  doc.body.append(table);
  target.focus();
  target.print();
}
