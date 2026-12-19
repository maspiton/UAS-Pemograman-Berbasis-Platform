import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronDown } from 'lucide-react';
import { decadeYears } from '../../utils/adminAchievements.js';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import './YearPicker.css';

export default function YearPicker({ value = '', onChange, allLabel = 'Semua tahun', ariaLabel = 'Tahun', id, className = '' }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [decade, setDecade] = useState(() => Math.floor((Number(value) || new Date().getFullYear()) / 10) * 10);
  const ref = useRef(null);
  const currentYear = String(new Date().getFullYear());

  useEffect(() => {
    if (!open) return undefined;
    const outside = event => { if (!ref.current?.contains(event.target)) setOpen(false); };
    const escape = event => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);

  const toggle = () => {
    setOpen(next => !next);
    setDecade(Math.floor((Number(value) || new Date().getFullYear()) / 10) * 10);
  };
  const choose = next => { onChange(next); setOpen(false); };
  return <div className={`year-picker ${className}`} ref={ref}>
    <button id={id} type="button" className={`year-picker-trigger${open ? ' is-open' : ''}`} aria-label={ariaLabel} aria-expanded={open} onClick={toggle}>
      <CalendarDays size={16} aria-hidden="true" /><span>{value || allLabel}</span><ChevronDown size={16} aria-hidden="true" />
    </button>
    {open && <div className="year-picker-popover" role="dialog" aria-label={ariaLabel}>
      <div className="year-picker-heading"><button type="button" aria-label={t('Dekade sebelumnya')} disabled={decade <= 1900} onClick={() => setDecade(current => Math.max(1900, current - 10))}>‹</button><strong>{decade}–{decade + 9}</strong><button type="button" aria-label={t('Dekade berikutnya')} onClick={() => setDecade(current => current + 10)}>›</button></div>
      <div className="year-picker-grid">{decadeYears(decade, new Date().getFullYear()).map(year => <button type="button" key={year} className={`${year === String(value) ? 'is-selected' : ''} ${year === currentYear ? 'is-current' : ''}`} onClick={() => choose(year)}>{year}</button>)}</div>
      <button type="button" className="year-picker-reset" onClick={() => choose('')}>{allLabel}</button>
    </div>}
  </div>;
}
