"use client";

import React, { useEffect } from "react";
import { Character, Expedition, Patron, Stop } from "@/types/api";
import { Locale } from "@/lib/i18n";
import { getLocalizedText } from "@/lib/localizeEntity";
import { resolveMediaUrl } from "@/services/api";
import ReferencesList from "@/components/explorer/ReferencesList";
import WaypointDetailModal from "@/components/explorer/WaypointDetailModal";

export type DetailEntity =
  | { kind: "character"; entity: Character; role?: string | null }
  | { kind: "patron"; entity: Patron }
  | { kind: "stop"; stop: Stop; expedition: Expedition; stopRole?: "start" | "waypoint" | "end" };

interface EntityDetailModalProps {
  detail: DetailEntity | null;
  allExpeditions: Expedition[];
  locale: Locale;
  onClose: () => void;
  onSelectExpedition: (expedition: Expedition) => void;
  onSwitchToPatron?: (patron: Patron) => void;
}

export default function EntityDetailModal({
  detail,
  allExpeditions,
  locale,
  onClose,
  onSelectExpedition,
  onSwitchToPatron,
}: EntityDetailModalProps) {
  useEffect(() => {
    if (!detail) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [detail, onClose]);

  if (!detail) return null;

  if (detail.kind === "stop") {
    return (
      <WaypointDetailModal
        stop={detail.stop}
        expedition={detail.expedition}
        stopRole={detail.stopRole}
        allExpeditions={allExpeditions}
        locale={locale}
        onClose={onClose}
        onSelectExpedition={onSelectExpedition}
      />
    );
  }

  const isCharacter = detail.kind === "character";
  const character = isCharacter ? detail.entity : null;
  const patron = !isCharacter ? detail.entity : null;

  const name = isCharacter
    ? getLocalizedText(character, "name", locale) || character!.name
    : getLocalizedText(patron, "name", locale) || patron!.name;

  const subtitle = isCharacter
    ? detail.role ||
      getLocalizedText(character, "char_class", locale) ||
      character!.char_class
    : getLocalizedText(patron, "title", locale) || patron!.title || "";

  const description = isCharacter
    ? getLocalizedText(character, "description", locale) || character!.description
    : getLocalizedText(patron, "description", locale) || patron!.description || "";

  const imageUrl = resolveMediaUrl(
    isCharacter ? character!.image_url : patron!.image_url
  );

  const linkedExpeditions = allExpeditions.filter((exp) => {
    if (isCharacter && character) {
      return (exp.character_links ?? []).some(
        (link) => link.character.id === character.id
      );
    }
    if (!isCharacter && patron) {
      if (exp.patron_id === patron.id || exp.patron?.id === patron.id) {
        return true;
      }
      return (exp.character_links ?? []).some(
        (link) =>
          link.character.patron_id === patron.id ||
          link.character.patron_entity?.id === patron.id
      );
    }
    return false;
  });

  const patronDisplayName =
    character?.patron_entity
      ? getLocalizedText(character.patron_entity, "name", locale) ||
        character.patron_entity.name
      : getLocalizedText(character, "patron", locale) || character?.patron || "";

  const references = isCharacter ? character?.references : patron?.references;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={name}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col md:flex-row overflow-hidden rounded-2xl border border-amber-500/30 bg-slate-900 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Column: Portrait Image */}
        <div className="md:w-72 lg:w-80 shrink-0 bg-slate-950/80 border-b md:border-b-0 md:border-r border-white/10 p-5 flex items-center justify-center">
          {imageUrl ? (
            <div className="aspect-[3/4] w-44 sm:w-52 md:w-full overflow-hidden rounded-xl border border-amber-500/40 bg-slate-950 shadow-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt={name}
                className="h-full w-full object-cover object-top"
              />
            </div>
          ) : (
            <div className="flex aspect-[3/4] w-44 sm:w-52 md:w-full items-center justify-center rounded-xl border border-amber-500/30 bg-slate-800/80 text-5xl shadow-inner">
              {isCharacter ? "🧭" : "👑"}
            </div>
          )}
        </div>

        {/* Right Column: Info & References */}
        <div className="flex-1 min-w-0 flex flex-col overflow-y-auto atlas-scrollbar">
          {/* Header */}
          <div className="border-b border-white/10 p-5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                {isCharacter ? "Personagem Histórico" : "Patrono / Mecenas"}
              </span>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
                aria-label="Fechar"
              >
                ✕
              </button>
            </div>
            <h2 className="text-2xl font-bold text-white leading-tight">{name}</h2>
            {subtitle && (
              <p className="text-sm font-medium text-amber-300">{subtitle}</p>
            )}
            <div className="flex flex-wrap gap-2 pt-1 text-xs text-slate-300">
              {isCharacter && character && (
                <>
                  <span className="rounded bg-slate-800 px-2 py-0.5">
                    Idade: {character.age}
                  </span>
                  <span className="rounded bg-slate-800 px-2 py-0.5">
                    {character.gender}
                  </span>
                </>
              )}
              {!isCharacter && patron && (
                <>
                  {(getLocalizedText(patron, "kingdom_or_institution", locale) ||
                    patron.kingdom_or_institution) && (
                    <span className="rounded bg-slate-800 px-2 py-0.5">
                      {getLocalizedText(patron, "kingdom_or_institution", locale) ||
                        patron.kingdom_or_institution}
                    </span>
                  )}
                  {patron.era && (
                    <span className="rounded bg-slate-800 px-2 py-0.5 font-mono">
                      {patron.era}
                    </span>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Body */}
          <div className="space-y-5 p-5">
          {description && (
            <section className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Biografia & Contexto
              </h3>
              <p className="text-sm leading-relaxed text-slate-200 whitespace-pre-line">
                {description}
              </p>
            </section>
          )}

          {isCharacter && patronDisplayName && (
            <section className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Patrocínio / Mecenato
              </h3>
              {character?.patron_entity && onSwitchToPatron ? (
                <button
                  type="button"
                  onClick={() => onSwitchToPatron(character.patron_entity!)}
                  className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 transition cursor-pointer"
                >
                  <span>👑</span>
                  <span>{patronDisplayName}</span>
                  <span className="text-amber-400">→</span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-slate-800/70 px-3 py-2 text-xs text-slate-200">
                  <span>👑</span>
                  <span>{patronDisplayName}</span>
                </div>
              )}
            </section>
          )}

          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Expedições Associadas ({linkedExpeditions.length})
            </h3>
            {linkedExpeditions.length === 0 ? (
              <p className="text-xs italic text-slate-500">
                Nenhuma expedição associada no momento.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {linkedExpeditions.map((exp) => {
                  const expName = getLocalizedText(exp, "name", locale) || exp.name;
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => {
                        onSelectExpedition(exp);
                        onClose();
                      }}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-800/70 px-3 py-2 text-left text-xs text-slate-100 hover:border-amber-400/50 hover:bg-slate-800 transition cursor-pointer"
                    >
                      <span className="font-medium truncate">{expName}</span>
                      <span className="text-amber-400 shrink-0">Ver no mapa →</span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Referências & Fontes
            </h3>
            <ReferencesList
              references={references}
              emptyLabel="Nenhuma referência cadastrada."
            />
          </section>
          </div>
        </div>
      </div>
    </div>
  );
}
