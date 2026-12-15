import { reportCategory } from '../../utils/adminReportLanguage.js';

const colors = ['#1e3a8a', '#fbbf24', '#111827', '#4b5563', '#d1d5db', '#e5e7eb', '#f3f4f6'];

export function CategoryChart({ data, text, language }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (!total) return <p className="report-empty">{text.empty}</p>;
  let offset = 0;
  return <div className="report-donut-layout"><div className="report-donut-wrap">
    <svg viewBox="0 0 120 120" role="img" aria-label={`${text.categoryChart}: ${total}`}>
      {data.map((item, index) => {
        const start = offset; offset += item.value / total * 100;
        return <circle key={item.label} cx="60" cy="60" r="45" fill="none" stroke={colors[index % colors.length]} strokeWidth="15" pathLength="100" strokeDasharray={`${item.value / total * 100} ${100 - item.value / total * 100}`} strokeDashoffset={-start} transform="rotate(-90 60 60)"><title>{reportCategory(item.label, language)}: {item.value}</title></circle>;
      })}
    </svg><div><strong>{total.toLocaleString(language)}</strong><span>{text.total}</span></div></div>
    <ul className="report-legend">{data.map((item, index) => <li key={item.label}><i aria-hidden="true" style={{ background: colors[index % colors.length] }} /><span>{reportCategory(item.label, language)}</span><strong>{item.value.toLocaleString(language)}</strong><small>{Math.round(item.value / total * 100)}%</small></li>)}</ul></div>;
}

export function YearChart({ data, text, language }) {
  if (!data.length) return <p className="report-empty">{text.empty}</p>;
  const max = Math.max(...data.map(item => item.value), 1);
  const ceiling = Math.ceil(max / 4) * 4;
  return <div className="report-year-layout">
    <div className="report-year-axis" aria-hidden="true">{[4, 3, 2, 1, 0].map(step => <span key={step}>{(ceiling * step / 4).toLocaleString(language)}</span>)}</div>
    <div className="report-year-chart" role="list" aria-label={text.yearChart}>{data.map(item => <div role="listitem" className={`report-year-column ${item.value === max ? 'is-highest' : ''}`} key={item.label} aria-label={`${item.label}: ${item.value}`}><div className="report-year-track"><div style={{ height: `${item.value / ceiling * 100}%` }}><strong>{item.value.toLocaleString(language)}</strong></div></div><span>{item.label}</span></div>)}</div>
  </div>;
}

export function ProgramChart({ data, text, language }) {
  if (!data.length) return <p className="report-empty">{text.empty}</p>;
  const max = Math.max(...data.map(item => item.value), 1);
  return <ul className="report-program-bars">{data.map(item => <li key={item.label}><div><span>{item.label || text.unknown}</span><strong>{item.value.toLocaleString(language)}</strong></div><div className="report-program-track" aria-hidden="true"><span style={{ width: `${item.value / max * 100}%` }} /></div></li>)}</ul>;
}
