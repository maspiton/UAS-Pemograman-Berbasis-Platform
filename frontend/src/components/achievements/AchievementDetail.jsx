import { Award, Trophy } from 'lucide-react';
import { achievementStatusLabel, downloadAchievementFile, formatAchievementDate } from '../../utils/studentAchievements.js';
import AchievementCertificate from './AchievementCertificate.jsx';

export function AchievementStatus({ value, label = value }) {
  return <span className={`achievement-status achievement-status-${value.toLowerCase()}`}><span aria-hidden="true" />{label}</span>;
}

export default function AchievementDetail({ achievement, t, language, onEdit, onClose }) {
  const entries = [
    ['Kategori', t(achievement.category)],
    ['Tingkat kompetisi', t(achievement.level)],
    ['Penyelenggara', achievement.organizer],
    ['Tanggal kegiatan', formatAchievementDate(achievement.activityDate, language, 'long')],
    ['Tahun', achievement.activityDate.slice(0, 4)],
  ];

  return <div className="achievement-detail">
    <div className="achievement-detail-bento">
      <section className="achievement-detail-card achievement-detail-identity">
        <Trophy size={26} aria-hidden="true" />
        <h3>{achievement.name}</h3>
        <AchievementStatus value={achievement.status} label={t(achievementStatusLabel(achievement.status))} />
      </section>
      <section className="achievement-detail-card achievement-detail-award">
        <Award size={26} aria-hidden="true" />
        <h3>{t('Peringkat atau penghargaan')}</h3><p>{achievement.award}</p>
      </section>
      {achievement.status === 'Rejected' && <section className="achievement-rejection achievement-full" role="note"><h3>{t('Alasan penolakan')}</h3><p>{achievement.rejectionReason || t('Alasan penolakan belum tersedia.')}</p></section>}
      <section className="achievement-detail-card achievement-full">
        <h3>{t('Detail kegiatan')}</h3>
        <dl className="achievement-detail-grid">{entries.map(([label, value]) => <div key={label}><dt>{t(label)}</dt><dd>{value}</dd></div>)}</dl>
      </section>
      <section className="achievement-detail-card achievement-full">
        <h3>{t('Deskripsi prestasi')}</h3><p className="achievement-description">{achievement.description || t('Deskripsi belum ditambahkan.')}</p>
      </section>
      <section className="achievement-detail-card achievement-full">
        <h3>{t('Dokumen sertifikat atau piagam')}</h3><AchievementCertificate file={achievement.certificate} t={t} />
      </section>
      <section className="achievement-detail-card achievement-full">
        <h3>{t('Foto dokumentasi kegiatan')}</h3>
        {achievement.photos.length ? <div className="achievement-photo-grid">{achievement.photos.map((photo, index) => <button type="button" key={`${index}-${photo.name}`} className="achievement-photo" aria-label={`${t('Unduh foto')} ${index + 1}`} onClick={() => downloadAchievementFile(photo)}><img src={`data:${photo.type};base64,${photo.data}`} alt={`${t('Foto dokumentasi kegiatan')} ${index + 1}`} /></button>)}</div> : <p className="achievement-form-note">{t('Belum dilampirkan')}</p>}
      </section>
    </div>
    <footer className="achievement-dialog-actions"><button type="button" className="achievement-button" onClick={onClose}>{t('Tutup')}</button><button type="button" className="achievement-button achievement-primary" onClick={onEdit}>{t('Edit Prestasi')}</button></footer>
  </div>;
}
