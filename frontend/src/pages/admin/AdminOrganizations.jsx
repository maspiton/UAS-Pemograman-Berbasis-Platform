import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, ChevronDown, ChevronLeft, ChevronRight, Eye, Languages, LoaderCircle, Network, RotateCcw, Search, UsersRound, X } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { adminOrganizationService } from '../../services/adminOrganizationService.js';
import { adminOrganizationCopy, validMembershipYear } from '../../utils/adminOrganizationLanguage.js';
import { achievementRange } from '../../utils/adminAchievements.js';
import { organizationPeriod } from '../../utils/studentOrganizations.js';
import AdminOrganizationDetail from '../../components/admin-organizations/AdminOrganizationDetail.jsx';
import './admin-organizations.css';

const PAGE_SIZE = 8;
const EMPTY_DATA = { items: [], total: 0, page: 1, pages: 1, pageSize: PAGE_SIZE, positions: [], summary: null };
const SUMMARY_CARDS = [
  { key: 'total', tone: 'dark', icon: Network },
  { key: 'students', tone: 'lime', icon: UsersRound },
  { key: 'organizations', tone: 'white', icon: Network },
  { key: 'active', tone: 'white', icon: Activity },
];

export default function AdminOrganizations() {
  const { language, toggleLanguage } = useLanguage();
  const text = adminOrganizationCopy(language);
  const [search, setSearch] = useState('');
  const [position, setPosition] = useState('');
  const [period, setPeriod] = useState('');
  const [year, setYear] = useState('');
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [data, setData] = useState(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [detailLoading, setDetailLoading] = useState(null);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState(false);
  const detailRequest = useRef(0);
  const invalidYear = !validMembershipYear(year);
  const filters = useMemo(() => ({ search, position, period, year, page, pageSize: PAGE_SIZE }), [search, position, period, year, page]);

  useEffect(() => () => { detailRequest.current += 1; }, []);
  useEffect(() => {
    if (invalidYear) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(() => {
      adminOrganizationService.list(filters).then((result) => {
        if (cancelled) return;
        setData(result);
        setPage(result.page);
        setFailed(false);
      }).catch(() => { if (!cancelled) setFailed(true); })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, 250);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [filters, refresh, invalidYear]);

  const change = (setter) => (event) => { setter(event.target.value); setPage(1); };
  const hasFilters = Boolean(search || position || period || year);
  function resetFilters() { setSearch(''); setPosition(''); setPeriod(''); setYear(''); setPage(1); }
  async function inspect(id) {
    const request = ++detailRequest.current;
    setDetailLoading(id);
    setNotice(false);
    try {
      const result = await adminOrganizationService.detail(id);
      if (request === detailRequest.current) setSelected(result.organization);
    } catch {
      if (request === detailRequest.current) setNotice(true);
    } finally {
      if (request === detailRequest.current) setDetailLoading(null);
    }
  }
  const range = achievementRange(data.page, data.pageSize, data.total);
  const hideCount = failed || invalidYear;
  const format = (value) => Number(value).toLocaleString(language === 'en' ? 'en-GB' : 'id-ID');

  return (
    <div className="admin-organizations-page" lang={language}>
      <header className="ao-page-header">
        <div><h1>{text.title}</h1><p>{text.intro}</p></div>
        <button type="button" className="ao-button ao-language" onClick={toggleLanguage} aria-label={text.switchLanguage}><Languages size={18} aria-hidden="true" /><strong>{language === 'id' ? 'ID' : 'EN'}</strong><span>{language === 'id' ? '/ EN' : '/ ID'}</span></button>
      </header>
      {notice && <div className="ao-alert ao-notice" role="alert"><span>{text.detailError}</span><button type="button" className="ao-button ao-icon-button" onClick={() => setNotice(false)} aria-label={text.dismiss}><X size={18} aria-hidden="true" /></button></div>}
      <section className="ao-summary" aria-label={text.summary} aria-busy={loading}>
        {SUMMARY_CARDS.map(({ key, tone, icon: Icon }) => (
          <article key={key} className={`ao-card ao-summary-card ao-tone-${tone}`}>
            <span className="ao-summary-icon"><Icon size={21} aria-hidden="true" /></span>
            <div><h2>{text[key]}</h2><strong>{failed || !data.summary ? '—' : format(data.summary[key] ?? 0)}</strong><p>{text[`${key}Hint`]}</p></div>
          </article>
        ))}
      </section>
      <section className="ao-card ao-list" aria-labelledby="ao-list-title">
        <div className="ao-list-heading"><div><h2 id="ao-list-title">{text.list}</h2><p>{text.listHint}</p></div><span className="ao-read-only"><Eye size={17} aria-hidden="true" />{text.readOnly}</span></div>
        <div className="ao-toolbar">
          <label className="ao-search"><span>{text.search}</span><div><Search size={18} aria-hidden="true" /><input type="search" value={search} onChange={change(setSearch)} maxLength={180} placeholder={text.search} /></div></label>
          <label><span>{text.position}</span><div className="ao-filter-control"><select value={position} onChange={change(setPosition)}><option value="">{text.allPositions}</option>{[...new Set([position, ...data.positions])].filter(Boolean).map((value) => <option key={value} value={value}>{value}</option>)}</select><ChevronDown size={16} aria-hidden="true" /></div></label>
          <label><span>{text.periodFilter}</span><div className="ao-filter-control"><select value={period} onChange={change(setPeriod)}><option value="">{text.allPeriods}</option><option value="active">{text.activeStatus}</option><option value="completed">{text.completedStatus}</option></select><ChevronDown size={16} aria-hidden="true" /></div></label>
          <label><span>{text.year}</span><input value={year} inputMode="numeric" maxLength={4} onChange={change(setYear)} placeholder={text.yearHint} aria-invalid={invalidYear} aria-describedby={invalidYear ? 'ao-year-error' : 'ao-period-hint'} /></label>
        </div>
        {invalidYear && <p id="ao-year-error" className="ao-alert" role="alert">{text.yearError}</p>}
        <div className="ao-filter-row"><p id="ao-period-hint" className="ao-muted">{text.periodHint}</p><div className="ao-actions">{hasFilters && <button type="button" className="ao-text-button" onClick={resetFilters}>{text.reset}</button>}<button type="button" className="ao-text-button" disabled={loading || invalidYear} onClick={() => setRefresh((value) => value + 1)}><RotateCcw size={15} aria-hidden="true" />{text.refresh}</button></div></div>
        <div className="ao-table-wrap" aria-busy={loading}>
          {loading ? <div className="ao-empty ao-loading-state" role="status" aria-live="polite"><LoaderCircle className="ao-spinner" size={30} aria-hidden="true" /><span>{text.loading}</span></div> : invalidYear ? null : failed ? (
            <div className="ao-empty"><p className="ao-alert" role="alert">{text.error}</p><button type="button" className="ao-button" onClick={() => setRefresh((value) => value + 1)}>{text.retry}</button></div>
          ) : !data.items.length ? (
            <div className="ao-empty"><Network size={30} aria-hidden="true" /><h3>{text.empty}</h3><p>{hasFilters ? text.emptyFiltered : text.emptyHint}</p>{hasFilters && <button type="button" className="ao-button" onClick={resetFilters}>{text.reset}</button>}</div>
          ) : <table className="ao-table">
            <caption className="sr-only">{text.list}</caption>
            <thead><tr>{[text.student, text.nim, text.organization, text.position, text.period, text.description, text.actions].map((label) => <th scope="col" key={label}>{label}</th>)}</tr></thead>
            <tbody>{data.items.map((item) => <tr key={item.id}>
              <td data-label={text.student}><strong>{item.studentName}</strong></td>
              <td data-label={text.nim}>{item.nim}</td>
              <td data-label={text.organization}><strong>{item.organizationName}</strong></td>
              <td data-label={text.position}>{item.position}</td>
              <td data-label={text.period}>{organizationPeriod(item, language)}<span className="ao-status">{item.isActive ? text.activeStatus : text.completedStatus}</span></td>
              <td data-label={text.description}><p className="ao-description-preview">{item.descriptionPreview || text.noDescription}</p></td>
              <td data-label={text.actions}><button type="button" className="ao-button ao-detail-button" disabled={detailLoading === item.id || loading} onClick={() => inspect(item.id)} aria-label={`${text.details}: ${item.organizationName}, ${item.studentName}`}>{detailLoading === item.id ? <LoaderCircle className="ao-detail-spinner" size={14} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}{text.details}</button></td>
            </tr>)}</tbody>
          </table>}
        </div>
        <footer className="ao-pagination"><span>{text.showing} {hideCount ? 0 : range.start}–{hideCount ? 0 : range.end} {text.of} {hideCount ? 0 : format(data.total)} {text.records}</span><div><button type="button" className="ao-button ao-icon-button" disabled={loading || hideCount || data.page <= 1} onClick={() => setPage(data.page - 1)} aria-label={text.previous}><ChevronLeft size={18} aria-hidden="true" /></button><strong>{data.page} / {data.pages}</strong><button type="button" className="ao-button ao-icon-button" disabled={loading || hideCount || data.page >= data.pages} onClick={() => setPage(data.page + 1)} aria-label={text.next}><ChevronRight size={18} aria-hidden="true" /></button></div></footer>
      </section>
      {selected && <AdminOrganizationDetail key={selected.id} item={selected} language={language} text={text} onClose={() => setSelected(null)} />}
    </div>
  );
}
