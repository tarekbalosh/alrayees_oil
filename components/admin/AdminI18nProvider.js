'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'adm_lang';
const LEGACY_LOGIN_KEY = 'adm_login_lang';

const AdminI18nContext = createContext({
  lang: 'en',
  dir: 'ltr',
  isRtl: false,
  setLang: () => {},
  toggleLang: () => {},
  L: (en) => en,
});

export function AdminI18nProvider({ children }) {
  const [lang, setLangState] = useState('en');

  useEffect(() => {
    try {
      const saved =
        window.localStorage.getItem(STORAGE_KEY) ||
        window.localStorage.getItem(LEGACY_LOGIN_KEY);
      if (saved === 'ar' || saved === 'en') {
        setLangState(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setLang = useCallback((next) => {
    const normalized = next === 'ar' ? 'ar' : 'en';
    setLangState(normalized);
    try {
      window.localStorage.setItem(STORAGE_KEY, normalized);
      window.localStorage.setItem(LEGACY_LOGIN_KEY, normalized);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next = prev === 'ar' ? 'en' : 'ar';
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
        window.localStorage.setItem(LEGACY_LOGIN_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const isRtl = lang === 'ar';
  const dir = isRtl ? 'rtl' : 'ltr';

  const L = useCallback((en, ar) => (lang === 'ar' ? ar : en), [lang]);

  const value = useMemo(
    () => ({ lang, dir, isRtl, setLang, toggleLang, L }),
    [lang, dir, isRtl, setLang, toggleLang, L],
  );

  return (
    <AdminI18nContext.Provider value={value}>
      <div
        id="admin-root"
        translate="no"
        className={`notranslate${isRtl ? ' adm-rtl' : ' adm-ltr'}`}
        dir={dir}
        lang={lang}
      >
        {children}
      </div>
    </AdminI18nContext.Provider>
  );
}

export function useAdminI18n() {
  return useContext(AdminI18nContext);
}
