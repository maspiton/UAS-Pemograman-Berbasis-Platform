import { useEffect, useRef, useState } from 'react';
import { Bell, Check, CheckCheck, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, CircleX, Clock3, Languages, LoaderCircle, Search, X } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { api } from '../../services/api.js';
import { notificationText, notificationMessage, notificationStatus } from '../../utils/notificationLanguage.js';
import './notifications.css';

const initialFilters = { search: '', category: '', read: 'all', page: 1 };
const summaryCards = [
  { key: 'total', note: 'totalNote', tone: 'dark', Icon: Bell },
  { key: 'unread', note: 'unreadNote', tone: 'white', Icon: Bell },
  { key: 'read', note: 'readNote', tone: 'lime', Icon: CheckCheck },
];

function NotificationIcon({ category }) {
  const Icon = category === 'verified' ? CircleCheck : category === 'rejected' ? CircleX : Clock3;
  return <span className={`notification-icon notification-icon-${category}`}><Icon size={22} aria-hidden="true" /></span>;
}

function formatDate(value, language) {
  return new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'id-ID', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta',
  }).format(new Date(value));
}

function NotificationDetail({ item, language, t, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const previousFocus = document.activeElement;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      previousFocus?.focus();
    };
  }, []);

  return <dialog ref={ref} className="notification-modal" aria-labelledby="notification-detail-title" lang={language}
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <header>
      <div><NotificationIcon category={item.category} /><div><span className="notification-type">{t(item.category)}</span><h2 id="notification-detail-title">{t('detail')}</h2></div></div>
      <button type="button" className="notification-icon-button" onClick={onClose} aria-label={t('close')}><X size={20} /></button>
    </header>
    <p className="notification-modal-summary">{notificationMessage(language, item)}</p>
    <dl>
      <div><dt>{t('achievement')}</dt><dd>{item.achievementName}</dd></div>
      <div><dt>{t('update')}</dt><dd>{item.previousStatus && <>{notificationStatus(language, item.previousStatus)} <span aria-hidden="true">→</span> </>}{notificationStatus(language, item.status)}</dd></div>
      <div><dt>{t('received')}</dt><dd><time dateTime={item.createdAt}>{formatDate(item.createdAt, language)} WIB</time></dd></div>
    </dl>
    {item.rejectionReason && <div className="notification-reason"><strong>{t('reason')}</strong><p>{item.rejectionReason}</p></div>}
    <footer><span className="notification-detail-read"><CheckCheck size={16} aria-hidden="true" />{t('read')}</span><button className="notification-button notification-primary" type="button" onClick={onClose}>{t('close')}</button></footer>
  </dialog>;
}

export default function Notifications() {
  const { language, toggleLanguage } = useLanguage();
  const t = key => notificationText(language, key);
  const [filters, setFilters] = useState(initialFilters);
  const [search, setSearch] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const requestRef = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setFilters(current => current.search === search ? current : { ...current, search, page: 1 }), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    api(`student/notifications?${new URLSearchParams(filters)}`, null, 'GET')
      .then(result => { if (active) setData(result); })
      .catch(() => { if (active) setLoadError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [filters, reload]);

  useEffect(() => () => { requestRef.current += 1; }, []);

  function update(name, value) {
    setFilters(current => ({ ...current, [name]: value, page: name === 'page' ? value : 1 }));
  }

  async function open(item) {
    const request = ++requestRef.current;
    setBusy(true);
    setNotice(null);
    try {
      const result = await api(`student/notifications/${item.id}/read`, {}, 'PATCH');
      if (request !== requestRef.current) return;
      setSelected(result.notification);
      if (!item.readAt) setNotice({ key: 'markedOne' });
      setReload(value => value + 1);
    } catch {
      if (request === requestRef.current) setNotice({ key: 'actionError', error: true });
    } finally {
      if (request === requestRef.current) setBusy(false);
    }
  }

  async function markAll() {
    const request = ++requestRef.current;
    setBusy(true);
    setNotice(null);
    try {
      await api('student/notifications/read-all', {}, 'PATCH');
      if (request !== requestRef.current) return;
      setNotice({ key: 'marked' });
      setReload(value => value + 1);
    } catch {
      if (request === requestRef.current) setNotice({ key: 'actionError', error: true });
    } finally {
      if (request === requestRef.current) setBusy(false);
    }
  }

  const hasFilters = !!(filters.search || filters.category || filters.read !== 'all');
  return <div className="student-notifications" lang={language}>
    <header className="notification-header" data-enter>
      <div><h1>{t('title')}</h1><p>{t('intro')}</p></div>
      <button className="notification-button notification-language" type="button" onClick={toggleLanguage} aria-label={t('switchLanguage')}><Languages size={18} aria-hidden="true" /><span lang="id" className={language === 'id' ? 'active' : ''}>ID</span><span aria-hidden="true">/</span><span lang="en" className={language === 'en' ? 'active' : ''}>EN</span></button>
    </header>

    <section className="notification-summary" aria-label={t('summary')}>
      {summaryCards.map(({ key, note, tone, Icon }) => <article className={`notification-summary-card notification-summary-${tone}`} key={key}>
        <div><span>{t(key)}</span><span className="notification-summary-icon"><Icon size={20} aria-hidden="true" /></span></div>
        <strong>{loadError ? '—' : data?.summary?.[key] ?? '—'}</strong><p>{t(note)}</p>
      </article>)}
    </section>

    {notice && <div className="notification-notice" role={notice.error ? 'alert' : 'status'}><Check size={18} aria-hidden="true" /><span>{t(notice.key)}</span><button type="button" className="notification-icon-button" onClick={() => setNotice(null)} aria-label={t('close')}><X size={18} /></button></div>}

    <section className="notification-panel" aria-labelledby="notification-list-title" aria-busy={loading}>
      <div className="notification-panel-heading"><div><h2 id="notification-list-title">{t('list')}</h2><p>{t('listNote')}</p></div><button className="notification-button notification-primary" type="button" onClick={markAll} disabled={busy || loading || loadError || !data?.summary?.unread}><CheckCheck size={18} aria-hidden="true" />{t('mark')}</button></div>
      <div className="notification-filters">
        <label className="notification-search"><span>{t('search')}</span><div><Search size={18} aria-hidden="true" /><input type="search" maxLength={180} value={search} onChange={event => setSearch(event.target.value)} placeholder={t('placeholder')} /></div></label>
        <label><span>{t('category')}</span><div className="notification-select-control"><select value={filters.category} onChange={event => update('category', event.target.value)}><option value="">{t('categories')}</option>{['verified', 'rejected', 'status'].map(value => <option key={value} value={value}>{t(value)}</option>)}</select><ChevronDown size={16} aria-hidden="true" /></div></label>
        <label><span>{t('readFilter')}</span><div className="notification-select-control"><select value={filters.read} onChange={event => update('read', event.target.value)}>{['all', 'unread', 'read'].map(value => <option key={value} value={value}>{t(value)}</option>)}</select><ChevronDown size={16} aria-hidden="true" /></div></label>
      </div>
      {loading ? <div className="notification-empty" role="status"><LoaderCircle className="notification-spinner" size={28} /><p>{t('loading')}</p></div>
        : loadError ? <div className="notification-empty" role="alert"><Bell size={30} aria-hidden="true" /><h3>{t('loadError')}</h3><p>{t('retryNote')}</p><button type="button" className="notification-button" onClick={() => setReload(value => value + 1)}>{t('retry')}</button></div>
          : !data?.items.length ? <div className="notification-empty"><Bell size={30} aria-hidden="true" /><h3>{t(hasFilters ? 'empty' : 'noNotifications')}</h3><p>{t(hasFilters ? 'emptyNote' : 'noNotificationsNote')}</p>{hasFilters && <button type="button" className="notification-button" onClick={() => { setSearch(''); setFilters(initialFilters); }}>{t('reset')}</button>}</div>
            : <ul className="notification-list">{data.items.map(item => <li className={`notification-item ${item.readAt ? 'is-read' : 'is-unread'}`} key={item.id}>
              <button className="notification-item-button" type="button" onClick={() => open(item)} disabled={busy}>
                <NotificationIcon category={item.category} />
                <span className="notification-item-content"><span className="notification-item-top"><strong>{t(`${item.category}Title`)}</strong><time dateTime={item.createdAt}>{formatDate(item.createdAt, language)} WIB</time></span>
                  <span className="notification-message">{notificationMessage(language, item)}</span>
                  {item.category === 'rejected' && item.rejectionReason && <span className="notification-inline-reason"><b>{t('reason')}:</b> {item.rejectionReason}</span>}
                  <span className="notification-item-bottom"><span className="notification-view">{t('detail')} <ChevronRight size={15} aria-hidden="true" /></span><span className="notification-read-label"><span className="notification-read-dot" aria-hidden="true">{item.readAt && <Check size={12} />}</span>{t(item.readAt ? 'read' : 'unread')}</span></span>
                </span>
              </button>
            </li>)}</ul>}
      {!loading && !loadError && data?.total > 0 && <footer className="notification-pagination"><p>{t('page')} {data.page} {t('of')} {data.pages} · {data.total} {t('notificationCount')}</p><div><button className="notification-button" type="button" disabled={data.page <= 1 || busy} onClick={() => update('page', data.page - 1)}><ChevronLeft size={16} aria-hidden="true" />{t('previous')}</button><button className="notification-button" type="button" disabled={data.page >= data.pages || busy} onClick={() => update('page', data.page + 1)}>{t('next')}<ChevronRight size={16} aria-hidden="true" /></button></div></footer>}
    </section>
    {selected && <NotificationDetail item={selected} language={language} t={t} onClose={() => setSelected(null)} />}
  </div>;
}
