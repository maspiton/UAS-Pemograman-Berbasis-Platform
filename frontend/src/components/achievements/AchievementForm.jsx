import { useRef, useState } from 'react';
import { ChevronDown, FileText, Upload, X } from 'lucide-react';
import { achievementCategories, achievementLevels, achievementPayload, readAchievementFile, validateAchievement } from '../../utils/studentAchievements.js';

export default function AchievementForm({ initial, onSave, onCancel, busy, t }) {
  const [draft, setDraft] = useState(() => achievementPayload(initial));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [fileBusy, setFileBusy] = useState(false);
  const formRef = useRef(null);
  function change(event) { setDraft(current => ({ ...current, [event.target.name]: event.target.value })); }
  async function files(event, field) {
    const selected = Array.from(event.target.files || []);
    event.target.value = '';
    if (!selected.length) return;
    setMessage(''); setFileBusy(true);
    try {
      if (field === 'photos' && selected.length + draft.photos.length > 3) throw new Error('Maksimal 3 foto dokumentasi.');
      const attachments = await Promise.all(selected.map(file => readAchievementFile(file, field === 'photos')));
      setDraft(current => ({ ...current, [field]: field === 'photos' ? [...current.photos, ...attachments] : attachments[0] }));
    } catch (error) { setMessage(t(error.message)); }
    finally { setFileBusy(false); }
  }
  async function submit(event) {
    event.preventDefault();
    const invalid = validateAchievement(draft);
    setErrors(invalid); setMessage('');
    if (Object.keys(invalid).length) {
      setMessage(t('Periksa kembali kolom yang ditandai.'));
      formRef.current.elements[Object.keys(invalid)[0]]?.focus();
      return;
    }
    try { await onSave(draft); }
    catch (error) {
      setErrors(error.fields || {}); setMessage(error.message || t('Permintaan gagal. Silakan coba lagi.'));
      formRef.current.elements[Object.keys(error.fields || {})[0]]?.focus();
    }
  }
  const field = (name, label, options = {}) => <div className={`achievement-field ${name === 'description' ? 'achievement-full' : ''}`}>
    <label htmlFor={`achievement-${name}`}>{t(label)}{name !== 'description' && ' *'}</label>
    {options.choices ? <div className="achievement-select-control"><select id={`achievement-${name}`} name={name} value={draft[name]} onChange={change} required aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `error-${name}` : undefined}><option value="">{t(options.placeholder)}</option>{options.choices.map(value => <option key={value} value={value}>{t(value)}</option>)}</select><ChevronDown size={16} aria-hidden="true" /></div>
      : name === 'description' ? <textarea id={`achievement-${name}`} name={name} rows={4} maxLength={3000} value={draft[name]} onChange={change} aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `error-${name}` : undefined} />
        : <input id={`achievement-${name}`} name={name} value={draft[name]} onChange={change} required aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `error-${name}` : undefined} {...options} />}
    {errors[name] && <p id={`error-${name}`} className="achievement-error">{t(errors[name])}</p>}
  </div>;
  return <form ref={formRef} onSubmit={submit} noValidate>
    <p className="achievement-form-note">{t('Kolom bertanda * wajib diisi.')}</p>
    <fieldset className="achievement-form-section" disabled={busy || fileBusy}>
      <legend>{t('Informasi prestasi')}</legend>
      <div className="achievement-form-grid">
        {field('name', 'Nama prestasi atau kegiatan', { maxLength: 180 })}
        {field('award', 'Peringkat atau penghargaan', { maxLength: 120 })}
        {field('category', 'Kategori', { choices: achievementCategories, placeholder: 'Pilih kategori' })}
        {field('level', 'Tingkat kompetisi', { choices: achievementLevels, placeholder: 'Pilih tingkat' })}
      </div>
    </fieldset>
    <fieldset className="achievement-form-section" disabled={busy || fileBusy}>
      <legend>{t('Detail kegiatan')}</legend>
      <div className="achievement-form-grid">
        {field('organizer', 'Penyelenggara', { maxLength: 180 })}
        {field('activityDate', 'Tanggal kegiatan', { type: 'date', min: '1900-01-01', max: new Date().toISOString().slice(0, 10) })}
      </div>
    </fieldset>
    <fieldset className="achievement-form-section" disabled={busy || fileBusy}>
      <legend>{t('Deskripsi prestasi')}</legend>
      <div className="achievement-form-grid">
        {field('description', 'Deskripsi prestasi')}
      </div>
    </fieldset>
    <fieldset className="achievement-form-section" disabled={busy || fileBusy}>
      <legend>{t('Dokumen pendukung')}</legend>
      <div className="achievement-form-grid">
        <div className="achievement-field achievement-full"><label htmlFor="achievement-certificate">{t('Dokumen sertifikat atau piagam')}</label><div className="achievement-upload"><Upload size={20} aria-hidden="true" /><input id="achievement-certificate" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={event => files(event, 'certificate')} /><p>{t('PDF, JPG, PNG, atau WebP. Maksimal 2 MB.')}</p></div>
          {draft.certificate && <div className="achievement-file"><FileText size={18} /><span>{draft.certificate.name}</span><button type="button" className="achievement-icon" aria-label={t('Hapus berkas')} onClick={() => setDraft(current => ({ ...current, certificate: null }))}><X size={18} /></button></div>}
          {errors.certificate && <p className="achievement-error">{t(errors.certificate)}</p>}
        </div>
        <div className="achievement-field achievement-full"><label htmlFor="achievement-photos">{t('Foto dokumentasi kegiatan')}</label><div className="achievement-upload"><Upload size={20} aria-hidden="true" /><input id="achievement-photos" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={event => files(event, 'photos')} /><p>{t('Maksimal 3 foto, masing-masing 2 MB. JPG, PNG, atau WebP.')}</p></div>
          <div className="achievement-photo-grid">{draft.photos.map((photo, index) => <div key={`${index}-${photo.name}`} className="achievement-photo"><img src={`data:${photo.type};base64,${photo.data}`} alt={`${t('Foto dokumentasi kegiatan')} ${index + 1}`} /><button type="button" className="achievement-icon" aria-label={`${t('Hapus berkas')} ${index + 1}`} onClick={() => setDraft(current => ({ ...current, photos: current.photos.filter((_, i) => i !== index) }))}><X size={18} /></button></div>)}</div>
          {errors.photos && <p className="achievement-error">{t(errors.photos)}</p>}
        </div>
      </div>
    </fieldset>
    <p className="achievement-form-note">{t('Prestasi baru dan perubahan data akan berstatus Pending untuk diverifikasi kembali.')}</p>
    {message && <p className="achievement-error" role="alert">{t(message)}</p>}
    {fileBusy && <p role="status">{t('Memproses berkas...')}</p>}
    <footer className="achievement-dialog-actions"><button type="button" className="achievement-button" disabled={busy || fileBusy} onClick={onCancel}>{t('Batal')}</button><button type="submit" className="achievement-button achievement-primary" disabled={busy || fileBusy}>{t(busy ? 'Menyimpan...' : 'Simpan Prestasi')}</button></footer>
  </form>;
}
