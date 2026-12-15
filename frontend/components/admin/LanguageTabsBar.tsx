"use client";

import React from "react";
import type { Locale } from "@/lib/i18n";
import { SUPPORTED_LOCALES } from "@/lib/localizeEntity";
import {
  hasAnyLocaleContent,
  isLocaleComplete,
  type ValuesByLocale,
} from "@/lib/multilingualForm";

interface LanguageTabsBarProps {
  activeLocale: Locale;
  onSelectLocale: (locale: Locale) => void;
  valuesByLocale: ValuesByLocale;
  requiredFields: readonly string[];
  allFields?: readonly string[];
  highlightAttention?: boolean;
  containerRef?: React.RefObject<HTMLDivElement | null>;
}

const SHORT_LABELS: Record<Locale, string> = {
  "pt-BR": "PT-BR",
  en: "EN",
  es: "ES",
};

export default function LanguageTabsBar({
  activeLocale,
  onSelectLocale,
  valuesByLocale,
  requiredFields,
  allFields,
  highlightAttention = false,
  containerRef,
}: LanguageTabsBarProps) {
  const fieldsToCheck = allFields ?? requiredFields;

  return (
    <div
      ref={containerRef}
      className={`rounded-xl border p-3 transition-all duration-300 ${
        highlightAttention
          ? "animate-bounce border-amber-400 bg-amber-500/15 ring-2 ring-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.75)]"
          : "border-slate-700/80 bg-slate-900/70"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
          <span aria-hidden="true">🌐</span>
          <span>Idioma de Edição (PT-BR / EN / ES)</span>
        </div>

        <div className="flex items-center gap-1.5" role="tablist" aria-label="Idioma de Edição">
          {SUPPORTED_LOCALES.map((loc) => {
            const complete = isLocaleComplete(valuesByLocale[loc], requiredFields);
            const partial = !complete && hasAnyLocaleContent(valuesByLocale[loc], fieldsToCheck);
            const isActive = activeLocale === loc;

            const dotClass = complete
              ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]"
              : partial
                ? "bg-amber-400"
                : "bg-slate-500";

            const statusTitle = complete
              ? "Campos principais preenchidos"
              : partial
                ? "Preenchimento parcial"
                : "Ainda não preenchido";

            return (
              <button
                key={loc}
                type="button"
                role="tab"
                aria-selected={isActive}
                title={statusTitle}
                onClick={() => onSelectLocale(loc)}
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? "border-amber-500/70 bg-amber-500/20 text-amber-200"
                    : "border-slate-700 bg-slate-800/80 text-slate-300 hover:border-slate-600 hover:text-white"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${dotClass}`} />
                <span>{SHORT_LABELS[loc]}</span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="mt-1.5 text-[11px] text-slate-400">
        Alterne entre as abas para editar os textos em cada idioma. Campos numéricos, datas, mídia e coordenadas são compartilhados entre todos os idiomas.
      </p>
    </div>
  );
}
