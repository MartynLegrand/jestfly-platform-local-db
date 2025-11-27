import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations, defaultLocale, t as translate } from './translations';

const LocaleContext = createContext({
  locale: defaultLocale,
  setLocale: () => {},
  t: (key) => key,
  availableLocales: ['en-US', 'pt-BR']
});

export function LocaleProvider({ children, initialLocale }) {
  const [locale, setLocaleState] = useState(() => {
    // Try to get from localStorage
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('jestfly_locale');
      if (saved && translations[saved]) return saved;
    }
    return initialLocale || defaultLocale;
  });

  const setLocale = (newLocale) => {
    if (translations[newLocale]) {
      setLocaleState(newLocale);
      localStorage.setItem('jestfly_locale', newLocale);
    }
  };

  const t = (key) => translate(key, locale);

  return (
    <LocaleContext.Provider value={{ 
      locale, 
      setLocale, 
      t,
      availableLocales: Object.keys(translations)
    }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}

// Language Selector Component
export function LanguageSelector({ className }) {
  const { locale, setLocale, availableLocales } = useLocale();

  const localeLabels = {
    'en-US': 'English',
    'pt-BR': 'Português'
  };

  const localeFlags = {
    'en-US': '🇺🇸',
    'pt-BR': '🇧🇷'
  };

  return (
    <div className={className}>
      <select
        value={locale}
        onChange={(e) => setLocale(e.target.value)}
        className="bg-surface border border-borderSubtle rounded-lg px-3 py-1.5 text-sm text-textPrimary cursor-pointer"
      >
        {availableLocales.map(loc => (
          <option key={loc} value={loc}>
            {localeFlags[loc]} {localeLabels[loc]}
          </option>
        ))}
      </select>
    </div>
  );
}

export default LocaleContext;