import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { achievementPageNumbers } from '../../utils/studentAchievements.js';

export default function AchievementPagination({ data, onPage, onPageSize, t }) {
  const { page, pages, total, pageSize } = data;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <footer className="achievement-pagination">
      <div className="achievement-page-size">
        <label htmlFor="achievement-page-size">{t('Baris per halaman')}</label>
        <div className="achievement-page-size-control"><select id="achievement-page-size" value={pageSize} onChange={event => onPageSize(Number(event.target.value))}>
          {[8, 16, 24].map(size => <option key={size} value={size}>{size}</option>)}
        </select><ChevronDown size={16} aria-hidden="true" /></div>
        <p role="status">{t('Menampilkan')} {start}–{end} {t('dari')} {total} {t('prestasi')}</p>
      </div>
      <nav aria-label={t('Navigasi halaman prestasi')}>
        <button type="button" className="achievement-icon" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label={t('Sebelumnya')}><ChevronLeft size={18} /></button>
        {achievementPageNumbers(page, pages).map((number, index) => typeof number === 'number'
          ? <button type="button" key={number} className={`achievement-icon ${number === page ? 'achievement-page-current' : ''}`} aria-label={`${t('Halaman')} ${number}`} aria-current={number === page ? 'page' : undefined} onClick={() => onPage(number)}>{number}</button>
          : <span className="achievement-page-gap" key={`gap-${index}`} aria-hidden="true">…</span>)}
        <button type="button" className="achievement-icon" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label={t('Berikutnya')}><ChevronRight size={18} /></button>
      </nav>
    </footer>
  );
}
