import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Clock3, Filter, History, Languages, LoaderCircle, Search, ShieldCheck, UserRound, X } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { adminActivityService } from '../../services/adminActivityService.js';
import { activityActionKeys, activityActionLabel, activityActionTone, activityCopy, activityRelatedLabel } from '../../utils/adminActivityLanguage.js';
import { formatActivityTime } from '../../utils/adminActivityDate.js';
import ActivityDetail from '../../components/admin-activity/ActivityDetail.jsx';
import ActivityDeleteDialog from '../../components/admin-activity/ActivityDeleteDialog.jsx';
import './admin-activity.css';

const EMPTY = { search: '', action: '', startDate: '', endDate: '' };
const EMPTY_DATA = { items: [], summary: {}, page: 1, pages: 1, total: 0 };
const actionIcon = { login: UserRound, create: ShieldCheck, update: History, delete: X, verify: ShieldCheck, reject: X };

function SummaryCard({ tone = '', icon: Icon, label, value, index }) {
  return <article className={`activity-summary ${tone}`}><div className="activity-summary-top"><span className="activity-icon"><Icon size={18} aria-hidden="true" /></span><span>0{index}</span></div><div><strong>{value ?? '—'}</strong><p>{label}</p></div></article>;
}

export default function AdminActivity() {
  const { language, toggleLanguage } = useLanguage();
  const copy = activityCopy[language];
  const [draft, setDraft] = useState(EMPTY);
  const [filters, setFilters] = useState(EMPTY);
  const [data, setData] = useState(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState('');
  const [detailLoading, setDetailLoading] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(false);
  const removeActivity = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError(false);
    try {
      await adminActivityService.remove(deleteTarget.id);
      if (mounted.current) {
        setDeleteTarget(null);
        setNotice('removed');
        setFilters(value => ({ ...value }));
      }
    } catch {
      if (mounted.current) setDeleteError(true);
    } finally { if (mounted.current) setDeleting(false); }
  };
  const mounted = useRef(true);
  const detailRequest = useRef(0);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; detailRequest.current += 1; }; }, []);
  useEffect(() => { let cancelled = false; setLoading(true); setFailed(false); adminActivityService.list({ ...filters, page, pageSize: 10 }).then(next => { if (!cancelled) { setData(next); setPage(next.page); } }).catch(() => { if (!cancelled) setFailed(true); }).finally(() => { if (!cancelled) setLoading(false); }); return () => { cancelled = true; }; }, [filters, page]);
  const update = event => setDraft(current => ({ ...current, [event.target.name]: event.target.value }));
  const apply = event => {
    event.preventDefault();
    if (draft.startDate && draft.endDate && draft.startDate > draft.endDate) {
      setNotice('invalidDate');
      event.currentTarget.elements.endDate.focus();
      return;
    }
    setNotice('');
    setFilters({ ...draft });
    setPage(1);
  };
  const reset = () => { setDraft(EMPTY); setFilters(EMPTY); setPage(1); setNotice(''); };
  const openDetail = async item => {
    const request = ++detailRequest.current;
    setDetailLoading(item.id);
    setNotice('');
    try {
      const result = await adminActivityService.detail(item.id);
      if (mounted.current && request === detailRequest.current) setSelected(result.activity);
    } catch {
      if (mounted.current && request === detailRequest.current) setNotice('error');
    } finally {
      if (mounted.current && request === detailRequest.current) setDetailLoading(null);
    }
  };
  const summary = loading || failed ? {} : data.summary || {};
  return <div className="admin-activity-page" lang={language}>
    <header className="activity-header"><div><span className="activity-eyebrow">Admin / Audit</span><h1>{copy.title}</h1><p>{copy.intro}</p></div><button type="button" className="activity-language" onClick={toggleLanguage} aria-label={copy.language}><Languages size={18} aria-hidden="true" /><span className={language === 'id' ? 'active' : ''}>ID</span><i>/</i><span className={language === 'en' ? 'active' : ''}>EN</span></button></header>
    {notice && <div className="activity-alert" role="alert"><span>{copy[notice]}</span><button type="button" aria-label={copy.close} onClick={() => setNotice('')}><X size={18} /></button></div>}
    <section className="activity-bento" aria-label={copy.summary}><SummaryCard icon={History} label={copy.total} value={summary.total} index="1" tone="dark" /><SummaryCard icon={UserRound} label={copy.login} value={summary.login} index="2" tone="lime" /><SummaryCard icon={ShieldCheck} label={copy.create} value={summary.create} index="3" /><SummaryCard icon={History} label={copy.changes} value={summary.changes} index="4" /><SummaryCard icon={ShieldCheck} label={copy.decisions} value={summary.decisions} index="5" tone="lime" /></section>
    <section className="activity-panel activity-filters"><div className="activity-panel-heading"><div><span className="activity-eyebrow">Filter</span><h2>{copy.filter}</h2></div><Filter size={20} aria-hidden="true" /></div><form onSubmit={apply}><label className="activity-search"><span>{copy.search}</span><Search size={18} aria-hidden="true" /><input name="search" value={draft.search} onChange={update} placeholder={copy.search} /></label><label className="activity-type"><span>{copy.type}</span><div className="activity-filter-control"><select name="action" value={draft.action} onChange={update}><option value="">{copy.all}</option>{activityActionKeys.map(key => <option key={key} value={key}>{copy.actions[key]}</option>)}</select><ChevronDown size={16} aria-hidden="true" /></div></label><label><span>{copy.start}</span><div className="activity-filter-control"><input type="date" name="startDate" value={draft.startDate} onChange={update} /><CalendarDays size={16} aria-hidden="true" /></div></label><label><span>{copy.end}</span><div className="activity-filter-control"><input type="date" name="endDate" value={draft.endDate} onChange={update} /><CalendarDays size={16} aria-hidden="true" /></div></label><div className="activity-filter-actions"><button className="activity-button primary" type="submit"><Filter size={16} />{copy.apply}</button><button className="activity-button" type="button" onClick={reset}>{copy.reset}</button></div></form></section>
    <section className="activity-panel activity-records" aria-busy={loading || Boolean(detailLoading)}>
      <div className="activity-panel-heading"><div><span className="activity-eyebrow">{loading || failed ? '—' : data.total} {copy.record}</span><h2>{copy.table}</h2></div><Clock3 size={20} aria-hidden="true" /></div>
      {loading ? <div className="activity-state activity-loading-state" role="status" aria-live="polite"><LoaderCircle className="activity-spinner" size={30} aria-hidden="true" /><span>{copy.loading}</span></div> : failed ? <div className="activity-alert" role="alert"><span>{copy.error}</span><button className="activity-button" type="button" onClick={() => setFilters(value => ({ ...value }))}>{copy.retry}</button></div> : data.items.length ? (
        <div className="activity-table-scroll">
          <table>
            <thead><tr>{[copy.userCol, copy.action, copy.detail, copy.related, `${copy.time} (WIB)`].map(label => <th key={label} scope="col">{label}</th>)}<th scope="col">{copy.actionsCol}</th></tr></thead>
            <tbody>{data.items.map(item => {
              const Icon = actionIcon[item.action] || History;
              return <tr key={item.id}>
                <td data-label={copy.userCol}><strong>{item.userName || '—'}</strong><span>{copy.roles[item.userRole] || item.userRole || '—'}</span></td>
                <td data-label={copy.action}><span className={`activity-tag activity-tag-${activityActionTone(item.action)}`}><Icon size={14} aria-hidden="true" />{activityActionLabel(copy, item.action, item.entityName, item)}</span></td>
                <td data-label={copy.detail}>{activityActionLabel(copy, item.action, item.entityName, item)}{item.action !== 'login' && (item.afterData?.name || item.beforeData?.name || item.entityName) ? `: ${item.afterData?.name || item.beforeData?.name || item.entityName}` : ''}</td>
                <td data-label={copy.related}>{activityRelatedLabel(copy, item)}</td>
                <td data-label={`${copy.time} (WIB)`}><time dateTime={item.occurredAt}>{formatActivityTime(item.occurredAt, language)}</time></td>
                <td><div className="activity-row-actions"><button className="activity-detail-button activity-view-button" type="button" disabled={detailLoading === item.id || loading} onClick={() => openDetail(item)}>{copy.view}</button><button className="activity-detail-button activity-delete-button" type="button" disabled={deleting} onClick={() => { setDeleteError(false); setDeleteTarget(item); }}>{copy.remove}</button></div></td>
              </tr>;
            })}</tbody>
          </table>
        </div>
      ) : <p className="activity-state">{copy.empty}</p>}
      {!failed && <footer className="activity-pagination">
        <span>{copy.showing} {data.total ? (data.page - 1) * 10 + 1 : 0}–{Math.min(data.page * 10, data.total)} {copy.of} {data.total}</span>
        <div><button type="button" aria-label={copy.previous} disabled={data.page <= 1 || loading} onClick={() => setPage(value => value - 1)}><ChevronLeft size={18} /></button><span>{copy.page} {data.page} / {data.pages}</span><button type="button" aria-label={copy.next} disabled={data.page >= data.pages || loading} onClick={() => setPage(value => value + 1)}><ChevronRight size={18} /></button></div>
      </footer>}
    </section>
    {selected && <ActivityDetail item={selected} copy={copy} language={language} onClose={() => setSelected(null)} />}
    {deleteTarget && <ActivityDeleteDialog item={deleteTarget} copy={copy} busy={deleting} error={deleteError} onClose={() => setDeleteTarget(null)} onConfirm={removeActivity} />}
  </div>;
}
