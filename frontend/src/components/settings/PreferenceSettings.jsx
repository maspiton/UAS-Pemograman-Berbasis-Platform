import { Check, Globe2, Languages, LockKeyhole, SlidersHorizontal } from 'lucide-react';
import SettingsCard from './SettingsCard.jsx';

const languages = [['id', 'Bahasa Indonesia'], ['en', 'English']];

export default function PreferenceSettings({ t, draft, onChange, busy }) {
  const isPublic = draft.visibility === 'public';
  const VisibilityIcon = isPublic ? Globe2 : LockKeyhole;

  function update(key, value) {
    onChange(current => ({ ...current, [key]: value }));
  }

  return (
    <SettingsCard id="settings-preferences" title={t('preferences')} description={t('preferencesNote')} Icon={SlidersHorizontal}>
      <div className="settings-preference-block">
        <div className="settings-subheading"><Languages size={18} aria-hidden="true" /><h3>{t('language')}</h3></div>
        <p className="settings-help">{t('languageNote')}</p>
        <fieldset className="settings-choice-group" disabled={busy}>
          <legend className="settings-sr-only">{t('languageLabel')}</legend>
          <div className="settings-language-choices">
            {languages.map(([value, label]) => (
              <label className={`settings-language-option${draft.language === value ? ' is-selected' : ''}`} key={value}>
                <input type="radio" name="language" value={value} checked={draft.language === value} onChange={() => update('language', value)} />
                <span lang={value}>{label}</span>
                {draft.language === value && <Check size={16} aria-hidden="true" />}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="settings-help settings-preference-hint">{t('languageHelp')}</p>
      </div>
      <div className="settings-preference-block settings-visibility-block">
        <div className="settings-subheading"><Globe2 size={18} aria-hidden="true" /><h3 id="settings-visibility-label">{t('visibility')}</h3></div>
        <p className="settings-help">{t('visibilityNote')}</p>
        <div className="settings-visibility-control">
          <span className="settings-visibility-icon"><VisibilityIcon size={21} aria-hidden="true" /></span>
          <strong>{t(draft.visibility)}</strong>
          <button type="button" role="switch" className="settings-toggle" aria-checked={isPublic} aria-labelledby="settings-visibility-label" aria-describedby="settings-visibility-description" disabled={busy} onClick={() => update('visibility', isPublic ? 'private' : 'public')}><span /></button>
        </div>
        <p id="settings-visibility-description" className="settings-help">{t(`${draft.visibility}Note`)}</p>
      </div>
    </SettingsCard>
  );
}
