import { reportCategory, reportStatus } from '../../utils/adminReportLanguage.js';

export default function ReportTable({ items, text, language }) {
  return <div className="report-table-scroll" tabIndex={0} role="region" aria-label={text.report}><table className="report-table"><caption className="sr-only">{text.report}</caption><thead><tr>{[text.student, text.nim, text.program, text.category, text.achievement, text.year, text.status].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{items.map(item => <tr key={item.id}><td><strong>{item.studentName}</strong></td><td className="report-nim">{item.nim}</td><td>{item.program || text.unknown}</td><td>{reportCategory(item.category, language)}</td><td>{item.name}</td><td>{item.year}</td><td><span className={`report-status ${item.status === 'Verified' ? 'verified' : ''}`}><i />{reportStatus(item.status, text)}</span></td></tr>)}</tbody></table></div>;
}
