"use client";

import React from "react";
import { ReferenceItem, ReferenceType } from "@/types/api";

interface ReferencesListProps {
  references?: ReferenceItem[] | null;
  emptyLabel?: string;
  compact?: boolean;
}

const TYPE_META: Record<ReferenceType, { icon: string; label: string; badgeClass: string }> = {
  book: {
    icon: "📖",
    label: "Livro",
    badgeClass: "bg-amber-900/40 text-amber-200 border-amber-500/40",
  },
  article: {
    icon: "📄",
    label: "Artigo",
    badgeClass: "bg-sky-900/40 text-sky-200 border-sky-500/40",
  },
  wikipedia: {
    icon: "🌐",
    label: "Wikipedia",
    badgeClass: "bg-slate-800 text-slate-200 border-slate-500/40",
  },
  youtube: {
    icon: "▶",
    label: "YouTube",
    badgeClass: "bg-red-900/40 text-red-200 border-red-500/40",
  },
};

export default function ReferencesList({
  references,
  emptyLabel,
  compact = false,
}: ReferencesListProps) {
  const items = (references ?? []).filter((ref) => Boolean(ref?.url?.trim()));

  if (items.length === 0) {
    if (!emptyLabel) return null;
    return <p className="text-xs italic text-slate-400">{emptyLabel}</p>;
  }

  return (
    <div className={compact ? "space-y-1.5" : "space-y-2"}>
      {items.map((ref, idx) => {
        const meta = TYPE_META[ref.type] ?? TYPE_META.article;
        const displayTitle = ref.title?.trim() || ref.url;

        return (
          <a
            key={`${ref.url}-${idx}`}
            href={ref.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`block rounded-xl border border-white/10 bg-slate-900/60 hover:border-amber-400/50 hover:bg-slate-900/90 transition-colors ${
              compact ? "p-2" : "p-3"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                  >
                    <span>{meta.icon}</span>
                    <span>{meta.label}</span>
                  </span>
                </div>
                <div className="text-xs font-medium text-amber-200 truncate">
                  {displayTitle}
                </div>
                {ref.quote && (
                  <p className="text-[11px] italic text-slate-300 border-l-2 border-amber-500/40 pl-2">
                    &ldquo;{ref.quote}&rdquo;
                  </p>
                )}
              </div>
              <span className="text-xs text-slate-400 shrink-0" aria-hidden="true">
                ↗
              </span>
            </div>
          </a>
        );
      })}
    </div>
  );
}
