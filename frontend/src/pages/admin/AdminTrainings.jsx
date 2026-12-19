import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Award, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Eye, FileText, GraduationCap, Languages, LoaderCircle, Search, UsersRound, X, ExternalLink, Download } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import LanguageSwitcher from '../../components/common/LanguageSwitcher.jsx';
import { adminTrainingService } from '../../services/adminTrainingService.js';
import { adminTrainingCopy, adminTrainingType } from '../../utils/adminTrainingLanguage.js';
import YearPicker from '../../components/common/YearPicker.jsx';
import FilterSelect from '../../components/common/FilterSelect.jsx';
import './admin-trainings.css';

const PAGE_SIZE = 8;
const EMPTY = { items: [], total: 0, pages: 1, page: 1, pageSize: PAGE_SIZE, summary: {}, organizers: [], years: [] };

function formatDate(value, language) {
  if (!value) return '—';
  return new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`));
}

function fileUrl(file) {
  if (!file?.data || !['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) throw new Error('Invalid certificate');
  const bytes = Uint8Array.from(atob(file.data), char => char.charCodeAt(0));
  return URL.createObjectURL(new Blob([bytes], { type: file.type }));
}

function SummaryCard({ tone, icon: Icon, label, value, hero, heroLabel, description }) {
  return <article className={`admin-training-summary ${tone}${hero ? ' admin-training-summary-hero' : ''}`}><div className="admin-training-summary-header"><span><Icon size={20} aria-hidden="true" /></span>{hero && <span className="admin-training-summary-tag">{heroLabel}</span>}</div><div className="admin-training-summary-value"><p>{label}</p><strong>{Number(value || 0).toLocaleString()}</strong>{description && <span className="admin-training-summary-description">{description}</span>}</div></article>;
}

function Certificate({ file, text, onError }) {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!file) return undefined;
    try { const next = fileUrl(file); setUrl(next); return () => URL.revokeObjectURL(next); } catch { onError(); return undefined; }
  }, [file, onError]);
  if (!file || !url) return <div className="admin-training-empty-doc"><FileText size={18} aria-hidden="true" />{file ? text.documentError : text.missing}</div>;
  return <div className="admin-training-certificate">
    <div className="admin-training-preview">{failed ? <p className="admin-training-alert" role="alert">{text.documentError}</p> : file.type === 'application/pdf' ? <object data={url} type="application/pdf" aria-label={text.certificate} onError={() => { setFailed(true); onError(); }}><p>{text.pdfFallback}</p></object> : <img src={url} alt={text.certificate} onError={() => { setFailed(true); onError(); }} />}</div>
    <strong>{file.name}</strong>
    <div className="admin-training-doc-actions"><a href={url} target="_blank" rel="noreferrer"><ExternalLink size={15} />{text.open}</a><a href={url} download={file.name}><Download size={15} />{text.download}</a></div>
  </div>;
}

function DetailDialog({ item, text, language, onClose, onError }) {
  const ref = useRef(null);
  useEffect(() => { const previous = document.activeElement; ref.current?.showModal(); const old = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { ref.current?.close(); document.body.style.overflow = old; previous?.focus(); }; }, []);
  return <dialog ref={ref} className="admin-training-dialog" aria-labelledby="training-detail-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="admin-training-dialog-shell"><header><div><p>{text.detail}</p><h2 id="training-detail-title">{item.name}</h2></div><button type="button" className="admin-training-close" onClick={onClose} aria-label={text.close}><X size={19} /></button></header>
      <div className="admin-training-dialog-body">
      <p className="admin-training-alert" role="status">{text.opened}</p>
      <div className="admin-training-detail-bento"><section className="admin-training-detail-card dark"><h3><UsersRound size={18} />{text.identity}</h3><dl><div><dt>{text.student}</dt><dd>{item.studentName}</dd></div><div><dt>{text.nim}</dt><dd>{item.nim}</dd></div></dl></section>
      <section className="admin-training-detail-card"><h3><CalendarDays size={18} />{text.information}</h3><dl><div><dt>{text.activity}</dt><dd>{item.name}</dd></div><div><dt>{text.type}</dt><dd>{adminTrainingType(item.type, language)}</dd></div><div><dt>{text.organizer}</dt><dd>{item.organizer}</dd></div><div><dt>{text.date}</dt><dd>{formatDate(item.activityDate, language)}</dd></div></dl></section></div>
      {item.description && <section className="admin-training-detail-card"><h3>{text.descriptionLabel}</h3><p className="admin-training-description">{item.description}</p></section>}
      <section className="admin-training-detail-card"><h3><Award size={18} />{text.documents}</h3><Certificate file={item.certificate} text={text} onError={onError} /></section>
      </div>
      <footer><button type="button" className="admin-training-secondary" onClick={onClose}>{text.close}</button></footer>
    </div></dialog>;
}

export default function AdminTrainings() {
  const { language, toggleLanguage } = useLanguage(); const text = adminTrainingCopy[language];
  const [query, setQuery] = useState(''); const [type, setType] = useState(''); const [organizer, setOrganizer] = useState(''); const [year, setYear] = useState(''); const [page, setPage] = useState(1); const [data, setData] = useState(EMPTY); const [loading, setLoading] = useState(true); const [error, setError] = useState(false); const [selected, setSelected] = useState(null); const [notice, setNotice] = useState('');
  const filters = useMemo(() => ({ search: query, type, organizer, year, page, pageSize: PAGE_SIZE }), [query, type, organizer, year, page]);
  const [refresh, setRefresh] = useState(0);
  const detailRequest = useRef(0);
  useEffect(() => () => { detailRequest.current += 1; }, []);
  useEffect(() => { let cancelled = false; setLoading(true); const timer = setTimeout(() => adminTrainingService.list(filters).then(next => { if (!cancelled) { setData(next); setPage(next.page); setError(false); } }).catch(() => !cancelled && setError(true)).finally(() => !cancelled && setLoading(false)), 220); return () => { cancelled = true; clearTimeout(timer); }; }, [filters, refresh]);
  const change = setter => event => { setter(event.target.value); setPage(1); };
  const documentError = useCallback(() => setNotice(text.documentError), [text.documentError]);
  const openDetail = async id => {
    const request = ++detailRequest.current;
    try {
      const result = await adminTrainingService.detail(id);
      if (request === detailRequest.current) setSelected(result.training);
    } catch {
      if (request === detailRequest.current) setNotice(text.error);
    }
  };
  const rangeStart = data.total ? (data.page - 1) * PAGE_SIZE + 1 : 0; const rangeEnd = Math.min(data.page * PAGE_SIZE, data.total);
  const cards = [{ icon: FileText, tone: 'dark', value: data.summary?.total, label: text.summary[0], heroLabel: language === 'en' ? 'All activities' : 'Semua kegiatan', description: language === 'en' ? 'Total student training and seminar records.' : 'Akumulasi kegiatan pelatihan dan seminar mahasiswa.', hero: true }, { icon: UsersRound, tone: 'lime', value: data.summary?.students, label: text.summary[1] }, { icon: GraduationCap, tone: 'white', value: data.summary?.trainings, label: text.summary[2] }, { icon: CalendarDays, tone: 'white', value: data.summary?.seminars, label: text.summary[3] }, { icon: Award, tone: 'lime', value: data.summary?.certificates, label: text.summary[4] }];
  return <div className="admin-trainings-page"><header className="admin-trainings-header"><div><h1>{text.title}</h1><p>{text.description}</p></div><LanguageSwitcher language={language} onToggle={toggleLanguage} ariaLabel={text.language} /></header>
    {notice && <div className="admin-training-alert admin-training-notice" role="status"><span>{notice}</span><button type="button" aria-label={text.dismiss} onClick={() => setNotice('')}><X size={17} /></button></div>}
    <section className="admin-training-summary-grid" aria-label={text.overview}>{cards.map((card, index) => <SummaryCard key={index} {...card} />)}</section>
    {error && !loading && <div className="admin-training-alert" role="alert">{text.error} <button type="button" className="admin-training-secondary" onClick={() => setRefresh(value => value + 1)}>{text.retry}</button></div>}
    <section className="admin-training-panel" aria-labelledby="training-list-title"><div className="admin-training-panel-heading"><div><h2 id="training-list-title">{text.list}</h2><p>{text.listDescription}</p></div><FileText size={22} /></div><div className="admin-training-toolbar"><label className="admin-training-search"><Search size={18} /><span className="sr-only">{text.searchLabel}</span><input value={query} onChange={change(setQuery)} placeholder={text.search} /></label><label className="admin-training-select"><span className="sr-only">{text.type}</span><FilterSelect value={type} onChange={value => { setType(value); setPage(1); }} ariaLabel={text.type} options={[{ value: '', label: text.allTypes }, { value: 'Pelatihan', label: adminTrainingType('Pelatihan', language) }, { value: 'Seminar', label: 'Seminar' }]} /></label><label className="admin-training-select"><span className="sr-only">{text.organizer}</span><FilterSelect value={organizer} onChange={value => { setOrganizer(value); setPage(1); }} ariaLabel={text.organizer} options={[{ value: '', label: text.allOrganizers }, ...(data.organizers || []).map(item => ({ value: item, label: item }))]} /></label><label className="admin-training-year-filter"><span className="sr-only">{text.year}</span><YearPicker value={year} onChange={value => { setYear(value); setPage(1); }} allLabel={text.allYears} ariaLabel={text.year} /></label></div>
      <div className="admin-training-table-wrap" aria-busy={loading}>{loading ? <div className="admin-training-state admin-training-loading-state" role="status" aria-live="polite"><LoaderCircle className="admin-training-spinner" size={30} aria-hidden="true" /><span>{text.loading}</span></div> : error ? <div className="admin-training-state"><p role="alert">{text.error}</p><button type="button" className="admin-training-secondary" onClick={() => setPage(page)}>{text.retry}</button></div> : data.items?.length ? <table className="admin-training-table"><caption className="sr-only">{text.list}</caption><thead><tr><th>{text.student}</th><th>{text.activity}</th><th>{text.organizer}</th><th>{text.date}</th><th>{text.certificate}</th><th>{text.action}</th></tr></thead><tbody>{data.items.map(item => <tr key={item.id}><td><strong>{item.studentName}</strong><small>{text.nim}: {item.nim}</small></td><td><strong>{item.name}</strong><small>{adminTrainingType(item.type, language)}</small></td><td>{item.organizer}</td><td>{formatDate(item.activityDate, language)}</td><td><span className={`admin-training-status ${item.hasCertificate ? 'available' : ''}`}><span />{item.hasCertificate ? text.available : text.unavailable}</span></td><td><button type="button" className="admin-training-detail-button admin-training-view-button" onClick={() => openDetail(item.id)}><Eye size={16} />{text.details}</button></td></tr>)}</tbody></table> : <div className="admin-training-state"><FileText size={28} /><h3>{text.empty}</h3><p>{text.emptyHint}</p><button type="button" className="admin-training-secondary" onClick={() => { setQuery(''); setType(''); setOrganizer(''); setYear(''); }}>{text.reset}</button></div>}</div>
      {!!data.total && <footer className="admin-training-pagination"><span>{text.showing} {rangeStart}–{rangeEnd} {text.of} {data.total} {text.records}</span><div><button type="button" aria-label={text.previous} disabled={page <= 1} onClick={() => setPage(value => value - 1)}><ChevronLeft size={18} /></button><span>{text.page} {data.page} / {data.pages}</span><button type="button" aria-label={text.next} disabled={page >= data.pages} onClick={() => setPage(value => value + 1)}><ChevronRight size={18} /></button></div></footer>}</section>
    {selected && <DetailDialog item={selected} text={text} language={language} onClose={() => setSelected(null)} onError={documentError} />}
  </div>;
}
