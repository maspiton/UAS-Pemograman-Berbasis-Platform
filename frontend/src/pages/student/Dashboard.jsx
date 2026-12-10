import { useEffect, useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { api } from '../../services/api.js';
import { dashboardText } from '../../utils/dashboardLanguage.js';
import { Activity, ArrowUpRight, BookOpen, CalendarDays, Check, CircleCheck, Clock3, GraduationCap, Info, Languages, ShieldCheck, Trophy, UsersRound, X } from 'lucide-react';
import DashboardCard from '../../components/dashboard/DashboardCard.jsx';
import AchievementChart from '../../components/dashboard/AchievementChart.jsx';
import { summarizeDashboard, verificationStatuses } from '../../utils/studentDashboard.js';
import './dashboard.css';

const number = value => new Intl.NumberFormat('id-ID').format(value);

function Statistic({ label, value, icon: Icon, tone = '', note }) {
  return <DashboardCard className={`dashboard-stat ${tone}`}>
    <div className="dashboard-stat-top"><span className="dashboard-icon"><Icon size={20} strokeWidth={1.7} aria-hidden="true" /></span><span className="dashboard-stat-mark" aria-hidden="true">{tone === 'is-lime' ? <Check size={17} /> : <ArrowUpRight size={17} />}</span></div>
    <h2>{label}</h2><p className="dashboard-number">{value}</p><p className="dashboard-note">{note}</p>
  </DashboardCard>;
}

function ActivityDate({ value, language }) {
  const parsed = new Date(value);
  return !value || Number.isNaN(parsed.getTime()) ? null : <time dateTime={parsed.toISOString()}>{new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(parsed)}</time>;
}

export default function Dashboard({ user, data = null }) {
  const { language, toggleLanguage } = useLanguage();
  const [remoteData, setRemoteData] = useState(null);
  const [loading, setLoading] = useState(data === null);
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    if (data !== null) return undefined;
    let active = true;
    setLoading(true);
    setError(false);
    setRemoteData(null);
    api('student/dashboard', null, 'GET')
      .then(result => { if (active) setRemoteData(result); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user?.id, data, refresh]);
  const t = text => dashboardText(language, text);
  const date = new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const dashboardData = data ?? remoteData;
  const available = dashboardData !== null;
  const summary = summarizeDashboard(dashboardData || {});
  const count = key => available ? number(summary[key]) : '—';
  const name = user?.name?.trim() || t('Mahasiswa');
  const verifiedPercent = summary.total ? Math.round(summary.verified / summary.total * 100) : 0;
  return <div className="student-dashboard" lang={language}>
    <header className="dashboard-header" data-enter>
      <div><h1>{t('Halo')}, {name}.</h1><p>{t('Berikut ringkasan aktivitas dan pencapaian Anda.')}</p></div>
      <div className="dashboard-header-tools"><button type="button" className="dashboard-language" onClick={toggleLanguage} aria-label={language === 'id' ? 'Ubah bahasa dashboard ke Inggris' : 'Change dashboard language to Indonesian'}><Languages size={18} aria-hidden="true" /><span lang="id" className={language === 'id' ? 'is-active' : ''}>ID</span><span aria-hidden="true">/</span><span lang="en" className={language === 'en' ? 'is-active' : ''}>EN</span></button><div className="dashboard-date"><CalendarDays size={16} strokeWidth={1.7} aria-hidden="true" /><time dateTime={new Date().toISOString().slice(0, 10)}>{date.format(new Date())}</time></div></div>
    </header>

    {!available && <div role={error ? 'alert' : 'status'} className="dashboard-data-notice"><Info size={17} aria-hidden="true" /><p>{t(loading ? 'Memuat data dashboard...' : 'Data dashboard belum dapat dimuat.')} <strong>—</strong> {t('berarti data belum tersedia, bukan jumlah nol.')}</p>{error && <button type="button" onClick={() => setRefresh(value => value + 1)}>{t('Coba lagi')}</button>}</div>}

    <div className="dashboard-summary">
      <DashboardCard className="dashboard-total is-dark">
        <div className="dashboard-stat-top"><span className="dashboard-icon"><Trophy size={23} strokeWidth={1.6} aria-hidden="true" /></span><ArrowUpRight size={21} aria-hidden="true" /></div>
        <div className="dashboard-total-value"><h2>{t('Total seluruh prestasi')}</h2><p className="dashboard-number">{count('total')}</p><p>{t('pencapaian dalam portofolio Anda')}</p></div>
        <div className="dashboard-total-footer"><span className="dashboard-total-line" aria-hidden="true" /><GraduationCap size={18} aria-hidden="true" /><span>{t('Portofolio mahasiswa')}</span></div>
      </DashboardCard>
      <div className="dashboard-achievement-stats">
        <Statistic label={t('Terverifikasi')} value={count('verified')} icon={CircleCheck} tone="is-lime" note={t('Disetujui oleh admin')} />
        <Statistic label={t('Menunggu verifikasi')} value={count('pending')} icon={Clock3} note={t('Dalam peninjauan admin')} />
        <Statistic label={t('Prestasi ditolak')} value={count('rejected')} icon={X} tone="is-neutral" note={t('Perlu diperiksa kembali')} />
      </div>
      <div className="dashboard-experience-stats">
        <DashboardCard className="dashboard-experience is-dark"><span className="dashboard-icon"><UsersRound size={22} strokeWidth={1.6} aria-hidden="true" /></span><div><h2>{t('Pengalaman organisasi')}</h2><p>{t('Kontribusi di luar perkuliahan')}</p></div><p className="dashboard-number">{count('organizations')}</p></DashboardCard>
        <DashboardCard className="dashboard-experience is-lime"><span className="dashboard-icon"><BookOpen size={22} strokeWidth={1.6} aria-hidden="true" /></span><div><h2>{t('Pelatihan & seminar')}</h2><p>{t('Pengembangan keterampilan Anda')}</p></div><p className="dashboard-number">{count('trainings')}</p></DashboardCard>
      </div>
    </div>

    <div className="dashboard-detail-grid">
      <AchievementChart title={t('Prestasi berdasarkan tahun')} description={t('Pencapaian Anda dari tahun ke tahun.')} points={summary.years} available={available} t={t} className="dashboard-wide is-dark" />
      <AchievementChart title={t('Kategori prestasi')} description={t('Sebaran prestasi berdasarkan kategori.')} points={summary.categories} available={available} t={t} horizontal className="dashboard-narrow is-lime" />

      <DashboardCard className="dashboard-wide dashboard-activities">
        <div className="dashboard-section-heading"><div><h2>{t('Aktivitas terbaru')}</h2><p>{t('Catatan terbaru dari perjalanan Anda.')}</p></div><Activity size={20} strokeWidth={1.6} aria-hidden="true" /></div>
        {summary.activities.length ? <ol className="dashboard-timeline">{summary.activities.map((item, index) => <li key={item.id ?? index}><span className="dashboard-activity-icon">{item.status === 'rejected' ? <X size={16} aria-hidden="true" /> : item.status === 'pending' ? <Clock3 size={16} aria-hidden="true" /> : <Activity size={16} aria-hidden="true" />}</span><div><h3>{item.title}</h3>{item.description && <p>{item.description}</p>}<ActivityDate value={item.createdAt} language={language} /></div></li>)}</ol> : <div className="dashboard-empty"><span className="dashboard-empty-icon"><Activity size={25} strokeWidth={1.5} aria-hidden="true" /></span><h3>{t(available ? 'Belum ada aktivitas' : 'Aktivitas belum tersedia')}</h3><p>{t(available ? 'Aktivitas yang tercatat akan muncul di sini.' : 'Riwayat Anda akan tampil setelah data terhubung.')}</p></div>}
      </DashboardCard>

      <DashboardCard className="dashboard-narrow dashboard-verification">
        <div className="dashboard-section-heading"><div><h2>{t('Status verifikasi')}</h2><p>{t('Ringkasan peninjauan prestasi Anda.')}</p></div><ShieldCheck size={21} strokeWidth={1.6} aria-hidden="true" /></div>
        <div className="dashboard-verification-value"><div><p className="dashboard-number">{available ? `${verifiedPercent}%` : '—'}</p><p>{t('prestasi terverifikasi')}</p></div><span>{available ? `${count('verified')} ${t('dari')} ${count('total')} ${t('prestasi')}` : t('Data belum tersedia')}</span></div>
        <div className="dashboard-status-track" role="img" aria-label={available ? `${verifiedPercent}% ${t('prestasi terverifikasi')}` : t('Status verifikasi belum tersedia')}>{verificationStatuses.map(status => <span key={status.id} style={{ width: `${summary.total ? summary[status.id] / summary.total * 100 : 0}%`, background: status.color }} />)}</div>
        <dl className="dashboard-status-list">{verificationStatuses.map(status => <div key={status.id}><dt><span className="dashboard-status-dot" style={{ background: status.color }} aria-hidden="true" /><span>{t(status.label)}<small>{t(status.description)}</small></span></dt><dd>{count(status.id)}</dd></div>)}</dl>
      </DashboardCard>
    </div>
  </div>;
}
