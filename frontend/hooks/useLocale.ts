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
      if (saved === "pt-BR" || saved === "en" || saved === "es") {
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
    const order: Locale[] = ["pt-BR", "en", "es"];
    const next = order[(order.indexOf(locale) + 1) % order.length];
    setLocale(next);
  }, [locale, setLocale]);

  const t: TranslationDict = getTranslations(locale);

  return {
    locale,
    setLocale,
    toggleLocale,
    t,
  };
}
