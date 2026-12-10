import { Award, BadgeCheck, BookOpen, GraduationCap, UsersRound } from 'lucide-react';

const definitions = [
  { key: 'students', icon: UsersRound, tone: 'dark' },
  { key: 'achievements', icon: Award, tone: 'lime' },
  { key: 'verified', icon: BadgeCheck, tone: 'white' },
  { key: 'categories', icon: BookOpen, tone: 'white' },
  { key: 'programs', icon: GraduationCap, tone: 'lime' },
];

export default function ReportSummary({ data, text, language, unavailable }) {
  const values = { students: data.students, ...data.summary, programs: data.programCount };
  const percentage = values.achievements ? Math.round(values.verified / values.achievements * 100) : 0;

  return <div className="report-summary-grid" aria-label={text.overview} aria-busy={unavailable}>
    {definitions.map(({ key, icon: Icon, tone }, index) => <article key={key} className={`report-summary ${tone}`}>
      <div className="report-summary-top"><span className="report-summary-icon"><Icon size={20} aria-hidden="true" /></span><span className="report-card-index" aria-hidden="true">0{index + 1}</span></div>
      <div><p>{text.summary[index]}</p><strong>{unavailable ? '—' : Number(values[key] || 0).toLocaleString(language)}</strong></div>
      {index === 0 && <div className="report-summary-foot"><span>{text.studentScope}</span><GraduationCap size={28} aria-hidden="true" /></div>}
      {key === 'verified' && !unavailable && <div className="report-verification-share"><div><span style={{ width: `${percentage}%` }} /></div><span>{percentage}% {text.verifiedShare}</span></div>}
    </article>)}
  </div>;
}
