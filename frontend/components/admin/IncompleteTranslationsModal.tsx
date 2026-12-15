"use client";

import React from "react";
import type { Locale } from "@/lib/i18n";

interface IncompleteTranslationsModalProps {
  isOpen: boolean;
  filledLocales: Locale[];
  missingLocales: Locale[];
  onConfirmSave: () => void;
  onAddMoreLanguages: () => void;
  onCancel: () => void;
  saving?: boolean;
}

const DISPLAY_NAMES: Record<Locale, string> = {
  "pt-BR": "Português (PT-BR)",
  en: "Inglês (EN)",
  es: "Espanhol (ES)",
};

export default function IncompleteTranslationsModal({
  isOpen,
  filledLocales,
  missingLocales,
  onConfirmSave,
  onAddMoreLanguages,
  onCancel,
  saving = false,
}: IncompleteTranslationsModalProps) {
  if (!isOpen) return null;

  const filledLabel =
    filledLocales.length > 0
      ? filledLocales.map((l) => DISPLAY_NAMES[l]).join(", ")
      : "nenhum idioma completo";
  const missingLabel = missingLocales.map((l) => DISPLAY_NAMES[l]).join(", ");

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="incomplete-translations-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-amber-500/40 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/15 text-amber-400">
            <span aria-hidden="true" className="text-lg">⚠️</span>
          </div>
          <div>
            <h3
              id="incomplete-translations-title"
              className="text-base font-bold text-slate-100"
            >
              Traduções incompletas
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              Você está salvando este registro apenas em{" "}
              <span className="font-semibold text-amber-300">{filledLabel}</span>.
              Faltam traduções completas para:{" "}
              <span className="font-semibold text-rose-300">{missingLabel}</span>.
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Deseja continuar salvando assim mesmo ou adicionar mais idiomas agora?
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-700 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirmSave}
            disabled={saving}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-50"
          >
            <span aria-hidden="true">💾</span>
            {saving ? "Salvando..." : "Continuar e salvar"}
          </button>
          <button
            type="button"
            onClick={onAddMoreLanguages}
            disabled={saving}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
          >
            <span aria-hidden="true">🌐</span>
            Adicionar mais idiomas
          </button>
        </div>
      </div>
    </div>
  );
}
