import { useRef, useState } from 'react';
import { Eye, EyeOff, KeyRound, Check, CircleAlert, LoaderCircle } from 'lucide-react';
import { api } from '../../services/api.js';
import { emptyPassword, validatePasswordChange } from '../../utils/studentSettings.js';

export default function PasswordSettings({ t }) {
  const [values, setValues] = useState(emptyPassword);
  const [errors, setErrors] = useState({});
  const [visible, setVisible] = useState({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const formRef = useRef(null);

  function focusError(fields) {
    const key = Object.keys(emptyPassword).find(name => fields[name]);
    if (key) formRef.current?.elements.namedItem(key)?.focus();
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const fields = validatePasswordChange(values);
    setErrors(fields);
    setNotice(null);
    if (Object.keys(fields).length) { focusError(fields); return; }
    setBusy(true);
    try {
      await api('student/settings/password', values, 'PUT');
      setValues({ ...emptyPassword });
      setVisible({});
      setNotice({ key: 'passwordSaved' });
    } catch (error) {
      const fields = error.fields || {};
      setErrors(fields);
      focusError(fields);
      setNotice({ key: Object.keys(fields).length ? 'validationError' : error.message === 'passwordRateLimit' ? 'passwordRateLimit' : 'actionError', error: true });
    } finally { setBusy(false); }
  }

  return <form ref={formRef} className="settings-password-form" onSubmit={submit} noValidate aria-busy={busy}>
    <h3><KeyRound size={17} aria-hidden="true" />{t('changePassword')}</h3>
    <p id="settings-password-help" className="settings-help">{t('passwordHelp')}</p>
    <div className="settings-password-grid">{Object.keys(emptyPassword).map(name => <div className={`settings-field ${name === 'currentPassword' ? 'settings-field-full' : ''}`} key={name}>
      <label htmlFor={`settings-${name}`}>{t(name)}</label>
      <div className="settings-password-input"><input id={`settings-${name}`} name={name} type={visible[name] ? 'text' : 'password'} value={values[name]} autoComplete={name === 'currentPassword' ? 'current-password' : 'new-password'} required disabled={busy}
        aria-invalid={!!errors[name]} aria-describedby={`${name === 'newPassword' ? 'settings-password-help ' : ''}${errors[name] ? `settings-error-${name}` : ''}`.trim() || undefined}
        onChange={event => setValues(current => ({ ...current, [name]: event.target.value }))} />
        <button type="button" className="settings-eye" onClick={() => setVisible(current => ({ ...current, [name]: !current[name] }))} aria-label={`${t(visible[name] ? 'hidePassword' : 'showPassword')}: ${t(name)}`} aria-pressed={!!visible[name]}>{visible[name] ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
      {errors[name] && <p className="settings-field-error" id={`settings-error-${name}`}>{t(errors[name])}</p>}
    </div>)}</div>
    <div className="settings-password-footer"><p className="settings-help">{t('sessionNote')}</p><button type="submit" className="settings-button settings-button-dark" disabled={busy}>{busy && <LoaderCircle size={16} className="settings-spinner" />}{t(busy ? 'saving' : 'savePassword')}</button></div>
    {notice && <p className="settings-alert" role={notice.error ? 'alert' : 'status'}>{notice.error ? <CircleAlert size={18} aria-hidden="true" /> : <Check size={18} aria-hidden="true" />}{t(notice.key)}</p>}
  </form>;
}
