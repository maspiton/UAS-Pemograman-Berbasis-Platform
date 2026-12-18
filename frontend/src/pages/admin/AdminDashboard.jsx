import { useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import {
  Activity, Award, BadgeCheck, BarChart3, BookOpen, ChartNoAxesCombined,
  CircleAlert, Clock3, FileCheck2, GraduationCap, Languages, LoaderCircle, UsersRound,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { adminText } from '../../utils/adminNavigation.js';
import './admin-dashboard.css';

const emptyDashboard = {
  summary: { students: 0, achievements: 0, verified: 0, pending: 0, rejected: 0 },
  categories: [],
  years: [],
  activities: [],
  pendingSubmissions: [],
};

const summaryCards = [
  { key: 'students', label: 'Total mahasiswa terdaftar', en: 'Registered students', icon: UsersRound, tone: 'dark' },
  { key: 'achievements', label: 'Total seluruh prestasi', en: 'Total achievements', icon: Award, tone: 'lime' },
  { key: 'verified', label: 'Prestasi terverifikasi', en: 'Verified achievements', icon: BadgeCheck, tone: 'dark' },
  { key: 'pending', label: 'Menunggu verifikasi', en: 'Awaiting verification', icon: Clock3, tone: 'lime' },
  { key: 'rejected', label: 'Prestasi ditolak', en: 'Rejected achievements', icon: CircleAlert, tone: 'white' },
];

const CATEGORY_COLORS = {
  Akademik: '#fbbf24',
  'Non-akademik': '#ffffff',
  Kompetisi: '#93c5fd',
  Pelatihan: '#fde68a',
  Penelitian: '#cbd5e1',
  Organisasi: '#60a5fa',
  'Pengabdian masyarakat': '#e5e7eb',
};
const FALLBACK_COLORS = ['#fbbf24', '#ffffff', '#93c5fd', '#fde68a', '#cbd5e1', '#60a5fa', '#e5e7eb'];

function EmptyChart({ message }) {
  return <div className="admin-chart-empty"><div className="admin-empty-chart-grid" aria-hidden="true"><i /><i /><i /><i /></div><div><BarChart3 size={24} aria-hidden="true" /><p>{message}</p></div></div>;
}

function DonutChart({ data, message, language }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (!total) return <EmptyChart message={message} />;
  let current = 0;
  const stops = data.filter(item => item.value > 0).map(item => {
    const start = current;
    current += item.value / total * 360;
    return `${item.color} ${start}deg ${current}deg`;
  }).join(', ');
  const totalValue = total.toLocaleString(language === 'id' ? 'id-ID' : 'en-US');
  return <div className="admin-donut-layout">
    <div className="admin-donut" style={{ background: stops ? `conic-gradient(${stops})` : 'none' }}>
      <div className="admin-donut-center">
        <span className="admin-donut-value">{totalValue}</span>
        <span className="admin-donut-label">{language === 'id' ? 'total' : 'total'}</span>
      </div>
    </div>
    <ul className="admin-legend">{data.map(item => <li key={item.label} className={item.value > 0 ? undefined : 'is-empty'}><span className="admin-legend-dot" style={{ backgroundColor: item.color }} />{item.label}<strong>{item.value}</strong></li>)}</ul>
  </div>;
}

function YearChart({ data, message }) {
  if (!data.length) return <EmptyChart message={message} />;
  const max = Math.max(...data.map(item => item.value), 1);
  return <div className="admin-year-chart"><div className="admin-year-guides" aria-hidden="true"><span>{max}</span><span>{Math.ceil(max / 2)}</span><span>0</span></div><div className="admin-year-bars">{data.map(item => <div className="admin-year-column" key={item.label}><div className="admin-year-bar-wrap"><div className="admin-year-bar" style={{ height: `${item.value / max * 100}%` }}><strong>{item.value}</strong></div></div><span>{item.label}</span></div>)}</div></div>;
}

function SectionHeader({ icon: Icon, title, description }) {
  return <div className="admin-section-heading"><div><h2>{title}</h2><p>{description}</p></div><Icon size={21} strokeWidth={1.8} aria-hidden="true" /></div>;
}

export default function AdminDashboard({ user, data = null, onOpenVerification }) {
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
    api('admin/dashboard', null, 'GET')
      .then(result => { if (active) setRemoteData(result); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user?.id, data, refresh]);
  const text = (id, en) => adminText(language, id, en);
  const source = data ?? remoteData;
  const available = source !== null;
  const dashboard = { ...emptyDashboard, ...source, summary: { ...emptyDashboard.summary, ...source?.summary } };
  const formatDate = value => {
    const date = new Date(value);
    return !value || Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
  };
  const adminName = user?.name?.split(' ')[0] || text('Admin', 'Admin');
  const categoryData = dashboard.categories.map((item, index) => ({ ...item, color: CATEGORY_COLORS[item.label] || FALLBACK_COLORS[index % FALLBACK_COLORS.length] }));
  dashboard.activities = dashboard.activities.map(item => ({ ...item, timeLabel: formatDate(item.createdAt) }));
  dashboard.pendingSubmissions = dashboard.pendingSubmissions.map(item => ({ ...item, submittedAt: formatDate(item.submittedAt) }));
  const unavailableMessage = loading ? text('Memuat data...', 'Loading data...') : text('Data belum tersedia.', 'Data unavailable.');

  return <div className="admin-dashboard">
    <header className="admin-dashboard-header">
      <div><p className="admin-eyebrow">{text('Ringkasan sistem', 'System overview')}</p><h1>{text('Dashboard Admin', 'Admin Dashboard')}</h1><p className="admin-intro">{text(`Selamat datang kembali, ${adminName}. Pantau perkembangan data mahasiswa dan prestasi dalam satu ruang.`, `Welcome back, ${adminName}. Monitor student and achievement data in one place.`)}</p></div>
      <button type="button" onClick={toggleLanguage} className="admin-language-switcher" aria-label={text('Ganti bahasa ke Inggris', 'Switch language to Indonesian')}><Languages size={18} aria-hidden="true" /><span lang="id" className={language === 'id' ? 'is-active' : ''}>ID</span><span aria-hidden="true">/</span><span lang="en" className={language === 'en' ? 'is-active' : ''}>EN</span></button>
    </header>

    {!available && <div className={`admin-dashboard-notice${loading ? ' admin-dashboard-loading' : ''}`} role={error ? 'alert' : 'status'} aria-live={loading ? 'polite' : undefined}>{loading && <LoaderCircle className="admin-dashboard-spinner" size={24} aria-hidden="true" />}<p>{loading ? text('Memuat data dashboard...', 'Loading dashboard data...') : text('Data dashboard belum dapat dimuat.', 'Dashboard data could not be loaded.')}</p>{error && <button type="button" onClick={() => setRefresh(value => value + 1)}>{text('Coba lagi', 'Try again')}</button>}</div>}

    <section className="admin-summary-grid" aria-label={text('Ringkasan data', 'Data summary')}>
      {summaryCards.map(card => { const Icon = card.icon; return <article className={`admin-summary-card ${card.tone}`} key={card.key}><div className="admin-card-icon"><Icon size={20} aria-hidden="true" /></div><div><p>{text(card.label, card.en)}</p><strong>{available ? dashboard.summary[card.key].toLocaleString(language === 'id' ? 'id-ID' : 'en-US') : '—'}</strong></div></article>; })}
    </section>

    <section className="admin-chart-grid" aria-label={text('Visualisasi prestasi', 'Achievement visualizations')}>
      <article className="admin-panel dark-panel"><SectionHeader icon={ChartNoAxesCombined} title={text('Prestasi berdasarkan kategori', 'Achievements by category')} description={text('Distribusi prestasi pada setiap kategori.', 'Achievement distribution by category.')} /><DonutChart data={categoryData} language={language} message={available ? text('Grafik akan tampil setelah data prestasi tersedia.', 'The chart will appear when achievement data is available.') : unavailableMessage} /></article>
      <article className="admin-panel"><SectionHeader icon={BarChart3} title={text('Prestasi berdasarkan tahun', 'Achievements by year')} description={text('Perkembangan jumlah prestasi dari tahun ke tahun.', 'Achievement growth over time.')} /><YearChart data={dashboard.years} message={available ? text('Grafik akan tampil setelah data prestasi tersedia.', 'The chart will appear when achievement data is available.') : unavailableMessage} /></article>
    </section>

    <section className="admin-lower-grid">
      <article className="admin-panel lime-panel"><SectionHeader icon={Activity} title={text('Aktivitas terbaru mahasiswa', 'Latest student activity')} description={text('Riwayat aktivitas terbaru dalam sistem.', 'The latest activity across the system.')} />{dashboard.activities.length ? <ul className="admin-activity-list">{dashboard.activities.map((item, index) => <li key={item.id || index}><span className="admin-activity-icon"><Activity size={16} aria-hidden="true" /></span><div><strong>{item.title}</strong><p>{item.description}</p></div><time dateTime={item.createdAt}>{item.timeLabel}</time></li>)}</ul> : <div className="admin-empty-state"><GraduationCap size={23} aria-hidden="true" /><p>{text('Belum ada aktivitas terbaru.', 'No recent activity yet.')}</p></div>}</article>
      <article className="admin-panel"><div className="admin-section-heading"><div><h2>{text('Pengajuan menunggu verifikasi', 'Submissions awaiting verification')}</h2><p>{text('Periksa pengajuan prestasi terbaru.', 'Review the latest achievement submissions.')} </p></div><FileCheck2 size={21} strokeWidth={1.8} aria-hidden="true" /></div>{dashboard.pendingSubmissions.length ? <ul className="admin-submission-list">{dashboard.pendingSubmissions.map(item => <li key={item.id}><div><strong>{item.achievement}</strong><p>{item.student} · {item.category}</p></div><time>{item.submittedAt}</time><button type="button" onClick={() => onOpenVerification?.(item)}>{text('Lihat detail', 'View details')}</button></li>)}</ul> : <div className="admin-empty-state"><BookOpen size={23} aria-hidden="true" /><p>{text('Tidak ada pengajuan yang menunggu verifikasi.', 'No submissions are awaiting verification.')}</p></div>}<button type="button" className="admin-view-all" onClick={onOpenVerification}>{text('Lihat semua pengajuan', 'View all submissions')}</button></article>
    </section>
  </div>;
}
