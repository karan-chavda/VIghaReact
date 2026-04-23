// ============================================
// context/LanguageContext.jsx — Multi-Language System
// ============================================
// Supports English, Hindi, Gujarati
// Persists selection in localStorage

import React, { createContext, useState, useContext, useEffect, useMemo, useCallback } from 'react';
import en from '../locales/en.json';
import hi from '../locales/hi.json';
import gu from '../locales/gu.json';

const translations = { en, hi, gu };

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(() => {
    const saved = localStorage.getItem('vigha_lang');
    return translations[saved] ? saved : 'en';
  });

  useEffect(() => {
    localStorage.setItem('vigha_lang', lang);
  }, [lang]);

  // Get translation by dot-path: t('auth.email') → "Email Address"
  const t = useCallback((key) => {
    const keys = key.split('.');
    let val = translations[lang];
    for (const k of keys) {
      val = val?.[k];
    }
    return val || key; // fallback to key if not found
  }, [lang]);

  const changeLang = useCallback((code) => {
    if (translations[code]) setLang(code);
  }, []);

  const value = useMemo(() => ({ lang, t, changeLang }), [lang, t, changeLang]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLang = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLang must be used within LanguageProvider');
  return ctx;
};

export default LanguageContext;

