import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { translations, TranslationKey } from '@/i18n/translations';

type Language = 'sq' | 'en';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  /** Look up a key from i18n/translations.ts */
  t: (key: TranslationKey) => string;
  /** Inline translation for one-off strings: tx('Shqip', 'English') */
  tx: (sq: string, en: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const readSaved = (): Language => {
  try {
    const saved = localStorage.getItem('rrugo-language') ?? localStorage.getItem('rentkosova-language');
    return saved === 'en' ? 'en' : 'sq';
  } catch {
    return 'sq';
  }
};

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(readSaved);

  useEffect(() => {
    try { localStorage.setItem('rrugo-language', language); } catch { /* private mode */ }
    document.documentElement.lang = language;
  }, [language]);

  const t = useCallback(
    (key: TranslationKey): string => {
      const dict = translations[language] as Record<string, string>;
      return dict[key] || (translations.en as Record<string, string>)[key] || key;
    },
    [language]
  );

  const tx = useCallback((sq: string, en: string) => (language === 'sq' ? sq : en), [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, tx }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within LanguageProvider');
  return context;
}
