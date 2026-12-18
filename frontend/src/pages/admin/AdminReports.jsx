import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChartColumn, ChevronDown, ChevronLeft, ChevronRight, Download, Filter, GraduationCap, Languages, ListChecks, PieChart, Printer, RotateCcw, Trophy, X, LoaderCircle } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { adminReportService } from '../../services/adminReportService.js';
import { reportCopy, reportCategory } from '../../utils/adminReportLanguage.js';
import { exportReport, fillPrintWindow, filterDescription } from '../../utils/adminReportExport.js';
import { CategoryChart, ProgramChart, YearChart } from '../../components/admin-reports/ReportCharts.jsx';
import ReportTable from '../../components/admin-reports/ReportTable.jsx';
import ReportSummary from '../../components/admin-reports/ReportSummary.jsx';
import ReportRanking from '../../components/admin-reports/ReportRanking.jsx';
import ReportRecap from '../../components/admin-reports/ReportRecap.jsx';
import './admin-reports.css';

const EMPTY_FILTERS = { program: '', category: '', startDate: '', endDate: '' };
const EMPTY_DATA = { items: [], summary: {}, students: 0, programCount: 0, categories: [], years: [], programs: [], ranking: [], options: { programs: [], categories: [], years: [] }, page: 1, pages: 1, total: 0 };

function Panel({ title, icon: Icon, children, className = '', note }) {
  return <section className={`report-panel ${className}`}><div className="report-panel-heading"><div><h2>{title}</h2>{note && <p>{note}</p>}</div>{Icon && <Icon size={20} aria-hidden="true" />}</div>{children}</section>;
}

export default function AdminReports() {
  const { language, toggleLanguage } = useLanguage();
  const text = reportCopy[language];
  const [draft, setDraft] = useState(EMPTY_FILTERS);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [notice, setNotice] = useState('');
  const [dateError, setDateError] = useState(false);
  const [busy, setBusy] = useState(false);
  const mounted = useRef(true);
  const endDateRef = useRef(null);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    let cancelled = false;
    setLoading(true); setFailed(false);
    adminReportService.list({ ...filters, page, pageSize: 10 }).then(next => {
      if (!cancelled) { setData(next); setPage(next.page); }
    }).catch(() => { if (!cancelled) setFailed(true); }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [filters, page, refresh]);

  const update = event => setDraft(current => ({ ...current, [event.target.name]: event.target.value }));
  const apply = event => {
    event.preventDefault();
    if (draft.startDate && draft.endDate && draft.startDate > draft.endDate) { setDateError(true); endDateRef.current?.focus(); return; }
    setDateError(false); setFilters({ ...draft }); setPage(1); setNotice('');
  };
  const reset = () => { setDraft(EMPTY_FILTERS); setFilters(EMPTY_FILTERS); setPage(1); setDateError(false); setNotice(''); };
  const output = async mode => {
    // Open synchronously to preserve the browser's user-gesture permission.
    const target = mode === 'print' ? window.open('', '_blank') : null;
    if (mode === 'print' && !target) { setNotice('printError'); return; }
    if (target) { target.opener = null; target.document.body.textContent = text.busy; }
    setBusy(true); setNotice('');
    try {
      const result = await adminReportService.all(filters);
      if (mode === 'export') await exportReport(result.items, filters, text, language);
      else { target.document.body.textContent = ''; fillPrintWindow(target, result.items, filters, text, language); }
      if (mounted.current) setNotice(mode === 'export' ? 'exported' : 'printReady');
    } catch {
      target?.close();
      if (mounted.current) setNotice(mode === 'export' ? 'exportError' : 'printError');
    } finally { if (mounted.current) setBusy(false); }
  };
  const disabled = loading || failed || busy || !data.total;
  return <div className="admin-reports-page" lang={language}>
    <header className="report-header"><div><h1>{text.title}</h1><p>{text.intro}</p></div><button type="button" className="report-language" onClick={toggleLanguage} aria-label={text.language}><Languages size={18} aria-hidden="true" /><span className={language === 'id' ? 'active' : ''}>ID</span><span aria-hidden="true">/</span><span className={language === 'en' ? 'active' : ''}>EN</span></button></header>
    {notice && <div className="report-alert" role="status"><span>{text[notice]}</span><button type="button" aria-label={text.close} onClick={() => setNotice('')}><X size={18} /></button></div>}
    <ReportSummary data={data} text={text} language={language} unavailable={loading || failed} />
    <p className="report-summary-note">{text.summaryNote}</p>
    <Panel title={text.filters} icon={Filter} className="report-filter-panel"><form onSubmit={apply} className="report-filter-form">
      {[['program', text.program, data.options.programs], ['category', text.category, data.options.categories]].map(([name, label, options]) => <label key={name}><span>{label}</span><div className="report-filter-control"><select name={name} value={draft[name]} onChange={update}><option value="">{text.all}</option>{options.map(value => <option key={value} value={value}>{name === 'category' ? reportCategory(value, language) : value}</option>)}</select><ChevronDown size={16} aria-hidden="true" /></div></label>)}
      <label><span>{text.startDate}</span><div className="report-filter-control"><input type="date" name="startDate" value={draft.startDate} onChange={update} min="1900-01-01" /><CalendarDays size={16} aria-hidden="true" /></div></label>
      <label><span>{text.endDate}</span><div className="report-filter-control"><input ref={endDateRef} type="date" name="endDate" value={draft.endDate} onChange={update} min="1900-01-01" aria-invalid={dateError} aria-describedby={dateError ? 'report-date-error' : undefined} /><CalendarDays size={16} aria-hidden="true" /></div>{dateError && <span id="report-date-error" role="alert" className="report-field-error">{text.invalidDate}</span>}</label>
      <div className="report-filter-actions"><button className="report-button primary" type="submit" disabled={busy}><Filter size={16} />{text.apply}</button><button className="report-button" type="button" onClick={reset} disabled={busy}><RotateCcw size={16} />{text.reset}</button></div>
    </form><p className="report-applied"><strong>{text.active}:</strong> {filterDescription(filters, text, language)}</p></Panel>
    {loading ? <div className="report-state report-loading-state" role="status" aria-live="polite"><LoaderCircle className="report-spinner" size={30} aria-hidden="true" /><span>{text.loading}</span></div> : failed ? <div className="report-alert" role="alert"><span>{text.error}</span><button className="report-button" type="button" onClick={() => setRefresh(value => value + 1)}>{text.retry}</button></div> : <>
      <div className="report-chart-grid"><Panel title={text.categoryChart} icon={PieChart}><CategoryChart data={data.categories} text={text} language={language} /></Panel><Panel title={text.yearChart} icon={ChartColumn}><YearChart data={data.years} text={text} language={language} /></Panel></div>
      <div className="report-analysis-grid">
        <Panel title={text.programChart} icon={GraduationCap}><ProgramChart data={data.programs} text={text} language={language} /></Panel>
        <Panel title={text.ranking} icon={Trophy} note={text.rankingNote} className="report-ranking-panel"><ReportRanking items={data.ranking} text={text} language={language} /></Panel>
        <Panel title={text.recap} icon={ListChecks} note={text.recapNote}><ReportRecap programs={data.programs} years={data.years} text={text} language={language} /></Panel>
      </div>
      <Panel title={text.report} note={text.reportNote} className="report-results"><div className="report-output-actions"><button type="button" className="report-button primary" disabled={disabled} onClick={() => output('export')}><Download size={16} />{text.export}</button><button type="button" className="report-button" disabled={disabled} onClick={() => output('print')}><Printer size={16} />{text.print}</button>{busy && <span role="status">{text.busy}</span>}</div>
        {data.items.length ? <ReportTable items={data.items} text={text} language={language} /> : <p className="report-empty">{text.empty}</p>}
        <footer className="report-pagination"><span>{text.showing} {data.total ? (data.page - 1) * 10 + 1 : 0}–{Math.min(data.page * 10, data.total)} {text.of} {data.total}</span><div><button type="button" aria-label={text.previous} disabled={data.page <= 1 || busy} onClick={() => setPage(value => value - 1)}><ChevronLeft size={18} /></button><span>{text.page} {data.page} / {data.pages}</span><button type="button" aria-label={text.next} disabled={data.page >= data.pages || busy} onClick={() => setPage(value => value + 1)}><ChevronRight size={18} /></button></div></footer>
      </Panel></>}
  </div>;
}
