import { useEffect, useRef } from 'react';
import { CalendarDays, FileText, Network, UserRound, X } from 'lucide-react';
import { achievementDate } from '../../utils/adminAchievements.js';
import { organizationPeriod } from '../../utils/studentOrganizations.js';
import AdminOrganizationDocument from './AdminOrganizationDocument.jsx';

export default function AdminOrganizationDetail({ item, text, language, onClose }) {
  const dialogRef = useRef(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);

  return (
    <dialog ref={dialogRef} className="ao-dialog" aria-labelledby="ao-detail-title" onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <header className="ao-detail-header">
        <div><p className="ao-muted">{text.detail}</p><h2 id="ao-detail-title">{item.organizationName}</h2></div>
        <button type="button" className="ao-button ao-icon-button" onClick={onClose} aria-label={text.close} autoFocus><X size={20} aria-hidden="true" /></button>
      </header>
      <div className="ao-detail-body">
      <p className="ao-alert" role="status">{text.opened}</p>
      <div className="ao-detail-grid">
        <section className="ao-card ao-student-card">
          <h3><UserRound size={20} aria-hidden="true" />{text.identity}</h3>
          <strong>{item.studentName}</strong>
          <p>{text.nim}: {item.nim}</p>
        </section>
        <section className="ao-card">
          <h3><Network size={20} aria-hidden="true" />{text.information}</h3>
          <dl className="ao-info-grid">
            {[[text.organization, item.organizationName], [text.position, item.position], [text.start, achievementDate(item.startDate, language)], [text.end, item.endDate ? achievementDate(item.endDate, language) : text.present]].map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        </section>
        <section className="ao-card ao-period-card"><h3><CalendarDays size={20} aria-hidden="true" />{text.period}</h3><p>{organizationPeriod(item, language)}</p><span className="ao-status">{item.isActive ? text.activeStatus : text.completedStatus}</span></section>
        <section className="ao-card"><h3><FileText size={20} aria-hidden="true" />{text.description}</h3><p className="ao-full-description">{item.description || text.noDescription}</p></section>
        <section className="ao-card ao-document-card"><h3>{text.documentation}</h3><AdminOrganizationDocument file={item.documentation} text={text} /></section>
      </div>
      </div>
      <footer className="ao-detail-footer"><button type="button" className="ao-button" onClick={onClose}>{text.close}</button></footer>
    </dialog>
  );
}
