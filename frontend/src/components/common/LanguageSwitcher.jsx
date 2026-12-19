import { translate } from '../../utils/i18n.js';
import { Languages } from 'lucide-react';
import './LanguageSwitcher.css';

export default function LanguageSwitcher({ language, onToggle, ariaLabel, disabled = false }) {
  const label = ariaLabel || translate(language, language === 'id' ? 'Ubah bahasa ke Inggris' : 'Ubah bahasa ke Indonesia');
  return (
    <button type="button" className="language-switcher" onClick={onToggle} disabled={disabled} aria-label={label} aria-pressed={language === 'en'}>
      <Languages size={18} aria-hidden="true" />
      <span lang="id" className={language === 'id' ? 'is-active' : ''}>ID</span>
      <span aria-hidden="true">/</span>
      <span lang="en" className={language === 'en' ? 'is-active' : ''}>EN</span>
    </button>
  );
}
