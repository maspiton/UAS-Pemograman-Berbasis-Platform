import { Eye, Pencil, Trash2 } from 'lucide-react';
import { achievementStatusLabel, formatAchievementDate } from '../../utils/studentAchievements.js';
import { AchievementStatus } from './AchievementDetail.jsx';

const columns = ['Prestasi', 'Kategori', 'Tingkat kompetisi', 'Penyelenggara', 'Tanggal kegiatan', 'Penghargaan', 'Status', 'Aksi'];
const actions = [
  { mode: 'detail', label: 'Lihat detail', Icon: Eye },
  { mode: 'form', label: 'Edit prestasi', Icon: Pencil },
  { mode: 'delete', label: 'Hapus prestasi', Icon: Trash2 },
];

export default function AchievementTable({ items, language, opening, onOpen, t }) {
  return (
    <div className="achievement-table-wrap">
      <table className="achievement-table" aria-label={t('Daftar prestasi')}>
        <thead><tr>{columns.map(label => <th scope="col" key={label}>{t(label)}</th>)}</tr></thead>
        <tbody>{items.map(item => (
          <tr key={item.id}>
            <td data-label={t('Prestasi')}><strong>{item.name}</strong></td>
            <td data-label={t('Kategori')}>{t(item.category)}</td>
            <td data-label={t('Tingkat kompetisi')}>{t(item.level)}</td>
            <td data-label={t('Penyelenggara')}>{item.organizer}</td>
            <td data-label={t('Tanggal kegiatan')}><time dateTime={item.activityDate}>{formatAchievementDate(item.activityDate, language)}</time></td>
            <td data-label={t('Penghargaan')}>{item.award}</td>
            <td data-label={t('Status')}><AchievementStatus value={item.status} label={t(achievementStatusLabel(item.status))} /></td>
            <td data-label={t('Aksi')}>
              <div className="achievement-row-actions">{actions.map(({ mode, label, Icon }) => (
                <button type="button" className="achievement-icon" key={mode}
                  aria-label={`${t(label)}: ${item.name}`} title={t(label)}
                  disabled={opening !== null && opening !== item.id} onClick={() => onOpen(item, mode)}>
                  <Icon size={17} aria-hidden="true" />
                </button>
              ))}</div>
            </td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
