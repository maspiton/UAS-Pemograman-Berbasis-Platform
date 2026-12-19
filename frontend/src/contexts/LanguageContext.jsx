import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { readLanguage, translate } from '../utils/i18n.js';
import { useAuthContext } from './AuthContext.jsx';
import { api } from '../services/api.js';

const LanguageContext = createContext(null);
const isLanguage = value => value === 'id' || value === 'en';
const isVisibility = value => value === 'public' || value === 'private';

function saveLanguage(value) {
  try {
    localStorage.setItem('portfolio_language', value);
  } catch {
    /* Browser storage may be disabled. */
  }
}

export function LanguageProvider({ children }) {
  const auth = useAuthContext();
  const user = auth?.user;
  const userRef = useRef(user);
  userRef.current = user;

  const [language, updateLanguage] = useState(readLanguage);
  const accountRef = useRef({ userId: null, language: null, visibility: null });
  const syncSeq = useRef(0);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const applyLocalLanguage = useCallback(next => {
    if (!isLanguage(next)) return;
    updateLanguage(next);
    saveLanguage(next);
  }, []);

  // Apply account preferences without writing them back to the backend.
  const applyAccountPreferences = useCallback(preferences => {
    if (!preferences) return;
    if (isLanguage(preferences.language)) {
      accountRef.current.language = preferences.language;
      applyLocalLanguage(preferences.language);
    }
    if (isVisibility(preferences.visibility)) {
      accountRef.current.visibility = preferences.visibility;
    }
  }, [applyLocalLanguage]);

  // Persist a language chosen through the switcher. Failures are intentionally silent:
  // the local preference remains usable and a later settings save can reconcile the account.
  const persistLanguage = useCallback(async next => {
    const currentUser = userRef.current;
    if (!currentUser?.id || !isLanguage(next)) return;
    const isAdmin = currentUser.role === 'admin';
    let visibility = accountRef.current.visibility;
    if (!isAdmin && !visibility) {
      try {
        const result = await api('student/settings', null, 'GET');
        if (!mounted.current) return;
        visibility = result?.preferences?.visibility;
        if (isVisibility(visibility)) accountRef.current.visibility = visibility;
      } catch {
        return;
      }
    }
    const sequence = ++syncSeq.current;
    try {
      const body = isAdmin ? { language: next } : { language: next, visibility: visibility || 'private' };
      const result = await api(isAdmin ? 'admin/settings/preferences' : 'student/settings/preferences', body, 'PUT');
      if (!mounted.current || sequence !== syncSeq.current) return;
      accountRef.current.language = next;
      if (!isAdmin && isVisibility(result?.preferences?.visibility)) {
        accountRef.current.visibility = result.preferences.visibility;
      }
    } catch {
      /* Keep the local preference; a later successful save will reconcile the account. */
    }
  }, []);

  const setLanguage = useCallback((next, options = {}) => {
    if (!isLanguage(next)) return;
    applyLocalLanguage(next);
    if (options.persist !== false) persistLanguage(next);
  }, [applyLocalLanguage, persistLanguage]);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === 'id' ? 'en' : 'id');
  }, [language, setLanguage]);

  // Apply the account language once the session is known (login or restored session).
  useEffect(() => {
    if (!user?.id) {
      accountRef.current = { userId: null, language: null, visibility: null };
      syncSeq.current += 1;
      return undefined;
    }
    let active = true;
    const isAdmin = user.role === 'admin';
    accountRef.current.userId = user.id;
    api(isAdmin ? 'admin/settings' : 'student/settings', null, 'GET')
      .then(result => { if (active) applyAccountPreferences(result?.preferences); })
      .catch(() => { /* Keep the locally stored language when the account cannot be loaded. */ });
    return () => { active = false; };
  }, [user?.id, user?.role, applyAccountPreferences]);

  const contextValue = {
    language,
    t: text => translate(language, text),
    toggleLanguage,
    setLanguage,
    applyAccountPreferences,
  };

  return <LanguageContext.Provider value={contextValue}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);
