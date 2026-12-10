import { ChartNoAxesColumnIncreasing, ChartNoAxesCombined } from 'lucide-react';
import DashboardCard from './DashboardCard.jsx';

export default function AchievementChart({ title, description, points, available, horizontal = false, className = '', t = text => text }) {
  const max = Math.max(1, ...points.map(point => point.value));
  const total = points.reduce((sum, point) => sum + point.value, 0);
  return <DashboardCard className={`dashboard-chart ${className}`} aria-label={title}>
    <div className="dashboard-section-heading"><div><h2>{title}</h2><p>{description}</p></div><ChartNoAxesCombined size={21} strokeWidth={1.6} aria-hidden="true" /></div>
    {points.length ? <>
      <div className="dashboard-chart-legend"><span aria-hidden="true" />{t('Jumlah prestasi')} <strong>{total}</strong></div>
      {horizontal ? <div className="dashboard-category-chart">{points.map(point => <div key={point.label}><div className="dashboard-category-label"><span>{point.label === 'Tanpa kategori' ? t(point.label) : point.label}</span><strong>{point.value} <small>({Math.round(point.value / total * 100)}%)</small></strong></div><div className="dashboard-category-track"><span style={{ width: `${point.value / max * 100}%` }} /></div></div>)}</div> : <div className="dashboard-year-chart"><div className="dashboard-chart-guides" aria-hidden="true">{[max, Math.floor(max / 2), 0].map((value, index) => <div key={index}><span>{value}</span><i /></div>)}</div><div className="dashboard-chart-bars">{points.map(point => <div key={point.label} className="dashboard-bar-column"><div className="dashboard-bar-space"><div className="dashboard-bar" style={{ height: `${point.value / max * 100}%` }}><span>{point.value}</span></div></div><span className="dashboard-bar-label">{point.label}</span></div>)}</div></div>}
      <table className="sr-only"><caption>{title}</caption><thead><tr><th scope="col">{t(horizontal ? 'Kategori' : 'Tahun')}</th><th scope="col">{t('Jumlah prestasi')}</th></tr></thead><tbody>{points.map(point => <tr key={point.label}><td>{point.label === 'Tanpa kategori' ? t(point.label) : point.label}</td><td>{point.value}</td></tr>)}</tbody></table>
    </> : <div className="dashboard-chart-empty"><div className="dashboard-empty-guides" aria-hidden="true"><i /><i /><i /><i /></div><div className="dashboard-empty"><span className="dashboard-empty-icon"><ChartNoAxesColumnIncreasing size={26} strokeWidth={1.5} aria-hidden="true" /></span><h3>{t(available ? 'Belum ada prestasi' : 'Grafik belum tersedia')}</h3><p>{t(available ? 'Prestasi yang tercatat akan membentuk grafik Anda.' : 'Grafik akan tampil setelah data prestasi terhubung.')}</p></div></div>}
  </DashboardCard>;
}
