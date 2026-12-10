import { useEffect, useRef, useState } from 'react';
import { Check, CircleAlert, Eye, EyeOff, LoaderCircle, LockKeyhole } from 'lucide-react';
import { adminSettingsService } from '../../services/adminSettingsService.js';
import { emptyPassword, validatePasswordChange } from '../../utils/studentSettings.js';

export default function AdminPasswordSettings({ t }) {
  const [values, setValues] = useState({ ...emptyPassword });
  const [errors, setErrors] = useState({});
  const [visible, setVisible] = useState({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const formRef = useRef(null);
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  function focusError(fields) {
    const key = Object.keys(emptyPassword).find(name => fields[name]);
    if (key) formRef.current?.elements.namedItem(key)?.focus();
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const fields = validatePasswordChange(values);
    setErrors(fields); setNotice(null);
    if (Object.keys(fields).length) { focusError(fields); return; }
    setBusy(true);
    try {
      await adminSettingsService.changePassword(values);
      if (!mounted.current) return;
      setValues({ ...emptyPassword }); setVisible({}); setNotice({ key: 'passwordSaved' });
    } catch (error) {
      if (!mounted.current) return;
      const fields = error.fields || {};
      setErrors(fields); focusError(fields);
      setNotice({ key: Object.keys(fields).length ? 'validationError' : error.message === 'passwordRateLimit' ? 'passwordRateLimit' : 'actionError', error: true });
    } finally { if (mounted.current) setBusy(false); }
  }

  return <form ref={formRef} className="as-password-form" onSubmit={submit} noValidate aria-busy={busy}>
    <p className="as-help" id="admin-password-help">{t('passwordHelp')}</p>
    <div className="as-password-fields">{Object.keys(emptyPassword).map(name => <div className="as-field" key={name}>
      <label htmlFor={`admin-${name}`}>{t(name)}</label>
      <div className="as-password-input"><input id={`admin-${name}`} name={name} type={visible[name] ? 'text' : 'password'} value={values[name]} autoComplete={name === 'currentPassword' ? 'current-password' : 'new-password'} required disabled={busy}
        aria-invalid={!!errors[name]} aria-describedby={`admin-password-help${errors[name] ? ` admin-error-${name}` : ''}`}
        onChange={event => setValues(current => ({ ...current, [name]: event.target.value }))} />
        <button type="button" className="as-icon-button" aria-label={`${t(visible[name] ? 'hidePassword' : 'showPassword')}: ${t(name)}`} aria-pressed={!!visible[name]} disabled={busy} onClick={() => setVisible(current => ({ ...current, [name]: !current[name] }))}>{visible[name] ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
      {errors[name] && <p className="as-field-error" id={`admin-error-${name}`}>{t(errors[name])}</p>}
    </div>)}</div>
    <p className="as-help as-session-note"><LockKeyhole size={15} aria-hidden="true" />{t('sessionNote')}</p>
    <button type="submit" className="as-button as-button-dark" disabled={busy}>{busy ? <LoaderCircle size={17} className="as-spinner" /> : <LockKeyhole size={17} aria-hidden="true" />}{t(busy ? 'saving' : 'savePassword')}</button>
    {notice && <p className="as-alert" role={notice.error ? 'alert' : 'status'}>{notice.error ? <CircleAlert size={18} aria-hidden="true" /> : <Check size={18} aria-hidden="true" />}{t(notice.key)}</p>}
  </form>;
}
