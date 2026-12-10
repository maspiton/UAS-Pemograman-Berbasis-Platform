import { useEffect, useRef, useState } from 'react';
import { Bell, Check, CircleAlert, Languages, LoaderCircle, LockKeyhole, Monitor, RotateCcw, Save, Settings2, ShieldCheck, UserRound, X } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import AdminSettingsCard from '../../components/admin-settings/AdminSettingsCard.jsx';
import AdminPasswordSettings from '../../components/admin-settings/AdminPasswordSettings.jsx';
import { adminSettingsService } from '../../services/adminSettingsService.js';
import { adminSettingsText } from '../../utils/adminSettingsLanguage.js';
import { accountInitials, adminPreferencesChanged, defaultAdminPreferences } from '../../utils/adminSettings.js';
import { version } from '../../../package.json';
import './admin-settings.css';

function PreferenceToggle({ name, value, onChange, disabled, t, Icon }) {
  return <div className="as-system-row"><span className="as-system-icon"><Icon size={19} aria-hidden="true" /></span><div><label id={`admin-${name}-label`} htmlFor={`admin-${name}`}>{t(name)}</label><p id={`admin-${name}-help`}>{t(`${name}Note`)}</p></div><button id={`admin-${name}`} type="button" role="switch" className="as-toggle" aria-checked={value} aria-labelledby={`admin-${name}-label`} aria-describedby={`admin-${name}-help`} disabled={disabled} onClick={() => onChange(name, !value)}><span /></button></div>;
}

export default function AdminSettings() {
  const { language, setLanguage } = useLanguage();
  const t = key => adminSettingsText(language, key);
  const [data, setData] = useState(null);
  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    let active = true;
    setLoading(true); setFailed(false);
    adminSettingsService.get().then(result => {
      if (!active) return;
      setData(result); setDraft(result.preferences); setLanguage(result.preferences.language);
    }).catch(() => { if (active) setFailed(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
    // Loading is independent of language previews and preference edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload]);

  const dirty = adminPreferencesChanged(data?.preferences, draft);
  useEffect(() => {
    if (!dirty) return;
    const warn = event => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function update(name, value) {
    setDraft(current => ({ ...current, [name]: value })); setNotice(null);
    if (name === 'language') setLanguage(value);
  }

  function reset() {
    setDraft({ ...defaultAdminPreferences }); setLanguage(defaultAdminPreferences.language);
    setNotice({ key: 'resetNote' });
  }

  async function save(event) {
    event.preventDefault();
    if (busy || !dirty) return;
    setBusy(true); setNotice(null);
    try {
      const result = await adminSettingsService.savePreferences(draft);
      if (!mounted.current) return;
      setData(current => ({ ...current, preferences: result.preferences })); setDraft(result.preferences);
      setNotice({ key: 'preferencesSaved' });
    } catch { if (mounted.current) setNotice({ key: 'actionError', error: true }); }
    finally { if (mounted.current) setBusy(false); }
  }

  return <div className={`admin-settings-page${draft?.compactDisplay ? ' as-compact' : ''}`} lang={language}>
    <header className="as-page-header" data-enter><div><span className="as-eyebrow">{t('admin')}</span><h1>{t('title')}</h1><p>{t('intro')}</p></div><button type="button" className="as-button as-language-switch" disabled={loading || failed || busy} onClick={() => update('language', language === 'id' ? 'en' : 'id')} aria-label={t('switchLanguage')}><Languages size={18} aria-hidden="true" /><span className={language === 'id' ? 'active' : ''}>ID</span><span aria-hidden="true">/</span><span className={language === 'en' ? 'active' : ''}>EN</span></button></header>
    {loading ? <div className="as-state" role="status"><LoaderCircle size={26} className="as-spinner" />{t('loading')}</div> : failed ? <div className="as-state as-alert" role="alert"><CircleAlert size={26} /><p>{t('loadError')}</p><button className="as-button" type="button" onClick={() => setReload(value => value + 1)}>{t('retry')}</button></div> : <>
      <div className="as-bento">
        <AdminSettingsCard id="admin-settings-account" title={t('account')} description={t('accountNote')} Icon={UserRound} tone="slate">
          <div className="as-identity"><div className="as-avatar" aria-label={t('avatar')} role="img">{data.account.photo ? <img src={data.account.photo} alt="" /> : accountInitials(data.account.name)}</div><div><strong>{data.account.name || t('notSet')}</strong><span className="as-role"><ShieldCheck size={14} aria-hidden="true" />{t('admin')}</span></div></div>
          <dl className="as-account-details">{['name', 'email', 'username', 'role'].map(key => <div key={key}><dt>{t(key)}</dt><dd>{key === 'role' ? t('admin') : data.account[key] || t('notSet')}</dd></div>)}</dl>
          <p className="as-account-note"><LockKeyhole size={15} aria-hidden="true" />{t('identityNote')}</p>
        </AdminSettingsCard>
        <AdminSettingsCard id="admin-settings-security" title={t('security')} description={t('securityNote')} Icon={ShieldCheck} tone="lime"><AdminPasswordSettings t={t} /></AdminSettingsCard>
        <AdminSettingsCard id="admin-settings-language" title={t('language')} description={t('languageNote')} Icon={Languages}>
          <fieldset className="as-language-options" disabled={busy}><legend>{t('preview')}</legend><div>{[['id', 'Bahasa Indonesia', 'ID'], ['en', 'English', 'EN']].map(([value, label, code]) => <label key={value} className={draft.language === value ? 'selected' : ''}><input type="radio" name="admin-language" value={value} checked={draft.language === value} onChange={() => update('language', value)} /><span className="as-language-code">{code}</span><span lang={value}>{label}</span>{draft.language === value && <Check size={17} aria-hidden="true" />}</label>)}</div></fieldset>
          <p className="as-help as-language-help">{t('languageHelp')}</p>
        </AdminSettingsCard>
        <AdminSettingsCard id="admin-settings-system" title={t('system')} description={t('systemNote')} Icon={Settings2} tone="slate">
          <PreferenceToggle name="notifications" value={draft.notifications} onChange={update} disabled={busy} t={t} Icon={Bell} />
          <PreferenceToggle name="compactDisplay" value={draft.compactDisplay} onChange={update} disabled={busy} t={t} Icon={Monitor} />
          <div className="as-version"><span>{t('version')}</span><strong>v{version}</strong></div><p className="as-help">{t('scope')}</p>
        </AdminSettingsCard>
      </div>
      {notice && <div className="as-alert as-page-alert" role={notice.error ? 'alert' : 'status'}>{notice.error ? <CircleAlert size={19} aria-hidden="true" /> : <Check size={19} aria-hidden="true" />}<span>{t(notice.key)}</span><button type="button" className="as-icon-button" aria-label={t('close')} onClick={() => setNotice(null)}><X size={18} /></button></div>}
      <form className="as-save-bar" onSubmit={save} aria-busy={busy}><div><strong><span className={`as-status-dot${dirty ? ' unsaved' : ''}`} />{t(dirty ? 'unsaved' : 'savedNote')}</strong><p>{t('saveNote')}</p></div><div className="as-save-actions"><button className="as-button" type="button" onClick={reset} disabled={busy}><RotateCcw size={17} aria-hidden="true" />{t('reset')}</button><button className="as-button as-button-lime" type="submit" disabled={busy || !dirty}>{busy ? <LoaderCircle size={17} className="as-spinner" /> : <Save size={17} aria-hidden="true" />}{t(busy ? 'saving' : 'save')}</button></div></form>
    </>}
  </div>;
}
