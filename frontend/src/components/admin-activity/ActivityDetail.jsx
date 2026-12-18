import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { formatActivityTime } from '../../utils/adminActivityDate.js';
import { activityActionLabel, activityActionTone, activityContextLabel } from '../../utils/adminActivityLanguage.js';

const FIELD_NAMES = {
  name: ['Nama prestasi', 'Achievement name'], category: ['Kategori', 'Category'],
  level: ['Tingkat', 'Level'], organizer: ['Penyelenggara', 'Organizer'],
  activity_date: ['Tanggal kegiatan', 'Activity date'], award: ['Penghargaan', 'Award'],
  description: ['Deskripsi', 'Description'], status: ['Status', 'Status'],
  rejection_reason: ['Alasan penolakan', 'Rejection reason'],
  has_certificate: ['Sertifikat tersedia', 'Certificate available'], photo_count: ['Jumlah foto', 'Photo count'],
};

export default function ActivityDetail({ item, copy, language, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    const dialog = ref.current;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  const valueText = value => typeof value === 'boolean'
    ? (value ? (language === 'en' ? 'Yes' : 'Ya') : (language === 'en' ? 'No' : 'Tidak'))
    : String(value ?? '').trim() || '—';
  const fields = Object.keys(FIELD_NAMES).filter(key => {
    const before = item.beforeData?.[key];
    const after = item.afterData?.[key];
    return before !== undefined || after !== undefined;
  });
  return <dialog ref={ref} className="activity-dialog" lang={language} aria-labelledby="activity-detail-title"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <header>
      <div><span className="activity-eyebrow">{copy.record} #{item.id}</span><h2 id="activity-detail-title">{copy.details}</h2></div>
      <button type="button" className="activity-icon-button" aria-label={copy.closeDetail} onClick={onClose}><X size={20} /></button>
    </header>
    <div className="activity-alert" role="status"><span className={`activity-tag activity-tag-${activityActionTone(item.action)}`}>{activityActionLabel(copy, item.action, item.entityName, item)}</span></div>
    <dl className="activity-detail-grid">
      <div><dt>{copy.userCol}</dt><dd>{item.userName || '—'}<small>{copy.roles[item.userRole] || '—'}</small></dd></div>
      <div><dt>{copy.identifier}</dt><dd>{item.userIdentifier || '—'}<small>{copy.userId}: {item.userId || '—'}</small></dd></div>
      <div><dt>{copy.time} (WIB)</dt><dd><time dateTime={item.occurredAt}>{formatActivityTime(item.occurredAt, language, { dateStyle: 'full', timeStyle: 'short' })}</time><small>{item.occurredAt || '—'}</small></dd></div>
      <div><dt>{activityContextLabel(copy, item)}</dt><dd>{item.action === 'login'
        ? (item.userRole === 'admin' ? copy.actionLabels.adminPortal : item.userRole === 'mahasiswa' ? copy.actionLabels.studentPortal : '—')
        : ((item.afterData?.name || item.beforeData?.name || item.entityName) || '—')}<small>{item.action === 'login' || !item.entityId ? '' : `ID ${item.entityId}`}</small></dd></div>
    </dl>
    {fields.length ? <div className="activity-comparison"><table><thead><tr><th>{copy.detail}</th><th>{copy.before}</th><th>{copy.after}</th></tr></thead>
      <tbody>{fields.map(key => <tr key={key} className={item.beforeData?.[key] !== item.afterData?.[key] ? 'is-changed' : ''}>
        <th scope="row">{FIELD_NAMES[key][language === 'en' ? 1 : 0]}</th><td>{valueText(item.beforeData?.[key])}</td><td>{valueText(item.afterData?.[key])}</td>
      </tr>)}</tbody></table></div> : <p className="activity-no-change">{copy.noChange}</p>}
  </dialog>;
}
