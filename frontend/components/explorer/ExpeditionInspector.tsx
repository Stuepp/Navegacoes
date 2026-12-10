"use client";

import { useEffect, useState } from "react";
import type { Expedition, Stop } from "@/types/api";
import type { TranslationDict } from "@/lib/i18n";
import {
  calculateDurationDays,
  calculateRouteDistanceKm,
  kmToNauticalMiles,
} from "@/lib/geoUtils";
import { resolveVesselModelUrl } from "@/lib/vesselModels";
import ModelViewer3D from "@/components/admin/ModelViewer3D";

export type InspectorTab =
  | "overview"
  | "itinerary"
  | "fleet"
  | "crew"
  | "sources";

interface ExpeditionInspectorProps {
  t: TranslationDict;
  expedition: Expedition | null;
  onClose: () => void;
  onFocusMap?: (expeditionId: number) => void;
  requestedTab?: InspectorTab;
  highlightedStopId?: number | null;
}

export default function ExpeditionInspector({
  t,
  expedition,
  onClose,
  onFocusMap,
  requestedTab,
  highlightedStopId = null,
}: ExpeditionInspectorProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>("overview");

  useEffect(() => {
    if (requestedTab) {
      setActiveTab(requestedTab);
    }
  }, [requestedTab, expedition?.id]);

  if (!expedition) return null;

  const allStops: { stop: Stop; kind: "start" | "waypoint" | "end" }[] = [];
  if (expedition.start) {
    allStops.push({ stop: expedition.start, kind: "start" });
  }
  for (const wp of expedition.stops ?? []) {
    allStops.push({ stop: wp, kind: "waypoint" });
  }
  if (expedition.end) {
    allStops.push({ stop: expedition.end, kind: "end" });
  }

  const distanceKm = calculateRouteDistanceKm(expedition.route_geometry);
  const distanceNm = kmToNauticalMiles(distanceKm);
  const durationDays = calculateDurationDays(
    expedition.start?.data,
    expedition.end?.data
  );

  const tabs: { id: InspectorTab; label: string }[] = [
    { id: "overview", label: t.inspector.tabs.overview },
    { id: "itinerary", label: t.inspector.tabs.itinerary },
    { id: "fleet", label: t.inspector.tabs.fleet },
    { id: "crew", label: t.inspector.tabs.crew },
    { id: "sources", label: t.inspector.tabs.sources },
  ];

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label={expedition.name}
      className="fixed right-3 left-3 bottom-3 top-auto max-h-[72dvh] sm:left-auto sm:top-20 sm:bottom-3 sm:max-h-none sm:w-[420px] z-30 flex flex-col rounded-2xl bg-slate-950/85 backdrop-blur-md border border-amber-500/20 shadow-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-amber-500/15 px-4 py-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-mono text-amber-300">
            <span>{expedition.start?.data ?? "—"}</span>
            <span>→</span>
            <span>{expedition.end?.data ?? "—"}</span>
          </div>
          <h2 className="font-serif text-xl font-bold text-amber-50 leading-tight mt-0.5">
            {expedition.name}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onFocusMap && (
            <button
              type="button"
              onClick={() => onFocusMap(expedition.id)}
              title={t.inspector.viewOnMap}
              className="rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 px-2.5 py-1.5 text-xs text-amber-200 transition cursor-pointer"
            >
              🎯
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={t.inspector.close}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition cursor-pointer"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Tabs */}
      <nav
        aria-label="Expedition sections"
        className="flex border-b border-amber-500/15 px-2 pt-2 gap-1 overflow-x-auto atlas-scrollbar bg-slate-900/40"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 px-3 py-2 text-xs font-medium rounded-t-lg border-b-2 transition cursor-pointer ${
                isActive
                  ? "border-amber-400 text-amber-200 bg-amber-500/10"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Body */}
      <div className="flex-1 overflow-y-auto atlas-scrollbar p-4 space-y-4">
        {activeTab === "overview" && (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <div className="text-[11px] text-slate-400">
                  {t.inspector.metrics.distance}
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-amber-200">
                  {distanceKm > 0
                    ? `${distanceKm.toLocaleString()} km`
                    : t.common.unknown}
                </div>
                {distanceNm > 0 && (
                  <div className="text-[10px] font-mono text-slate-400">
                    {distanceNm.toLocaleString()} nm
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <div className="text-[11px] text-slate-400">
                  {t.inspector.metrics.duration}
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-amber-200">
                  {durationDays !== null
                    ? `${durationDays} ${t.inspector.metrics.daysUnit}`
                    : t.common.unknown}
                </div>
              </div>

              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <div className="text-[11px] text-slate-400">
                  {t.inspector.metrics.fleet}
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-slate-100">
                  {expedition.vessels?.length ?? 0}{" "}
                  {t.inspector.metrics.vesselsUnit}
                </div>
              </div>

              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <div className="text-[11px] text-slate-400">
                  {t.inspector.metrics.crew}
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-slate-100">
                  {expedition.crew_size
                    ? expedition.crew_size.toLocaleString()
                    : t.common.unknown}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3.5 text-sm text-slate-200 leading-relaxed">
              {expedition.description || t.inspector.noDescription}
            </div>
          </>
        )}

        {activeTab === "itinerary" && (
          <div className="space-y-3">
            {allStops.length === 0 ? (
              <p className="text-xs text-slate-400">
                {t.inspector.emptyItinerary}
              </p>
            ) : (
              allStops.map(({ stop, kind }, idx) => (
                <div
                  key={`${stop.id}-${idx}`}
                  className={`rounded-xl border p-3 space-y-1.5 transition ${
                    highlightedStopId === stop.id
                      ? "bg-amber-500/15 border-amber-400/60"
                      : "bg-slate-900/70 border-slate-800"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-amber-100">
                      {kind === "start" ? "🚩" : kind === "end" ? "🏁" : "⚓"}{" "}
                      {stop.location}
                    </span>
                    <span className="font-mono text-[10px] text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded">
                      {stop.data}
                    </span>
                  </div>
                  {stop.description && (
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {stop.description}
                    </p>
                  )}
                  <div className="font-mono text-[10px] text-slate-500">
                    {stop.latitude.toFixed(3)}°, {stop.longitude.toFixed(3)}°
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "fleet" && (
          <div className="space-y-3">
            {!expedition.vessels || expedition.vessels.length === 0 ? (
              <p className="text-xs text-slate-400">{t.inspector.emptyFleet}</p>
            ) : (
              expedition.vessels.map((vessel) => {
                const modelUrl = resolveVesselModelUrl(
                  vessel.vessel_class?.model_3d
                );
                return (
                  <div
                    key={vessel.id}
                    className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-serif text-base font-semibold text-amber-100">
                          {vessel.name}
                        </h4>
                        <p className="text-xs text-slate-400">
                          {vessel.vessel_class?.name ?? "Vessel"}
                          {vessel.vessel_class?.size
                            ? ` • ${vessel.vessel_class.size}`
                            : ""}
                        </p>
                      </div>
                    </div>
                    {modelUrl && (
                      <div className="h-44 w-full rounded-lg overflow-hidden border border-slate-800 bg-slate-950">
                        <ModelViewer3D modelUrl={modelUrl} />
                      </div>
                    )}
                    {vessel.vessel_class?.description && (
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {vessel.vessel_class.description}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === "crew" && (
          <div className="space-y-3">
            {!expedition.character_links ||
            expedition.character_links.length === 0 ? (
              <p className="text-xs text-slate-400">{t.inspector.emptyCrew}</p>
            ) : (
              expedition.character_links.map((link, idx) => (
                <div
                  key={`${link.character.id}-${idx}`}
                  className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-serif text-base font-semibold text-amber-100">
                        {link.character.name}
                      </h4>
                      <p className="text-[11px] text-amber-300">
                        {link.role} • {link.character.char_class}
                      </p>
                    </div>
                    {link.character.patron && (
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
                        {link.character.patron}
                      </span>
                    )}
                  </div>
                  {link.character.description && (
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {link.character.description}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "sources" && (
          <div className="space-y-4">
            {!expedition.historical_context &&
            !expedition.primary_source_quote &&
            (!expedition.bibliography_links ||
              expedition.bibliography_links.length === 0) ? (
              <div className="rounded-xl bg-amber-950/20 border border-amber-500/20 p-4 text-xs text-amber-100/80 leading-relaxed">
                {t.inspector.emptySources}
              </div>
            ) : (
              <>
                {expedition.historical_context && (
                  <div className="rounded-xl bg-amber-950/20 border border-amber-500/20 p-4 space-y-1.5">
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                      {t.inspector.contextHeading}
                    </h4>
                    <p className="text-xs text-amber-50/90 leading-relaxed">
                      {expedition.historical_context}
                    </p>
                  </div>
                )}

                {expedition.primary_source_quote && (
                  <blockquote className="rounded-xl bg-gradient-to-br from-amber-950/50 to-stone-900/80 border border-amber-400/30 p-4 space-y-2 shadow-inner">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                      📜 {t.inspector.primarySourceHeading}
                    </div>
                    <p className="font-serif italic text-sm text-amber-100 leading-relaxed">
                      “{expedition.primary_source_quote}”
                    </p>
                    {expedition.primary_source_ref && (
                      <footer className="text-[11px] text-amber-300/80 font-medium pt-1 border-t border-amber-500/15">
                        — {expedition.primary_source_ref}
                      </footer>
                    )}
                  </blockquote>
                )}

                {expedition.bibliography_links &&
                  expedition.bibliography_links.length > 0 && (
                    <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-4 space-y-2">
                      <h4 className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                        {t.inspector.bibliographyHeading}
                      </h4>
                      <ul className="space-y-1.5">
                        {expedition.bibliography_links.map((link, idx) => (
                          <li key={`${link.url}-${idx}`}>
                            <a
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs text-amber-200 hover:text-amber-100 underline decoration-amber-500/40 underline-offset-2"
                            >
                              <span>↗</span>
                              <span>{link.title || link.url}</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
