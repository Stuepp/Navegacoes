"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getTranslations,
  LOCALE_STORAGE_KEY,
  type Locale,
  type TranslationDict,
} from "@/lib/i18n";

export function useLocale() {
  const [locale, setLocaleState] = useState<Locale>("pt-BR");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (saved === "pt-BR" || saved === "en") {
        setLocaleState(saved);
        document.documentElement.lang = saved;
      } else {
        document.documentElement.lang = "pt-BR";
      }
    } catch {
      document.documentElement.lang = "pt-BR";
    }
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
      document.documentElement.lang = next;
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === "pt-BR" ? "en" : "pt-BR");
  }, [locale, setLocale]);

  const t: TranslationDict = getTranslations(locale);

  return {
    locale,
    setLocale,
    toggleLocale,
    t,
  };
}
