export default function ReportRanking({ items, text, language }) {
  if (!items.length) return <p className="report-empty">{text.empty}</p>;

  return <ol className="report-ranking">
    {items.map((item, index) => <li key={item.studentId || item.nim || item.id || `${item.studentName}-${item.program}`}>
      <span className="report-rank shrink-0" aria-label={`${text.rank} ${index + 1}`}>{String(index + 1).padStart(2, '0')}</span>
      <div className="min-w-0 flex-1"><strong className="block truncate">{item.studentName}</strong><span>{text.nim}: {item.nim}</span><small>{item.program || text.unknown}</small></div>
      <div className="report-rank-score shrink-0"><strong aria-label={`${item.verified} ${text.verified}`}>{item.verified.toLocaleString(language)}</strong><span>{text.achievementsUnit}</span></div>
    </li>)}
  </ol>;
}
