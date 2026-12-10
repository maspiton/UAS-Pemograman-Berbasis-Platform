import { createContext, useContext, useState } from 'react';
import { readLanguage, translate } from '../utils/i18n.js';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, updateLanguage] = useState(readLanguage);
  const t = text => translate(language, text);
  function setLanguage(next) {
    if (!['id', 'en'].includes(next)) return;
    updateLanguage(next);
    try {
      localStorage.setItem('portfolio_language', next);
    } catch {
      /* Browser storage may be disabled. */
    }
  }
  function toggleLanguage() { setLanguage(language === 'id' ? 'en' : 'id'); }
  return <LanguageContext.Provider value={{ language, t, toggleLanguage, setLanguage }}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);
