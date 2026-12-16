import React, { createContext, useContext, useState } from 'react';
import { Language } from '../types/os';
import { UI_TEXT } from './translations';

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (typeof UI_TEXT)['pt-BR'];
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('glauco_os_lang');
      if (saved === 'en' || saved === 'pt-BR') return saved;
    } catch {
      // Ignore storage access restrictions
    }
    return 'pt-BR';
  });

  const setLang = (next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem('glauco_os_lang', next);
    } catch {
      // Ignore
    }
    document.documentElement.lang = next;
  };

  const toggleLang = () => {
    setLang(lang === 'pt-BR' ? 'en' : 'pt-BR');
  };

  const t = UI_TEXT[lang] as (typeof UI_TEXT)['pt-BR'];

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
