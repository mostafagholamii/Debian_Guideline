import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  SUPPORTED_LANGUAGES,
  TRANSLATIONS,
  type LangCode,
  type LanguageMeta,
  type TranslationKey,
  type TranslationStrings,
} from './translations';

const LANG_KEY = 'dfg_lang';
const CUSTOM_PACK_KEY = 'dfg_custom_translations';

interface I18nContextValue {
  lang: LangCode;
  meta: LanguageMeta;
  setLang: (code: LangCode) => void;
  t: (key: TranslationKey) => string;
  customOverrides: Partial<TranslationStrings> | null;
  importCustomPack: (rawJson: string) => { ok: boolean; error?: string; count?: number };
  clearCustomPack: () => void;
  exportCurrentPack: () => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function readInitialLang(): LangCode {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved)) {
      return saved as LangCode;
    }
  } catch {
    // ignore storage errors
  }
  return 'en';
}

function readInitialCustom(): Partial<TranslationStrings> | null {
  try {
    const raw = localStorage.getItem(CUSTOM_PACK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Partial<TranslationStrings>;
    }
  } catch {
    // ignore
  }
  return null;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LangCode>(readInitialLang);
  const [customOverrides, setCustomOverrides] = useState<Partial<TranslationStrings> | null>(
    readInitialCustom
  );

  const meta = useMemo(
    () => SUPPORTED_LANGUAGES.find((l) => l.code === lang) ?? SUPPORTED_LANGUAGES[0],
    [lang]
  );

  useEffect(() => {
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = meta.code;
      document.documentElement.dir = meta.dir;
    }
  }, [lang, meta]);

  useEffect(() => {
    try {
      if (customOverrides) {
        localStorage.setItem(CUSTOM_PACK_KEY, JSON.stringify(customOverrides));
      } else {
        localStorage.removeItem(CUSTOM_PACK_KEY);
      }
    } catch {
      // ignore
    }
  }, [customOverrides]);

  const setLang = useCallback((code: LangCode) => {
    setLangState(code);
  }, []);

  const t = useCallback(
    (key: TranslationKey): string => {
      if (customOverrides && typeof customOverrides[key] === 'string' && customOverrides[key]!.trim()) {
        return customOverrides[key]!;
      }
      return TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.en[key];
    },
    [lang, customOverrides]
  );

  const importCustomPack = useCallback((rawJson: string) => {
    try {
      const parsed = JSON.parse(rawJson);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false, error: 'JSON must be a key-value object.' };
      }
      const allowedKeys = new Set<string>(Object.keys(TRANSLATIONS.en));
      const clean: Partial<TranslationStrings> = {};
      let count = 0;
      for (const [k, v] of Object.entries(parsed)) {
        if (allowedKeys.has(k) && typeof v === 'string') {
          clean[k as TranslationKey] = v;
          count++;
        }
      }
      if (count === 0) {
        return { ok: false, error: 'No matching translation keys found.' };
      }
      setCustomOverrides(clean);
      return { ok: true, count };
    } catch {
      return { ok: false, error: 'Invalid JSON syntax.' };
    }
  }, []);

  const clearCustomPack = useCallback(() => {
    setCustomOverrides(null);
  }, []);

  const exportCurrentPack = useCallback(() => {
    const merged: TranslationStrings = {
      ...TRANSLATIONS.en,
      ...TRANSLATIONS[lang],
      ...(customOverrides ?? {}),
    };
    return JSON.stringify(merged, null, 2);
  }, [lang, customOverrides]);

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      meta,
      setLang,
      t,
      customOverrides,
      importCustomPack,
      clearCustomPack,
      exportCurrentPack,
    }),
    [lang, meta, setLang, t, customOverrides, importCustomPack, clearCustomPack, exportCurrentPack]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used inside I18nProvider');
  }
  return ctx;
}
