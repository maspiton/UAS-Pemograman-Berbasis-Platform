import { useEffect, useRef, useState } from 'react';
import { Camera, Check, ChevronDown, GraduationCap, Languages, LoaderCircle, Pencil, Save, UserRound, X } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { profileText } from '../../utils/profileLanguage.js';
import { api } from '../../services/api.js';
import { emptyProfile, prepareProfilePhoto, validateProfile } from '../../utils/studentProfile.js';
import { FACULTY_PROGRAMS, normalizeFaculty, programsForFaculty } from '../../utils/academicPrograms.js';
import './profile.css';

function ProfileField({ field, label, editing, values, errors, onChange, t, multiline = false, ...props }) {
  const Input = multiline ? 'textarea' : 'input';
  return <div className={`profile-field ${multiline ? 'profile-field-full' : ''}`}>
    {editing ? <><label htmlFor={`profile-${field}`}>{t(label)}</label><Input id={`profile-${field}`} name={field} value={values[field]} onChange={onChange} aria-invalid={!!errors[field]} aria-describedby={errors[field] ? `profile-${field}-error` : undefined} {...props} />{errors[field] && <p id={`profile-${field}-error`} className="profile-error">{t(errors[field])}</p>}</> : <><dt>{t(label)}</dt><dd>{values[field] || t('Belum diisi')}</dd></>}
  </div>;
}

export default function Profile({ user }) {
  const { language, toggleLanguage, t: appText } = useLanguage();
  const t = text => profileText(language, appText(text));
  const [saved, setSaved] = useState(() => ({ ...emptyProfile, name: user?.name || '', nim: user?.nim || '', email: user?.email || '' }));
  const [draft, setDraft] = useState(saved);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [status, setStatus] = useState(null);
  const [errors, setErrors] = useState({});
  const fileRef = useRef(null);
  useEffect(() => {
    let active = true;
    api('student/profile', null, 'GET').then(({ profile }) => {
      if (active) { const normalized = { ...emptyProfile, ...profile, faculty: normalizeFaculty(profile.faculty) }; setSaved(normalized); setDraft(normalized); }
    }).catch(error => { if (active) { setLoadError(true); setStatus({ error: true, message: error.message || 'Profil tidak dapat dimuat. Silakan coba lagi.' }); } }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const values = editing ? draft : saved;
  const initials = (values.name || 'Mahasiswa').split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  function change(event) { setDraft(current => ({ ...current, [event.target.name]: event.target.value, ...(event.target.name === 'faculty' ? { studyProgram: '' } : {}) })); }
  function cancel() { setDraft(saved); setErrors({}); setStatus(null); setEditing(false); }
  async function photo(event) {
    const file = event.target.files?.[0];
    if (!file || photoBusy || saving) return;
    setPhotoBusy(true); setStatus(null);
    try { const result = await prepareProfilePhoto(file); setDraft(current => ({ ...current, photo: result })); }
    catch (error) { setStatus({ error: true, message: error.message || 'Foto tidak dapat diproses. Pilih foto lain.' }); }
    finally { setPhotoBusy(false); event.target.value = ''; }
  }
  async function save(event) {
    event.preventDefault();
    if (photoBusy || saving) return;
    const invalid = validateProfile(draft);
    setErrors(invalid); setStatus(null);
    if (Object.keys(invalid).length) { setStatus({ error: true, message: 'Profil belum disimpan. Periksa kembali kolom yang ditandai.' }); document.getElementById(`profile-${Object.keys(invalid)[0]}`)?.focus(); return; }
    setSaving(true);
    try {
      const result = await api('student/profile', draft, 'PUT');
      const profile = { ...emptyProfile, ...result.profile };
      setSaved(profile); setDraft(profile); setEditing(false);
      setStatus({ error: false, message: result.message || 'Profil berhasil diperbarui.' });
    } catch (error) {
      const fields = error.fields || {};
      setErrors(fields); setStatus({ error: true, message: error.message || 'Profil belum disimpan. Silakan coba lagi.' });
      document.getElementById(`profile-${Object.keys(fields)[0]}`)?.focus();
    }
    finally { setSaving(false); }
  }
  const fieldProps = { editing, values, errors, onChange: change, t };
  const Fields = editing ? 'div' : 'dl';
  return <div className="student-profile" lang={language}>
    <header className="profile-header" data-enter><div><h1>{t('Profil Saya')}</h1><p>{t('Kelola identitas dan informasi akademik Anda.')}</p></div><button type="button" className="profile-language" onClick={toggleLanguage} aria-label={language === 'id' ? 'Ubah bahasa profil ke Inggris' : 'Change profile language to Indonesian'}><Languages size={18} aria-hidden="true" /><span lang="id" className={language === 'id' ? 'is-active' : ''}>ID</span><span aria-hidden="true">/</span><span lang="en" className={language === 'en' ? 'is-active' : ''}>EN</span></button></header>
    {loading && <p className="profile-message" role="status"><LoaderCircle size={17} className="profile-spinner" aria-hidden="true" />{t('Memuat profil Anda...')}</p>}
    {status && <p className={`profile-message ${status.error ? 'profile-message-error' : ''}`} role={status.error ? 'alert' : 'status'}>{status.error ? <X size={17} aria-hidden="true" /> : <Check size={17} aria-hidden="true" />}{t(status.message)}</p>}
    <form onSubmit={save} noValidate aria-busy={saving}>
      <fieldset disabled={loading || saving || photoBusy} className="profile-bento">
        <section className="profile-card profile-identity" aria-labelledby="profile-identity-title">
          <div className="profile-photo">{values.photo ? <img src={values.photo} width="400" height="400" alt={`${t('Foto profil')} ${values.name}`} /> : <span aria-label={t('Inisial nama mahasiswa')}>{initials}</span>}{editing && <button type="button" className="profile-photo-button" aria-label={t('Ubah foto profil')} onClick={() => fileRef.current.click()}><Camera size={18} aria-hidden="true" /></button>}</div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={photo} hidden aria-label={t('Pilih foto profil')} />
          <div className="profile-identity-text"><h2 id="profile-identity-title">{values.name || t('Mahasiswa')}</h2><p>{t('NIM')} {values.nim || t('belum diisi')}</p><span>{values.studyProgram || t('Program studi belum diisi')}</span></div>
          <div className="profile-identity-footer"><GraduationCap size={20} aria-hidden="true" /><span>{values.faculty || t('Fakultas belum diisi')}</span></div>
          {editing && <p className="profile-photo-help">{t('JPG, PNG, atau WebP. Maksimal 5 MB.')} {photoBusy ? t('Memproses foto...') : ''}</p>}
          {editing && values.photo && <button type="button" className="profile-remove-photo" onClick={() => setDraft(current => ({ ...current, photo: '' }))}>{t('Hapus foto profil')}</button>}
        </section>
        <section className="profile-card profile-personal" aria-labelledby="profile-personal-title"><div className="profile-card-heading"><h2 id="profile-personal-title">{t('Informasi pribadi')}</h2><UserRound size={20} aria-hidden="true" /></div><Fields className="profile-fields"><ProfileField {...fieldProps} field="name" label="Nama lengkap" autoComplete="name" maxLength={100} required /><ProfileField {...fieldProps} field="email" label="Email" type="email" autoComplete="email" maxLength={254} required /></Fields></section>
        <section className="profile-card profile-academic" aria-labelledby="profile-academic-title"><div className="profile-card-heading"><h2 id="profile-academic-title">{t('Informasi akademik')}</h2><GraduationCap size={22} aria-hidden="true" /></div><Fields className="profile-fields"><ProfileField {...fieldProps} field="nim" label="NIM" inputMode="numeric" maxLength={25} required />{editing ? <div className="profile-field"><label htmlFor="profile-faculty">{t('Fakultas')}</label><div className="profile-select-control"><select id="profile-faculty" name="faculty" value={draft.faculty} onChange={change} aria-invalid={!!errors.faculty}>{Object.keys(FACULTY_PROGRAMS).map(faculty => <option key={faculty} value={faculty}>{faculty}</option>)}{draft.faculty && !FACULTY_PROGRAMS[draft.faculty] && <option value={draft.faculty}>{draft.faculty}</option>}</select><ChevronDown size={16} aria-hidden="true" /></div>{errors.faculty && <p className="profile-error">{t(errors.faculty)}</p>}</div> : <ProfileField {...fieldProps} field="faculty" label="Fakultas" />}{editing ? <div className="profile-field"><label htmlFor="profile-studyProgram">{t('Program studi')}</label><div className="profile-select-control"><select id="profile-studyProgram" name="studyProgram" value={draft.studyProgram} onChange={change} aria-invalid={!!errors.studyProgram}><option value="">{t('Pilih program studi')}</option>{programsForFaculty(draft.faculty).map(program => <option key={program} value={program}>{program}</option>)}{draft.studyProgram && !programsForFaculty(draft.faculty).includes(draft.studyProgram) && <option value={draft.studyProgram}>{draft.studyProgram}</option>}</select><ChevronDown size={16} aria-hidden="true" /></div>{errors.studyProgram && <p className="profile-error">{t(errors.studyProgram)}</p>}</div> : <ProfileField {...fieldProps} field="studyProgram" label="Program studi" />}</Fields></section>
        <section className="profile-card profile-support" aria-labelledby="profile-support-title"><div className="profile-card-heading"><div><h2 id="profile-support-title">{t('Informasi pendukung')}</h2><p>{t('Kontak dan cerita singkat tentang diri Anda.')}</p></div><Pencil size={19} aria-hidden="true" /></div><Fields className="profile-fields"><ProfileField {...fieldProps} field="phone" label="Nomor telepon" type="tel" autoComplete="tel" maxLength={25} /><ProfileField {...fieldProps} field="address" label="Alamat" autoComplete="street-address" maxLength={300} /><ProfileField {...fieldProps} field="bio" label="Tentang saya" multiline maxLength={500} rows={3} /></Fields></section>
        <div className="profile-actions"><p>{t(editing ? 'Periksa informasi Anda sebelum menyimpan perubahan.' : 'Pastikan informasi profil Anda selalu diperbarui.')}</p><div>{editing ? <><button className="profile-button profile-button-secondary" type="button" onClick={cancel}><X size={17} aria-hidden="true" />{t('Batal')}</button><button className="profile-button profile-button-primary" type="submit"><Save size={17} aria-hidden="true" />{t(saving ? 'Menyimpan...' : 'Simpan Perubahan')}</button></> : <button className="profile-button profile-button-primary" type="button" disabled={loadError} onClick={() => { setDraft(saved); setEditing(true); setStatus(null); }}><Pencil size={17} aria-hidden="true" />{t('Edit Profil')}</button>}</div></div>
      </fieldset>
    </form>
  </div>;
}
