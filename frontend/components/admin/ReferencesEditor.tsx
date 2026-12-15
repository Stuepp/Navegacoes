"use client";

import React from "react";
import { ReferenceItem, ReferenceType } from "@/types/api";

interface ReferencesEditorProps {
  references: ReferenceItem[];
  onChange: (next: ReferenceItem[]) => void;
  title?: string;
}

const REFERENCE_TYPES: { value: ReferenceType; label: string }[] = [
  { value: "book", label: "📖 Livro" },
  { value: "article", label: "📄 Artigo" },
  { value: "wikipedia", label: "🌐 Wikipedia" },
  { value: "youtube", label: "▶ YouTube" },
];

export default function ReferencesEditor({
  references,
  onChange,
  title = "Referências & Fontes",
}: ReferencesEditorProps) {
  const handleAdd = () => {
    onChange([...references, { type: "book", url: "", title: "", quote: "" }]);
  };

  const handleUpdate = (index: number, patch: Partial<ReferenceItem>) => {
    const updated = references.map((item, i) =>
      i === index ? { ...item, ...patch } : item
    );
    onChange(updated);
  };

  const handleRemove = (index: number) => {
    onChange(references.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3 rounded-xl border border-gray-700/70 bg-gray-900/50 p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
            📚 {title}
          </h4>
          <p className="text-[11px] text-gray-400">
            Adicione livros, artigos acadêmicos, Wikipedia ou vídeos do YouTube com link válido (http/https).
          </p>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="px-3 py-1.5 rounded-lg bg-amber-600/20 border border-amber-500/40 text-amber-300 hover:bg-amber-600/30 text-xs font-medium transition-colors"
        >
          + Adicionar Referência
        </button>
      </div>

      {references.length === 0 ? (
        <p className="text-xs italic text-gray-500">Nenhuma referência cadastrada.</p>
      ) : (
        <div className="space-y-3">
          {references.map((item, idx) => {
            const urlTrimmed = (item.url || "").trim();
            const isUrlInvalid =
              urlTrimmed.length > 0 && !/^https?:\/\/.+/i.test(urlTrimmed);

            return (
              <div
                key={idx}
                className="rounded-lg border border-gray-700 bg-gray-950/70 p-3 space-y-2.5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={item.type}
                    onChange={(e) =>
                      handleUpdate(idx, { type: e.target.value as ReferenceType })
                    }
                    className="rounded-lg border border-gray-700 bg-gray-800 px-2.5 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none"
                  >
                    {REFERENCE_TYPES.map((rt) => (
                      <option key={rt.value} value={rt.value}>
                        {rt.label}
                      </option>
                    ))}
                  </select>

                  <input
                    type="url"
                    value={item.url}
                    onChange={(e) => handleUpdate(idx, { url: e.target.value })}
                    placeholder="https://..."
                    className={`flex-1 min-w-[200px] rounded-lg border px-3 py-1.5 text-xs text-white bg-gray-800 focus:outline-none ${
                      isUrlInvalid
                        ? "border-red-500 focus:border-red-400"
                        : "border-gray-700 focus:border-amber-500"
                    }`}
                  />

                  <button
                    type="button"
                    onClick={() => handleRemove(idx)}
                    className="px-2.5 py-1.5 rounded-lg bg-red-900/30 border border-red-700/40 text-red-300 hover:bg-red-900/50 text-xs transition-colors"
                    title="Remover referência"
                  >
                    Remover
                  </button>
                </div>

                {isUrlInvalid && (
                  <p className="text-[11px] text-red-400">
                    A URL deve começar com http:// ou https://
                  </p>
                )}

                <input
                  type="text"
                  value={item.title ?? ""}
                  onChange={(e) => handleUpdate(idx, { title: e.target.value })}
                  placeholder="Título da obra, artigo ou vídeo (opcional)"
                  className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none"
                />

                <textarea
                  value={item.quote ?? ""}
                  onChange={(e) => handleUpdate(idx, { quote: e.target.value })}
                  rows={2}
                  placeholder="Citação ou nota histórica (opcional)"
                  className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none resize-none"
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function sanitizeReferences(items: ReferenceItem[]): ReferenceItem[] {
  return items
    .map((item) => ({
      type: item.type || "book",
      url: (item.url || "").trim(),
      title: item.title?.trim() || null,
      quote: item.quote?.trim() || null,
    }))
    .filter((item) => /^https?:\/\/.+/i.test(item.url));
}
