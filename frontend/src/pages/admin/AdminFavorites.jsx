import { useEffect, useRef, useState } from 'react';
import { Bookmark, ChevronDown, ChevronLeft, ChevronRight, GraduationCap, Languages, LoaderCircle, Pause, Play, RotateCcw, Search, X } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import LanguageSwitcher from '../../components/common/LanguageSwitcher.jsx';
import { adminFavoriteService } from '../../services/adminFavoriteService.js';
import { adminFavoriteCopy } from '../../utils/adminFavoriteLanguage.js';
import { mergePrograms } from '../../utils/academicPrograms.js';
import { useAdminFavoriteCarousel } from '../../hooks/useAdminFavoriteCarousel.js';
import AdminFavoriteCard from '../../components/admin-favorites/AdminFavoriteCard.jsx';
import './admin-favorites.css';

export default function AdminFavorites() {
  const { language, toggleLanguage } = useLanguage();
  const text = adminFavoriteCopy[language];
  const [search, setSearch] = useState('');
  const [view, setView] = useState('public');
  const [studyProgram, setStudyProgram] = useState('');
  const [data, setData] = useState({ items: [], programs: [], total: 0 });
  const [savedCount, setSavedCount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [confirmation, setConfirmation] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [notice, setNotice] = useState('');
  const railRef = useRef(null);
  const dialogRef = useRef(null);
  const mounted = useRef(false);
  const removalLock = useRef(false);
  const carousel = useAdminFavoriteCarousel(railRef, data.items, loading || failed || Boolean(confirmation));
  const multiple = data.items.length >= 3;
  // Repeat only when at least three real portfolios are available.
  const cycleItems = multiple ? Array.from({ length: Math.ceil(6 / data.items.length) }, () => data.items).flat() : data.items;

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    const timer = window.setTimeout(() => {
      const list = view === 'public' ? adminFavoriteService.discover : adminFavoriteService.list;
      list({ search: search.trim(), studyProgram }).then(result => {
        if (active) {
          setData(result);
          // The API total is the authenticated admin's favorite count in both views.
          setSavedCount(Number.isFinite(Number(result.totalSaved)) ? Number(result.totalSaved) : 0);
        }
      }).catch(() => { if (active) setFailed(true); }).finally(() => { if (active) setLoading(false); });
    }, search ? 300 : 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [search, studyProgram, refresh, view]);

  useEffect(() => {
    if (confirmation) dialogRef.current?.showModal();
    else dialogRef.current?.close();
  }, [confirmation]);

  async function removeFavorite() {
    if (!confirmation || removalLock.current) return;
    removalLock.current = true;
    setRemoving(true);
    try {
      await adminFavoriteService.remove(confirmation.id);
      if (mounted.current) {
        setNotice('removed');
        setRefresh(value => value + 1);
        setConfirmation(null);
      }
    } catch { if (mounted.current) setNotice('removeError'); }
    finally {
      removalLock.current = false;
      if (mounted.current) setRemoving(false);
    }
  }

  const reset = () => { setSearch(''); setStudyProgram(''); };
  const changeView = next => { if (removing || next === view) return; setView(next); reset(); };
  async function saveFavorite(item) {
    if (removalLock.current) return;
    removalLock.current = true;
    setRemoving(true);
    try {
      await adminFavoriteService.add(item.nim);
      if (mounted.current) { setNotice('savedNotice'); setRefresh(value => value + 1); }
    } catch { if (mounted.current) setNotice('saveError'); }
    finally { removalLock.current = false; if (mounted.current) setRemoving(false); }
  }
  const programOptions = mergePrograms(data.programs);
  const controlsDisabled = !multiple || loading || failed;

  return <div className="admin-favorites-page" lang={language}>
    <header className="af-header" data-enter><div><h1>{text.title}</h1><p>{text.intro}</p></div><LanguageSwitcher language={language} onToggle={toggleLanguage} ariaLabel={text.language} /></header>
    {notice && !confirmation && <div className="af-notice" role={notice === 'removeError' ? 'alert' : 'status'}><span>{text[notice]}</span><button type="button" aria-label={text.dismiss} onClick={() => setNotice('')}><X size={18} /></button></div>}
    <button type="button" className="af-summary af-summary-button" disabled={removing} onClick={() => changeView(view === 'saved' ? 'public' : 'saved')} aria-pressed={view === 'saved'} aria-controls="af-library"><div className="af-summary-icon"><Bookmark size={25} aria-hidden="true" /></div><div><h2>{text.saved}</h2><strong>{failed || savedCount === null ? '—' : savedCount.toLocaleString(language)}</strong></div><div className="af-summary-description"><span>{view === 'saved' ? text.publicPortfolios : text.collection}</span><p>{view === 'saved' ? text.publicNote : text.summaryNote}</p></div><GraduationCap className="af-summary-mark" size={68} strokeWidth={1.2} aria-hidden="true" /></button>
    <section id="af-library" className="af-library" aria-labelledby="af-library-title">
      <div className="af-library-tabs" role="group" aria-label={text.library}><button type="button" className="af-button" disabled={removing} aria-pressed={view === 'public'} onClick={() => changeView('public')}>{text.publicPortfolios}</button><button type="button" className="af-button" disabled={removing} aria-pressed={view === 'saved'} onClick={() => changeView('saved')}>{text.saved}</button></div>
      {view === 'public' && <p className="af-public-note">{text.publicNote}</p>}
      <div className="af-library-head"><div><h2 id="af-library-title">{text.library}</h2><p>{text.libraryNote}</p></div><div className="af-controls"><button type="button" className="af-button" onClick={carousel.toggle} disabled={controlsDisabled || carousel.reducedMotion} aria-pressed={carousel.enabled && !carousel.reducedMotion}>{carousel.enabled && !carousel.reducedMotion ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}{carousel.enabled && !carousel.reducedMotion ? text.pause : text.play}</button><button type="button" className="af-button af-arrow" disabled={controlsDisabled} onClick={() => carousel.move(-1)} aria-label={text.previous}><ChevronLeft size={20} aria-hidden="true" /></button><button type="button" className="af-button af-arrow" disabled={controlsDisabled} onClick={() => carousel.move(1)} aria-label={text.next}><ChevronRight size={20} aria-hidden="true" /></button></div></div>
      <div className="af-filters"><label><span>{text.search}</span><div className="af-search"><Search size={19} aria-hidden="true" /><input type="search" maxLength={180} value={search} onChange={event => setSearch(event.target.value)} placeholder={text.searchPlaceholder} /></div></label><label><span>{text.program}</span><div className="af-filter-control"><select value={studyProgram} onChange={event => setStudyProgram(event.target.value)}><option value="">{text.allPrograms}</option>{programOptions.map(program => <option key={program}>{program}</option>)}</select><ChevronDown size={16} aria-hidden="true" /></div></label><button type="button" className="af-button" onClick={reset} disabled={!search && !studyProgram}><RotateCcw size={17} aria-hidden="true" />{text.reset}</button></div>
      <div className="af-library-meta"><span role="status">{!loading && !failed ? `${data.items.length.toLocaleString(language)} ${text.results}` : ''}</span><p>{carousel.reducedMotion ? text.reduced : text.motionNote}</p></div>
      {loading ? <div className="af-state af-loading-state" role="status" aria-live="polite"><LoaderCircle className="af-spinner" size={30} aria-hidden="true" /><span>{text.loading}</span></div> : failed ? <div className="af-state"><p role="alert">{text.error}</p><button type="button" className="af-button primary" onClick={() => setRefresh(value => value + 1)}>{text.retry}</button></div> : data.items.length ?
        <div className={`af-rail${carousel.dragging ? ' is-dragging' : ''}`} ref={railRef} {...carousel.handlers} tabIndex={0} role="region" aria-roledescription="carousel" aria-label={text.library}>
          {(multiple ? [0, 1, 2] : [1]).map(group => <div className="af-cycle" key={group}>{cycleItems.map((item, index) => <AdminFavoriteCard key={`${item.id}-${index}`} item={item} text={text} language={language} featured={(index % data.items.length) % 3 === 0} duplicate={group !== 1 || index >= data.items.length} removing={removing} saved={view === 'saved' || Boolean(item.isFavorite)} onSave={saveFavorite} onRemove={item => { setNotice(''); setConfirmation(item); }} />)}</div>)}
        </div> : <div className="af-state"><div className="af-empty-art" aria-hidden="true"><Bookmark size={42} strokeWidth={1.4} /><GraduationCap size={26} /></div><h3>{search || studyProgram ? text.noResults : view === 'public' ? text.publicEmpty : text.emptyTitle}</h3><p>{search || studyProgram ? text.noResultsNote : view === 'public' ? text.publicEmptyNote : text.emptyNote}</p>{(search || studyProgram) && <button type="button" className="af-button" onClick={reset}>{text.reset}</button>}</div>}
    </section>
    <dialog ref={dialogRef} className="af-confirm" aria-labelledby="af-confirm-title" onCancel={event => { if (removing) event.preventDefault(); }} onClose={() => setConfirmation(null)}>
      <Bookmark size={28} aria-hidden="true" /><h2 id="af-confirm-title">{text.confirmTitle}</h2><strong>{confirmation?.name}</strong><p>{text.confirmNote}</p>
      {notice === 'removeError' && <p className="af-notice" role="alert">{text.removeError}</p>}
      <div><button type="button" className="af-button" disabled={removing} onClick={() => setConfirmation(null)} autoFocus>{text.cancel}</button><button type="button" className="af-button primary" disabled={removing} onClick={removeFavorite}>{removing ? text.removing : text.remove}</button></div>
    </dialog>
  </div>;
}
