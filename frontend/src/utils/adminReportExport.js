import { reportCategory, reportStatus } from './adminReportLanguage.js';

export function reportColumns(text) {
  return [text.student, text.nim, text.program, text.category, text.achievement, text.year, text.status];
}

export function reportValues(item, text, language) {
  return [item.studentName, String(item.nim || ''), item.program || text.unknown,
    reportCategory(item.category, language), item.name, item.year, reportStatus(item.status, text)];
}

export function filterDescription(filters, text, language) {
  const start = filters.startDate || '';
  const end = filters.endDate || '';
  const period = !start && !end ? text.all : start && end && start !== end ? `${start}–${end}` : start || end || text.all;
  return `${text.program}: ${filters.program || text.all} • ${text.category}: ${filters.category ? reportCategory(filters.category, language) : text.all} • ${text.period}: ${period}`;
}

const NAVY = 'FF1E3A8A';
const YELLOW = 'FFFBBF24';
const BORDER = 'FFD1D5DB';
const MUTED = 'FF64748B';
const STATUS_STYLES = {
  Verified: { fill: 'FFDCFCE7', font: 'FF166534' },
  Pending: { fill: 'FFFEF3C7', font: 'FF92400E' },
  Rejected: { fill: 'FFFEE2E2', font: 'FF991B1B' },
};

export function reportCounts(items) {
  return {
    total: items.length,
    verified: items.filter(item => item.status === 'Verified').length,
    pending: items.filter(item => item.status === 'Pending').length,
    rejected: items.filter(item => item.status === 'Rejected').length,
  };
}

export function reportDateWib(date = new Date(), language = 'id') {
  return new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'id-ID', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta',
  }).format(date) + ' WIB';
}

export async function buildReportWorkbook(items, filters, text, language) {
  const { default: ExcelJS } = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(language === 'en' ? 'Achievements' : 'Prestasi');
  const thinBorder = { style: 'thin', color: { argb: BORDER } };
  const allBorders = { top: thinBorder, left: thinBorder, bottom: thinBorder, right: thinBorder };
  const title = 'Statistik & Laporan Prestasi Mahasiswa';
  const institution = 'Student Portfolio — Fakultas Sains dan Teknologi, UIN Syarif Hidayatullah Jakarta';

  sheet.mergeCells('A1:G1'); sheet.getCell('A1').value = title;
  sheet.mergeCells('A2:G2'); sheet.getCell('A2').value = institution;
  sheet.getCell('A3').value = text.generated; sheet.getCell('A3').font = { bold: true, color: { argb: NAVY } };
  sheet.mergeCells('B3:D3'); sheet.getCell('B3').value = reportDateWib(new Date(), language);
  sheet.getCell('E3').value = text.active; sheet.getCell('E3').font = { bold: true, color: { argb: NAVY } };
  sheet.mergeCells('F3:G3'); sheet.getCell('F3').value = filterDescription(filters, text, language);
  const counts = reportCounts(items);
  [['Total prestasi', counts.total], ['Terverifikasi', counts.verified], ['Menunggu verifikasi', counts.pending], ['Ditolak', counts.rejected]].forEach(([label, value], index) => {
    const start = ['A', 'C', 'E', 'G'][index];
    const end = ['B', 'D', 'F', 'G'][index];
    sheet.mergeCells(`${start}4:${end}4`);
    const cell = sheet.getCell(`${start}4`); cell.value = `${label}: ${value}`; cell.font = { bold: true, color: { argb: NAVY } }; cell.alignment = { horizontal: 'center', vertical: 'middle' }; cell.border = allBorders;
  });
  sheet.addRow(reportColumns(text));
  // Plain strings remain text cells, never executable spreadsheet formulas.
  items.forEach(item => sheet.addRow(reportValues(item, text, language)));

  sheet.mergeCells(`A${items.length + 7}:G${items.length + 7}`);
  sheet.getCell(`A${items.length + 7}`).value = 'Dicetak dari Sistem Student Portfolio — FST UIN Syarif Hidayatullah Jakarta';
  sheet.getCell(`A${items.length + 7}`).font = { italic: true, color: { argb: MUTED } };
  sheet.getCell(`A${items.length + 7}`).alignment = { vertical: 'middle' };

  sheet.columns.forEach((column, index) => { column.width = [28, 24, 30, 24, 42, 19, 25][index]; });
  sheet.getRow(1).height = 30; sheet.getRow(2).height = 22; sheet.getRow(3).height = 22; sheet.getRow(4).height = 26; sheet.getRow(5).height = 32;
  sheet.getRow(1).font = { bold: true, size: 18, color: { argb: NAVY } };
  sheet.getRow(2).font = { italic: true, color: { argb: MUTED } };
  sheet.getRow(1).alignment = sheet.getRow(2).alignment = { vertical: 'middle' };
  sheet.getRow(1).border = { bottom: { style: 'thin', color: { argb: YELLOW } } };
  sheet.getRow(5).eachCell({ includeEmpty: true }, cell => { cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }; cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true }; cell.border = allBorders; });
  for (let row = 6; row <= items.length + 5; row += 1) {
    const current = sheet.getRow(row); current.height = 30;
    current.eachCell({ includeEmpty: true }, (cell, column) => { cell.border = allBorders; cell.alignment = { vertical: 'middle', horizontal: column === 6 ? 'center' : 'left', wrapText: true }; if (row % 2 === 0) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } }; });
    const nim = current.getCell(2); nim.value = String(nim.value ?? ''); nim.numFmt = '@';
    const status = current.getCell(7); const style = STATUS_STYLES[items[row - 6]?.status]; if (style) { status.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: style.fill } }; status.font = { bold: true, color: { argb: style.font } }; }
  }
  sheet.views = [{ state: 'frozen', ySplit: 5 }];
  sheet.autoFilter = { from: 'A5', to: 'G5' };
  sheet.pageSetup = { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
  sheet.pageSetup.printTitlesRow = '5:5';
  return workbook;
}

export async function exportReport(items, filters, text, language) {
  const workbook = await buildReportWorkbook(items, filters, text, language);
  const bytes = await workbook.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const link = document.createElement('a'); link.href = url;
  link.download = `laporan-prestasi-${new Date().toISOString().slice(0, 10)}.xlsx`; link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function fillPrintWindow(target, items, filters, text, language) {
  const doc = target.document;
  doc.title = text.title;
  doc.documentElement.lang = language;
  const style = doc.createElement('style');
  style.textContent = `@page report-landscape { size: A4 landscape; margin: 12mm; } *, *::before, *::after { box-sizing: border-box; } @media screen { html, body { overflow-x: hidden; } } body { page: report-landscape; margin: 0; padding: 0; font: 11px Arial, sans-serif; color: #0f172a; background: #fff; } .report-print { width: 100%; max-width: 100%; overflow: visible; } .report-print-header { border-bottom: 1px solid #334155; padding-bottom: 9px; margin-bottom: 12px; } h1 { margin: 0; font-size: 20px; color: #0f172a; } .institution { margin: 4px 0 0; color: #475569; font-size: 11px; } .meta { display: flex; justify-content: space-between; gap: 16px; margin-top: 8px; color: #475569; font-size: 10px; } .filters { margin: 0 0 10px; color: #334155; line-height: 1.5; } .metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; width: 100%; margin-bottom: 12px; } .metric { min-width: 0; border: 1px solid #cbd5e1; border-radius: 3px; background: #fff; padding: 7px 9px; } .metric strong { display: block; font-size: 16px; line-height: 1.2; color: #0f172a; } .metric span { display: block; margin-top: 3px; color: #334155; font-size: 10px; line-height: 1.25; } table { width: 100%; max-width: 100%; border-collapse: collapse; table-layout: fixed; } th, td { padding: 6px 7px; border: 1px solid #cbd5e1; color: #0f172a; text-align: left; vertical-align: middle; font-size: 10px; line-height: 1.3; overflow: hidden; overflow-wrap: break-word; } th { background: #f1f5f9; color: #0f172a; border-bottom: 1px solid #334155; font-weight: 700; white-space: normal; print-color-adjust: exact; } thead { display: table-header-group; } tbody tr:nth-child(even) { background: #f8fafc; } tr { break-inside: avoid; page-break-inside: avoid; } th:nth-child(1), td:nth-child(1) { width: 15%; } th:nth-child(2), td:nth-child(2) { width: 14%; white-space: nowrap; } th:nth-child(3), td:nth-child(3) { width: 14%; } th:nth-child(4), td:nth-child(4) { width: 12%; } th:nth-child(5), td:nth-child(5) { width: 17%; } th:nth-child(6) { width: 8%; } td:nth-child(6) { width: 8%; white-space: nowrap; } th:nth-child(7), td:nth-child(7) { width: 20%; white-space: nowrap; } .nim, .status { white-space: nowrap; } .status { color: #334155; background: transparent; font-weight: inherit; } .footer { margin-top: 12px; padding-top: 7px; border-top: 1px solid #cbd5e1; color: #475569; font-size: 10px; }`;
  doc.head.append(style);
  const root = doc.createElement('main'); root.className = 'report-print'; doc.body.append(root);
  const header = doc.createElement('header'); header.className = 'report-print-header';
  const heading = doc.createElement('h1'); heading.textContent = language === 'id' ? 'Statistik & Laporan Prestasi Mahasiswa' : 'Student Achievement Statistics & Reports'; header.append(heading);
  const institution = doc.createElement('p'); institution.className = 'institution'; institution.textContent = 'Student Portfolio — Fakultas Sains dan Teknologi, UIN Syarif Hidayatullah Jakarta'; header.append(institution);
  const meta = doc.createElement('div'); meta.className = 'meta'; meta.innerHTML = `<span>${text.generated}: ${new Date().toLocaleString(language === 'en' ? 'en-GB' : 'id-ID')}</span><span>${text.total}: ${items.length}</span>`; header.append(meta); root.append(header);
  const filtersLine = doc.createElement('p'); filtersLine.className = 'filters'; filtersLine.innerHTML = `<strong>${text.active}:</strong> ${filterDescription(filters, text, language)}`; root.append(filtersLine);
  const counts = { total: items.length, verified: items.filter(item => item.status === 'Verified').length, pending: items.filter(item => item.status === 'Pending').length, rejected: items.filter(item => item.status === 'Rejected').length };
  const metrics = doc.createElement('section'); metrics.className = 'metrics'; [[text.total, counts.total], [text.verified, counts.verified], [text.pending, counts.pending], [text.rejected, counts.rejected]].forEach(([label, value]) => { const card = doc.createElement('div'); card.className = 'metric'; card.innerHTML = `<strong>${value}</strong><span>${label}</span>`; metrics.append(card); }); root.append(metrics);
  const table = doc.createElement('table'); const thead = table.createTHead().insertRow(); reportColumns(text).forEach(label => { const th = doc.createElement('th'); th.scope = 'col'; th.textContent = label; thead.append(th); });
  const tbody = table.createTBody(); items.forEach(item => { const row = tbody.insertRow(); reportValues(item, text, language).forEach((value, index) => { const cell = row.insertCell(); if (index === 1) cell.className = 'nim'; if (index === 6) { cell.className = 'status ' + String(item.status || '').toLowerCase(); } cell.textContent = value; }); }); root.append(table);
  const footer = doc.createElement('footer'); footer.className = 'footer'; footer.textContent = 'Dicetak dari Sistem Student Portfolio — FST UIN Syarif Hidayatullah Jakarta'; root.append(footer);
  target.focus();
  target.print();
}
