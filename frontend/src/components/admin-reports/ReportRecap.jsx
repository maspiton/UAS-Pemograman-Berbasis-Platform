import { useState } from 'react';

export default function ReportRecap({ programs, years, text, language }) {
  const [group, setGroup] = useState('program');
  const rows = group === 'program' ? programs : years;
  const total = rows.reduce((sum, item) => sum + item.value, 0);

  return <>
    <div className="report-recap-controls" role="group" aria-label={text.groupBy}>
      {[['program', text.byProgram], ['year', text.byYear]].map(([value, label]) => <button key={value} type="button" className="report-button" aria-pressed={group === value} onClick={() => setGroup(value)}>{label}</button>)}
    </div>
    {rows.length ? <div className="report-table-scroll" tabIndex={0} role="region" aria-label={text.recap}>
      <table className="report-table report-recap-table">
        <caption className="sr-only">{text.recap}</caption>
        <thead><tr><th scope="col" className="min-w-[10rem]">{group === 'program' ? text.program : text.year}</th><th scope="col" className="min-w-[8rem] whitespace-nowrap">{text.total}</th><th scope="col" className="min-w-[7rem] whitespace-nowrap">{text.share}</th></tr></thead>
        <tbody>{rows.map(item => <tr key={item.label}><th scope="row">{item.label || text.unknown}</th><td>{item.value.toLocaleString(language)}</td><td>{(total ? item.value / total : 0).toLocaleString(language, { style: 'percent', maximumFractionDigits: 1 })}</td></tr>)}</tbody>
        <tfoot><tr><th scope="row">{text.total}</th><td>{total.toLocaleString(language)}</td><td>{total ? '100%' : '0%'}</td></tr></tfoot>
      </table>
    </div> : <p className="report-empty">{text.empty}</p>}
  </>;
}
