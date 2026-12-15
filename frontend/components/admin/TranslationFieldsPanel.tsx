"use client";

import React, { useMemo, useState } from "react";
import type { EntityTranslations } from "@/types/api";
import type { Locale } from "@/lib/i18n";
import { SUPPORTED_LOCALES } from "@/lib/localizeEntity";

export interface TranslatableFieldConfig {
  key: string;
  label: string;
  multiline?: boolean;
  sourceValue: string;
}

interface TranslationFieldsPanelProps {
  entityType: "expedition" | "stop" | "character" | "patron" | "vessel_class";
  entityId?: number;
  sourceLocale: string;
  onSourceLocaleChange: (locale: string) => void;
  translations: EntityTranslations;
  onTranslationsChange: (next: EntityTranslations) => void;
  fields: TranslatableFieldConfig[];
}

const SHORT_LABELS: Record<Locale, string> = {
  "pt-BR": "PT-BR",
  en: "EN",
  es: "ES",
};

export default function TranslationFieldsPanel({
  entityType,
  entityId,
  sourceLocale,
  onSourceLocaleChange,
  translations,
  onTranslationsChange,
  fields,
}: TranslationFieldsPanelProps) {
  const targetLocales = useMemo(
    () => SUPPORTED_LOCALES.filter((loc) => loc !== sourceLocale),
    [sourceLocale]
  );

  const [activeTarget, setActiveTarget] = useState<Locale>(
    targetLocales[0] ?? "en"
  );

  const effectiveTarget = targetLocales.includes(activeTarget)
    ? activeTarget
    : targetLocales[0] ?? "en";

  const handleFieldChange = (fieldKey: string, value: string) => {
    const prevTarget = translations[effectiveTarget] ?? {};
    onTranslationsChange({
      ...translations,
      [effectiveTarget]: {
        ...prevTarget,
        [fieldKey]: value,
      },
    });
  };

  return (
    <div className="rounded-xl border border-amber-500/25 bg-slate-950/60 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
            🌐 Conteúdo Multilíngue (PT-BR / EN / ES)
          </h4>
          <p className="text-[11px] text-slate-400">
            Idioma original preenchido acima e traduções exibidas no Atlas.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-[11px] text-slate-400">
            Origem:
            <select
              value={sourceLocale}
              onChange={(e) => onSourceLocaleChange(e.target.value)}
              className="ml-1.5 rounded bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-amber-200"
            >
              {SUPPORTED_LOCALES.map((loc) => (
                <option key={loc} value={loc}>
                  {SHORT_LABELS[loc]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="flex items-center gap-1.5 border-b border-slate-800 pb-2">
        {targetLocales.map((loc) => {
          const isActive = loc === effectiveTarget;
          const hasAny = Object.values(translations[loc] ?? {}).some((v) =>
            Boolean(v?.trim())
          );
          return (
            <button
              key={loc}
              type="button"
              onClick={() => setActiveTarget(loc)}
              className={`rounded-lg px-2.5 py-1 text-xs font-mono transition cursor-pointer ${
                isActive
                  ? "bg-amber-500/20 text-amber-200 border border-amber-400/50"
                  : "bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200"
              }`}
            >
              {SHORT_LABELS[loc]} {hasAny ? "✓" : ""}
            </button>
          );
        })}
      </div>

      <div className="space-y-2.5">
        {fields.map((field) => {
          const val = translations[effectiveTarget]?.[field.key] ?? "";
          return (
            <div key={field.key}>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                {field.label} ({SHORT_LABELS[effectiveTarget]})
              </label>
              {field.multiline ? (
                <textarea
                  rows={2}
                  value={val}
                  onChange={(e) => handleFieldChange(field.key, e.target.value)}
                  placeholder={field.sourceValue || "..."}
                  className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-600"
                />
              ) : (
                <input
                  type="text"
                  value={val}
                  onChange={(e) => handleFieldChange(field.key, e.target.value)}
                  placeholder={field.sourceValue || "..."}
                  className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-600"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
