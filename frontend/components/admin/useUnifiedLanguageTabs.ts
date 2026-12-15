"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { SUPPORTED_LOCALES, type TranslatableLike } from "@/lib/localizeEntity";
import {
  buildMultilingualPayload,
  createEmptyValuesByLocale,
  getFilledLocales,
  getMissingLocales,
  initMultilingualValues,
  type ValuesByLocale,
} from "@/lib/multilingualForm";

interface UseUnifiedLanguageTabsOptions {
  fields: readonly string[];
  requiredFields: readonly string[];
}

export function useUnifiedLanguageTabs({
  fields,
  requiredFields,
}: UseUnifiedLanguageTabsOptions) {
  const [activeLocale, setActiveLocale] = useState<Locale>("pt-BR");
  const [valuesByLocale, setValuesByLocale] = useState<ValuesByLocale>(() =>
    createEmptyValuesByLocale(fields)
  );
  const [highlightAttention, setHighlightAttention] = useState(false);
  const [showIncompleteModal, setShowIncompleteModal] = useState(false);

  const languageBarRef = useRef<HTMLDivElement | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const resetFromEntity = useCallback(
    <T extends TranslatableLike>(entity: T | null | undefined, defaultLocale: Locale = "pt-BR") => {
      setValuesByLocale(initMultilingualValues(entity, fields, defaultLocale));
      const initialLocale =
        entity?.source_locale && SUPPORTED_LOCALES.includes(entity.source_locale as Locale)
          ? (entity.source_locale as Locale)
          : defaultLocale;
      setActiveLocale(initialLocale);
      setHighlightAttention(false);
      setShowIncompleteModal(false);
    },
    [fields]
  );

  const updateField = useCallback(
    (field: string, value: string) => {
      setValuesByLocale((prev) => ({
        ...prev,
        [activeLocale]: {
          ...prev[activeLocale],
          [field]: value,
        },
      }));
    },
    [activeLocale]
  );

  const triggerAttentionHighlight = useCallback(() => {
    setShowIncompleteModal(false);
    languageBarRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightAttention(true);
    if (highlightTimerRef.current) {
      clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = setTimeout(() => {
      setHighlightAttention(false);
    }, 3500);
  }, []);

  const missingLocales = useMemo(
    () => getMissingLocales(valuesByLocale, requiredFields),
    [valuesByLocale, requiredFields]
  );

  const filledLocales = useMemo(
    () => getFilledLocales(valuesByLocale, requiredFields),
    [valuesByLocale, requiredFields]
  );

  const buildPayload = useCallback(
    () => buildMultilingualPayload(valuesByLocale, fields, activeLocale, requiredFields),
    [valuesByLocale, fields, activeLocale, requiredFields]
  );

  return {
    activeLocale,
    setActiveLocale,
    activeValues: valuesByLocale[activeLocale] ?? {},
    valuesByLocale,
    highlightAttention,
    showIncompleteModal,
    setShowIncompleteModal,
    languageBarRef,
    resetFromEntity,
    updateField,
    triggerAttentionHighlight,
    missingLocales,
    filledLocales,
    buildPayload,
  };
}
