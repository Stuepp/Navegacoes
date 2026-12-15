"use client";

import type { Character, Expedition, Patron } from "@/types/api";
import type { TranslationDict } from "@/lib/i18n";
import type { DetailEntity } from "@/components/explorer/EntityDetailModal";

export interface CrossLinkQuery {
  kind: "character" | "port" | "patron";
  label: string;
}

interface CrossLinkDrawerProps {
  t: TranslationDict;
  query: CrossLinkQuery | null;
  expeditions: Expedition[];
  onSelectExpedition: (id: number) => void;
  onOpenDetail?: (detail: DetailEntity) => void;
  onClose: () => void;
}

export function filterExpeditionsByCrossLink(
  expeditions: Expedition[],
  query: CrossLinkQuery
): Expedition[] {
  const needle = query.label.trim().toLowerCase();
  if (!needle) return [];

  return expeditions.filter((exp) => {
    if (query.kind === "character") {
      return (exp.character_links ?? []).some(
        (link) => link.character.name.trim().toLowerCase() === needle
      );
    }
    if (query.kind === "patron") {
      return (exp.character_links ?? []).some(
        (link) => link.character.patron?.trim().toLowerCase() === needle
      );
    }
    // port
    const stops = [exp.start, ...(exp.stops ?? []), exp.end].filter(Boolean);
    return stops.some((s) => s?.location.trim().toLowerCase() === needle);
  });
}

export default function CrossLinkDrawer({
  t,
  query,
  expeditions,
  onSelectExpedition,
  onOpenDetail,
  onClose,
}: CrossLinkDrawerProps) {
  if (!query) return null;

  const matches = filterExpeditionsByCrossLink(expeditions, query);
  const needle = query.label.trim().toLowerCase();

  let resolvedDetail: DetailEntity | null = null;
  if (query.kind === "character") {
    for (const exp of expeditions) {
      const link = (exp.character_links ?? []).find(
        (l) => l.character.name.trim().toLowerCase() === needle
      );
      if (link) {
        resolvedDetail = {
          kind: "character",
          entity: link.character as Character,
          role: link.role,
        };
        break;
      }
    }
  } else if (query.kind === "patron") {
    for (const exp of expeditions) {
      if (exp.patron && exp.patron.name.trim().toLowerCase() === needle) {
        resolvedDetail = { kind: "patron", entity: exp.patron as Patron };
        break;
      }
      const link = (exp.character_links ?? []).find(
        (l) =>
          l.character.patron_entity &&
          l.character.patron_entity.name.trim().toLowerCase() === needle
      );
      if (link?.character.patron_entity) {
        resolvedDetail = { kind: "patron", entity: link.character.patron_entity };
        break;
      }
    }
  }
  const kindLabel =
    query.kind === "character"
      ? t.crossLink.character
      : query.kind === "patron"
      ? t.crossLink.patron
      : t.crossLink.port;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${kindLabel}: ${query.label}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-amber-500/30 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-amber-500/20 px-4 py-3 bg-slate-950/60">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              {kindLabel}
            </div>
            <h3 className="font-serif text-lg font-bold text-amber-50 truncate">
              {query.label}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {resolvedDetail && onOpenDetail && (
              <button
                type="button"
                onClick={() => {
                  onOpenDetail(resolvedDetail!);
                  onClose();
                }}
                className="rounded-lg bg-amber-600/20 border border-amber-500/40 px-2.5 py-1 text-xs font-medium text-amber-200 hover:bg-amber-600/30 transition cursor-pointer"
              >
                Ver ficha completa →
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="max-h-[60dvh] overflow-y-auto atlas-scrollbar p-4 space-y-2.5">
          <p className="text-xs text-slate-400">
            {t.crossLink.relatedCount.replace("{count}", String(matches.length))}
          </p>

          {matches.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              {t.crossLink.empty}
            </p>
          ) : (
            matches.map((exp) => (
              <button
                key={exp.id}
                type="button"
                onClick={() => {
                  onSelectExpedition(exp.id);
                  onClose();
                }}
                className="w-full text-left rounded-xl bg-slate-950/70 hover:bg-amber-500/10 border border-slate-800 hover:border-amber-500/40 p-3 transition cursor-pointer space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-serif text-sm font-semibold text-amber-100">
                    {exp.name}
                  </span>
                  <span className="font-mono text-[11px] text-amber-300 shrink-0">
                    {exp.start?.data?.slice(0, 4) ?? "—"} –{" "}
                    {exp.end?.data?.slice(0, 4) ?? "—"}
                  </span>
                </div>
                <p className="text-xs text-slate-400 line-clamp-2">
                  {exp.description}
                </p>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
