"use client";

import React, { useMemo, useState } from "react";
import { Expedition, Stop } from "@/types/api";
import { Locale } from "@/lib/i18n";
import { getLocalizedText } from "@/lib/localizeEntity";
import { resolveStopImages } from "@/lib/waypointHistory";
import { resolveMediaUrl } from "@/services/api";
import ReferencesList from "@/components/explorer/ReferencesList";

interface WaypointDetailModalProps {
  stop: Stop;
  expedition: Expedition;
  stopRole?: "start" | "waypoint" | "end";
  allExpeditions: Expedition[];
  locale: Locale;
  onClose: () => void;
  onSelectExpedition: (expedition: Expedition) => void;
}

const LABELS = {
  "pt-BR": {
    start: "🚩 Partida",
    waypoint: "⚓ Escala / Porto",
    end: "🏁 Chegada",
    outbound: "Ida",
    returnTrip: "Volta",
    expeditionContext: "Contexto na Expedição",
    descriptionHeading: "Descrição & Contexto Histórico",
    indigenousHeading: "Perspectiva Local / Indígena",
    otherExpeditionsHeading: "Expedições que passaram por este local",
    firstBadge: "★ 1ª Expedição",
    currentBadge: "Expedição atual",
    viewOnMap: "Ver no mapa →",
    noDescription: "Sem descrição registrada para este local.",
    coordinates: "Coordenadas",
    close: "Fechar",
  },
  en: {
    start: "🚩 Departure",
    waypoint: "⚓ Waypoint / Port",
    end: "🏁 Arrival",
    outbound: "Outbound",
    returnTrip: "Return",
    expeditionContext: "Expedition Context",
    descriptionHeading: "Description & Historical Context",
    indigenousHeading: "Local / Indigenous Perspective",
    otherExpeditionsHeading: "Expeditions at this Location",
    firstBadge: "★ First Expedition",
    currentBadge: "Current expedition",
    viewOnMap: "View on map →",
    noDescription: "No description recorded for this location.",
    coordinates: "Coordinates",
    close: "Close",
  },
  es: {
    start: "🚩 Salida",
    waypoint: "⚓ Escala / Puerto",
    end: "🏁 Llegada",
    outbound: "Ida",
    returnTrip: "Vuelta",
    expeditionContext: "Contexto en la Expedición",
    descriptionHeading: "Descripción y Contexto Histórico",
    indigenousHeading: "Perspectiva Local / Indígena",
    otherExpeditionsHeading: "Expediciones en este lugar",
    firstBadge: "★ 1ª Expedición",
    currentBadge: "Expedición actual",
    viewOnMap: "Ver en el mapa →",
    noDescription: "No hay descripción registrada para este lugar.",
    coordinates: "Coordenadas",
    close: "Cerrar",
  },
} as const;

export default function WaypointDetailModal({
  stop,
  expedition,
  stopRole = "waypoint",
  allExpeditions,
  locale,
  onClose,
  onSelectExpedition,
}: WaypointDetailModalProps) {
  const [leg, setLeg] = useState<"outbound" | "return">("outbound");
  const l = LABELS[locale] || LABELS["pt-BR"];

  const { outboundUrl, returnUrl, fallbackUrl } = resolveStopImages(stop, expedition);
  const hasBothDistinct = Boolean(outboundUrl && returnUrl && outboundUrl !== returnUrl);
  const bannerRawUrl = hasBothDistinct
    ? leg === "outbound"
      ? outboundUrl
      : returnUrl
    : outboundUrl || returnUrl || fallbackUrl;
  const bannerUrl = resolveMediaUrl(bannerRawUrl);

  const locationTitle = getLocalizedText(stop, "location", locale) || stop.location;
  const expeditionTitle = getLocalizedText(expedition, "name", locale) || expedition.name;
  const description = getLocalizedText(stop, "description", locale) || stop.description || "";
  const indigenousPerspective =
    getLocalizedText(stop, "indigenous_local_perspective", locale) ||
    stop.indigenous_local_perspective ||
    "";

  const roleLabel =
    stopRole === "start" ? l.start : stopRole === "end" ? l.end : l.waypoint;

  // Match all expeditions that visit this stop by ID or normalized location name
  const relatedExpeditions = useMemo(() => {
    const normalizedLoc = stop.location.trim().toLowerCase();
    const matching = allExpeditions.filter((exp) => {
      const expStops = [exp.start, ...(exp.stops ?? []), exp.end].filter(Boolean) as Stop[];
      return expStops.some(
        (s) => s.id === stop.id || s.location.trim().toLowerCase() === normalizedLoc
      );
    });
    const sorted = [...matching].sort((a, b) => {
      const da = a.start?.data || "9999-12-31";
      const db = b.start?.data || "9999-12-31";
      if (da !== db) return da.localeCompare(db);
      return a.id - b.id;
    });
    return sorted.map((exp, idx) => ({
      expedition: exp,
      isFirst: idx === 0,
      isCurrent: exp.id === expedition.id,
    }));
  }, [allExpeditions, expedition.id, stop.id, stop.location]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={locationTitle}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90dvh] rounded-2xl bg-slate-900 border border-amber-500/35 shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Location Banner */}
        <div className="relative w-full h-48 sm:h-60 bg-slate-950 shrink-0 overflow-hidden border-b border-amber-500/20">
          {bannerUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={bannerUrl}
              alt={locationTitle}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-950 text-5xl text-amber-500/30">
              ⚓
            </div>
          )}

          {/* Bottom gradient for readable overlay badges */}
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-transparent pointer-events-none" />

          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            aria-label={l.close}
            className="absolute top-3 right-3 rounded-full bg-slate-950/75 hover:bg-slate-900 border border-slate-700/80 w-8 h-8 flex items-center justify-center text-slate-200 hover:text-white transition cursor-pointer shadow-lg"
          >
            ✕
          </button>

          {/* Outbound / Return toggle on banner when both exist */}
          {hasBothDistinct && (
            <div className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-slate-950/80 border border-amber-500/30 p-1">
              <button
                type="button"
                onClick={() => setLeg("outbound")}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                  leg === "outbound"
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {l.outbound}
              </button>
              <button
                type="button"
                onClick={() => setLeg("return")}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                  leg === "return"
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {l.returnTrip}
              </button>
            </div>
          )}

          {/* Title overlay on banner */}
          <div className="absolute inset-x-4 bottom-3 flex flex-wrap items-end justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="rounded-full bg-amber-500/20 border border-amber-400/40 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200 backdrop-blur-sm">
                  {roleLabel}
                </span>
                {stop.data && (
                  <span className="rounded-full bg-slate-950/80 border border-slate-700 px-2.5 py-0.5 text-[11px] font-mono text-amber-300">
                    {stop.data}
                  </span>
                )}
              </div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-amber-50 leading-tight drop-shadow">
                {locationTitle}
              </h2>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto atlas-scrollbar p-5 space-y-5">
          {/* Expedition context & coordinates */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-950/70 border border-amber-500/20 px-3.5 py-2.5">
            <div className="min-w-0">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400/80 block">
                {l.expeditionContext}
              </span>
              <p className="text-xs sm:text-sm font-semibold text-amber-100 truncate">
                {expeditionTitle}
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block">
                {l.coordinates}
              </span>
              <span className="text-[11px] font-mono text-slate-300">
                {stop.latitude.toFixed(3)}°, {stop.longitude.toFixed(3)}°
              </span>
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              {l.descriptionHeading}
            </h3>
            <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
              {description || l.noDescription}
            </p>
          </div>

          {/* Indigenous / Local Perspective */}
          {indigenousPerspective && (
            <div className="rounded-xl bg-emerald-950/30 border border-emerald-500/25 p-3.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300 mb-1">
                {l.indigenousHeading}
              </h3>
              <p className="text-sm text-emerald-100/90 leading-relaxed whitespace-pre-line">
                {indigenousPerspective}
              </p>
            </div>
          )}

          {/* Expeditions that visited this location */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              {l.otherExpeditionsHeading} ({relatedExpeditions.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {relatedExpeditions.map(({ expedition: relExp, isFirst, isCurrent }) => {
                const relName = getLocalizedText(relExp, "name", locale) || relExp.name;
                const relDesc =
                  getLocalizedText(relExp, "description", locale) || relExp.description;
                const startYear = relExp.start?.data?.slice(0, 4) || "?";
                const endYear = relExp.end?.data?.slice(0, 4) || "?";
                return (
                  <button
                    key={relExp.id}
                    type="button"
                    onClick={() => {
                      onSelectExpedition(relExp);
                      onClose();
                    }}
                    className={`flex flex-col text-left rounded-xl border p-3 transition cursor-pointer ${
                      isFirst
                        ? "border-amber-500/45 bg-amber-950/20 hover:bg-amber-950/35"
                        : "border-slate-700/80 bg-slate-950/60 hover:border-amber-500/40"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-amber-100 leading-snug">
                        {relName}
                      </span>
                      <span className="shrink-0 text-[10px] font-mono text-amber-400">
                        {startYear}–{endYear}
                      </span>
                    </div>
                    {relDesc && (
                      <p className="text-[11px] text-slate-400 line-clamp-2 mt-1">
                        {relDesc}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 mt-2 pt-1.5 border-t border-slate-800/80">
                      <div className="flex items-center gap-1.5">
                        {isFirst && (
                          <span className="rounded bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                            {l.firstBadge}
                          </span>
                        )}
                        {isCurrent && (
                          <span className="rounded bg-slate-800 border border-slate-600 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                            {l.currentBadge}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-amber-400 font-medium">
                        {l.viewOnMap}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* References */}
          {stop.references && stop.references.length > 0 && (
            <ReferencesList references={stop.references} />
          )}
        </div>
      </div>
    </div>
  );
}
