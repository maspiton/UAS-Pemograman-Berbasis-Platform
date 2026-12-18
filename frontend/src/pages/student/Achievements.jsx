import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Languages, LoaderCircle, Plus, Search, Trophy, X, XCircle } from 'lucide-react';
import AchievementTable from '../../components/achievements/AchievementTable.jsx';
import AchievementPagination from '../../components/achievements/AchievementPagination.jsx';
import { achievementSummaryCards } from '../../components/achievements/achievementSummaryCards.js';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { api } from '../../services/api.js';
import { achievementCategories, emptyAchievement } from '../../utils/studentAchievements.js';
import { achievementText } from '../../utils/achievementLanguage.js';
import AchievementDialog from '../../components/achievements/AchievementDialog.jsx';
import AchievementForm from '../../components/achievements/AchievementForm.jsx';
import AchievementDetail from '../../components/achievements/AchievementDetail.jsx';
import YearPicker from '../../components/common/YearPicker.jsx';
import './achievements.css';

const initialFilters = { search: '', category: '', year: '', status: '', page: 1, pageSize: 8 };

export default function Achievements() {
  const { language, toggleLanguage } = useLanguage();
  const t = text => achievementText(language, text);
  const [filters, setFilters] = useState(initialFilters);
  const [search, setSearch] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [notice, setNotice] = useState(null);
  const [reload, setReload] = useState(0);
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [dialogError, setDialogError] = useState('');
  const requestRef = useRef(0);
  useEffect(() => {
    const timer = window.setTimeout(() => setFilters(current => current.search === search ? current : { ...current, search, page: 1 }), 300);
    return () => window.clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    let active = true;
    setLoading(true); setLoadError(false);
    api(`student/achievements?${new URLSearchParams(filters)}`, null, 'GET').then(result => { if (active) setData(result); })
      .catch(() => { if (active) setLoadError(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [filters, reload]);
  useEffect(() => () => { requestRef.current += 1; }, []);
  function filter(event) { setFilters(current => ({ ...current, [event.target.name]: event.target.value, page: 1 })); }
  function reset() { setSearch(''); setFilters(initialFilters); }
  function close() { if (!busy) { requestRef.current += 1; setDialog(null); setDetailLoading(false); setDialogError(''); } }
  async function open(item, mode) {
    const request = ++requestRef.current;
    setOpening(item.id); setNotice(null); setDialogError('');
    if (mode === 'detail') { setDialog({ mode, achievement: null }); setDetailLoading(true); }
    try {
      const { achievement } = await api(`student/achievements/${item.id}`, null, 'GET');
      if (requestRef.current === request) { setDialog({ mode, achievement }); setDialogError(''); }
    } catch { if (requestRef.current === request) { setDialog(null); setNotice({ error: true, message: 'Permintaan gagal. Silakan coba lagi.' }); } }
    finally { if (requestRef.current === request) { setOpening(null); setDetailLoading(false); } }
  }
  async function save(draft) {
    setBusy(true);
    try {
      const id = dialog.achievement?.id;
      await api(`student/achievements${id ? `/${id}` : ''}`, draft, id ? 'PUT' : 'POST');
      setDialog(null); setNotice({ message: 'Prestasi berhasil disimpan.' }); setReload(value => value + 1);
    } finally { setBusy(false); }
  }
  async function remove() {
    setBusy(true); setDialogError('');
    try {
      await api(`student/achievements/${dialog.achievement.id}`, {}, 'DELETE');
      setDialog(null); setNotice({ message: 'Prestasi berhasil dihapus.' }); setReload(value => value + 1);
    } catch { setDialogError('Permintaan gagal. Silakan coba lagi.'); }
    finally { setBusy(false); }
  }
  const filtered = !!(filters.search || filters.category || filters.year || filters.status);
  const title = dialog?.mode === 'delete' ? 'Hapus prestasi ini?' : dialog?.mode === 'detail' ? 'Detail Prestasi' : dialog?.achievement?.id ? 'Edit Prestasi' : 'Tambah Prestasi';
  return <div className="student-achievements" lang={language}>
    <header className="achievement-header" data-enter><div><h1>{t('Prestasi Saya')}</h1><p>{t('Catat pencapaian Anda dan pantau status verifikasinya.')}</p></div><div className="achievement-header-actions"><button type="button" className="achievement-button achievement-language" onClick={toggleLanguage} aria-label={language === 'id' ? 'Ubah bahasa ke Inggris' : 'Change language to Indonesian'}><Languages size={18} /><span lang="id" className={language === 'id' ? 'is-active' : ''}>ID</span><span aria-hidden="true">/</span><span lang="en" className={language === 'en' ? 'is-active' : ''}>EN</span></button></div></header>
    <div className="student-achievement-summary" aria-label={t('Ringkasan prestasi')}>{achievementSummaryCards.map(({ key, label, note, tone, Icon }) => <div className={`student-achievement-summary-card student-achievement-summary-${tone}`} data-summary={key} key={key}><div className="student-achievement-summary-top"><span>{t(label)}</span><span className="student-achievement-summary-icon"><Icon size={21} strokeWidth={1.7} aria-hidden="true" /></span></div><strong>{loadError ? '—' : data?.summary?.[key] ?? '—'}</strong><p>{t(note)}</p></div>)}</div>
    {notice && <div className="achievement-notice" role={notice.error ? 'alert' : 'status'}><span>{t(notice.message)}</span><button type="button" className="achievement-icon" aria-label={t('Hapus notifikasi')} onClick={() => setNotice(null)}><X size={18} /></button></div>}
    <section className="achievement-list" aria-labelledby="achievement-list-title" aria-busy={loading}>
      <div className="achievement-list-heading"><div><h2 id="achievement-list-title">{t('Daftar prestasi')}</h2><p>{t('Kelola data dan bukti pencapaian Anda.')} <span>{data?.total ?? 0} {t('prestasi')}</span></p></div><button type="button" className="achievement-button achievement-primary" onClick={() => { setNotice(null); setDialog({ mode: 'form', achievement: emptyAchievement }); }}><Plus size={18} />{t('Tambah Prestasi')}</button></div>
      <div className="achievement-filters"><div className="achievement-search"><label htmlFor="achievement-search">{t('Cari prestasi')}</label><div><Search size={18} aria-hidden="true" /><input id="achievement-search" value={search} onChange={event => setSearch(event.target.value)} placeholder={t('Nama prestasi atau kegiatan...')} maxLength={180} type="search" /></div></div>
        {[{ name: 'category', label: 'Kategori', all: 'Semua kategori', values: achievementCategories }, { name: 'year', label: 'Tahun', all: 'Semua tahun', values: data?.years || [] }, { name: 'status', label: 'Status', all: 'Semua status', values: ['Pending', 'Verified', 'Rejected'] }].map(({ name, label, all, values }) => <div className="achievement-field" key={name}><label htmlFor={`filter-${name}`}>{t(label)}</label>{name === 'year' ? <YearPicker id="filter-year" value={filters.year} onChange={value => setFilters(current => ({ ...current, year: value, page: 1 }))} allLabel={t(all)} ariaLabel={t(label)} /> : <div className="achievement-select-control"><select id={`filter-${name}`} name={name} value={filters[name]} onChange={filter}><option value="">{t(all)}</option>{values.map(value => <option key={value} value={value}>{t(value)}</option>)}</select><ChevronDown size={16} aria-hidden="true" /></div>}</div>)}
      </div>
      {filtered && <div className="achievement-active-filters"><span>{t('Filter aktif')}</span><button type="button" className="achievement-button" onClick={reset}><X size={16} />{t('Reset filter')}</button></div>}
      {loading ? <div className="achievement-empty" role="status"><LoaderCircle className="achievement-spinner" size={28} /><p>{t('Memuat prestasi...')}</p></div>
        : loadError ? <div className="achievement-empty" role="alert"><XCircle size={36} /><p>{t('Prestasi tidak dapat dimuat. Silakan coba lagi.')}</p><button type="button" className="achievement-button" onClick={() => setReload(value => value + 1)}>{t('Coba lagi')}</button></div>
          : !data?.items.length ? <div className="achievement-empty"><span className="achievement-empty-icon"><Trophy size={30} strokeWidth={1.5} /></span><h3>{t(filtered ? 'Prestasi tidak ditemukan' : 'Belum ada prestasi')}</h3><p>{t(filtered ? 'Coba kata pencarian atau filter lain.' : 'Tambahkan pencapaian pertama Anda beserta bukti pendukungnya.')}</p>{filtered && <button type="button" className="achievement-button" onClick={reset}>{t('Reset filter')}</button>}</div>
            : <AchievementTable items={data.items} language={language} opening={opening} onOpen={open} t={t} />}
      {!loading && !loadError && data?.total > 0 && <AchievementPagination data={data} t={t} onPage={page => setFilters(current => ({ ...current, page }))} onPageSize={pageSize => setFilters(current => ({ ...current, pageSize, page: 1 }))} />}
    </section>
    {dialog && <AchievementDialog key={`${dialog.mode}-${dialog.achievement?.id || 'loading'}`} title={t(title)} onClose={close} busy={busy || detailLoading} closeLabel={t('Tutup')}>
      {detailLoading ? <div className="achievement-detail-loading" role="status"><LoaderCircle className="achievement-spinner" size={28} /><p>{t('Memuat detail prestasi...')}</p></div> : dialog.mode === 'form' && <AchievementForm initial={dialog.achievement} onSave={save} onCancel={close} busy={busy} t={t} />}
      {!detailLoading && dialog.mode === 'detail' && <AchievementDetail achievement={dialog.achievement} t={t} language={language} onClose={close} onEdit={() => setDialog(current => ({ ...current, mode: 'form' }))} />}
      {dialog.mode === 'delete' && <div className="achievement-delete"><h3>{dialog.achievement.name}</h3><p>{t('Prestasi beserta lampirannya akan dihapus. Tindakan ini tidak dapat dibatalkan.')}</p>{dialogError && <p className="achievement-error" role="alert">{t(dialogError)}</p>}<footer className="achievement-dialog-actions"><button type="button" className="achievement-button" onClick={close} disabled={busy}>{t('Batal')}</button><button type="button" className="achievement-button achievement-danger" onClick={remove} disabled={busy}>{t(busy ? 'Menghapus...' : 'Hapus prestasi')}</button></footer></div>}
    </AchievementDialog>}
  </div>;
}
