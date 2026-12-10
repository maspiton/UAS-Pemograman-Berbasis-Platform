import { useEffect, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { achievementFileBlob, downloadAchievementFile } from '../../utils/studentAchievements.js';

export default function AchievementCertificate({ file, t }) {
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(achievementFileBlob(file));
    setPreview({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!file) return <p className="achievement-form-note">{t('Belum dilampirkan')}</p>;
  const url = preview?.file === file ? preview.url : null;

  return <>
  <div className="achievement-document-heading" title={file.name}><FileText size={20} aria-hidden="true" /><span>{file.name}</span></div>
    {url && (file.type === 'application/pdf'
      ? <object className="achievement-certificate-preview" data={url} type="application/pdf" aria-label={t('Pratinjau sertifikat')}><p>{t('Pratinjau PDF tidak tersedia di browser ini. Unduh dokumen untuk membukanya.')}</p></object>
      : <img className="achievement-certificate-preview" src={url} alt={t('Pratinjau sertifikat')} />)}
    <button type="button" className="achievement-button achievement-download" onClick={() => downloadAchievementFile(file)}><Download size={18} aria-hidden="true" />{t('Unduh dokumen')}</button>
  </>;
}
