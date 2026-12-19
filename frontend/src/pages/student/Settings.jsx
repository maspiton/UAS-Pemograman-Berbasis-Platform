import { useEffect, useRef, useState } from 'react';
import { Check, CircleAlert, Languages, LoaderCircle, LockKeyhole, Save, ShieldCheck, UserRound, X } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import LanguageSwitcher from '../../components/common/LanguageSwitcher.jsx';
import { api } from '../../services/api.js';
import { settingsText } from '../../utils/settingsLanguage.js';
import SettingsCard from '../../components/settings/SettingsCard.jsx';
import PasswordSettings from '../../components/settings/PasswordSettings.jsx';
import PreferenceSettings from '../../components/settings/PreferenceSettings.jsx';
import './settings.css';

export default function Settings() {
  const { language, setLanguage, applyAccountPreferences } = useLanguage();
  const t = key => settingsText(language, key);
  const [data, setData] = useState(null);
  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const languageRef = useRef(language);
  const mounted = useRef(false);
  languageRef.current = language;

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    api('student/settings', null, 'GET').then(result => {
      if (!active) return;
      const preferences = { ...result.preferences, language: result.preferences.language || languageRef.current };
      setData({ ...result, preferences });
      setDraft(preferences);
      applyAccountPreferences(result.preferences);
    }).catch(() => { if (active) setLoadError(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);

  const dirty = !!draft && (draft.language !== data.preferences.language || draft.visibility !== data.preferences.visibility);
  function switchLanguage() {
    const next = language === 'id' ? 'en' : 'id';
    setDraft(current => (current ? { ...current, language: next } : current));
    setData(current => (current ? { ...current, preferences: { ...current.preferences, language: next } } : current));
    setLanguage(next);
  }
  useEffect(() => {
    if (!dirty) return;
    const warn = event => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function save(event) {
    event.preventDefault();
    if (busy || !draft || !dirty) return;
    setBusy(true);
    setNotice(null);
    try {
      const { preferences } = await api('student/settings/preferences', draft, 'PUT');
      if (!mounted.current) return;
      setData(current => ({ ...current, preferences }));
      setDraft(preferences);
      applyAccountPreferences(preferences);
      setNotice({ key: 'preferencesSaved' });
    } catch (error) {
      if (mounted.current) setNotice({ key: 'actionError', error: true });
    } finally { if (mounted.current) setBusy(false); }
  }

  function accountValue(key) {
    const value = data.account[key];
    if (!value) return t('notSet');
    if (key !== 'createdAt') return value;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return t('notSet');
    return new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(date);
  }

  return <div className="student-settings" lang={language}>
    <header className="settings-page-header" data-enter><div><h1>{t('title')}</h1><p>{t('intro')}</p></div><LanguageSwitcher language={language} onToggle={switchLanguage} ariaLabel={t('switchLanguage')} /></header>
    {loading ? <div className="settings-load" role="status"><LoaderCircle size={26} className="settings-spinner" />{t('loading')}</div>
      : loadError ? <div className="settings-load" role="alert"><ShieldCheck size={30} /><p>{t('loadError')}</p><button className="settings-button" type="button" onClick={() => setReload(value => value + 1)}>{t('retry')}</button></div>
        : <div className="settings-stack">
          <SettingsCard id="settings-account" title={t('account')} description={t('accountNote')} Icon={UserRound} tone="slate">
            <dl className="settings-account-grid">{['name', 'nim', 'studyProgram', 'email', 'createdAt'].map(key => <div key={key}><dt>{t(key)}</dt><dd>{accountValue(key)}</dd></div>)}</dl>
            <p className="settings-readonly"><LockKeyhole size={14} aria-hidden="true" />{t('readOnly')}</p>
          </SettingsCard>
          <SettingsCard id="settings-security" title={t('security')} description={t('securityNote')} Icon={ShieldCheck} tone="lime"><PasswordSettings t={t} /></SettingsCard>
          <form className="settings-preferences" onSubmit={save} aria-busy={busy}>
            <PreferenceSettings t={t} draft={draft} onChange={setDraft} busy={busy} />
            {notice && <div className="settings-alert" role={notice.error ? 'alert' : 'status'}>{notice.error ? <CircleAlert size={18} aria-hidden="true" /> : <Check size={18} aria-hidden="true" />}<span>{t(notice.key)}</span><button className="settings-eye" type="button" onClick={() => setNotice(null)} aria-label={t('close')}><X size={18} /></button></div>}
            <footer className="settings-save-bar"><div><strong>{t(dirty ? 'unsaved' : 'savedNote')}</strong><p>{t('saveNote')}</p></div><button type="submit" className="settings-button settings-button-lime" disabled={busy || !dirty}>{busy ? <LoaderCircle size={18} className="settings-spinner" aria-hidden="true" /> : <Save size={18} aria-hidden="true" />}{t(busy ? 'saving' : 'save')}</button></footer>
          </form>
        </div>}
  </div>;
}
