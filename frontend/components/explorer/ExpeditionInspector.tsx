"use client";

import { useEffect, useRef, useState } from "react";
import type { Expedition, Stop } from "@/types/api";
import type { Locale, TranslationDict } from "@/lib/i18n";
import { getLocalizedText } from "@/lib/localizeEntity";
import {
  calculateDurationDays,
  calculateRouteDistanceKm,
  kmToNauticalMiles,
} from "@/lib/geoUtils";
import { resolveVesselModelUrl } from "@/lib/vesselModels";
import { resolveMediaUrl } from "@/services/api";
import ModelViewer3D from "@/components/admin/ModelViewer3D";
import Fleet3DModal, { type FleetModalMode } from "@/components/explorer/Fleet3DModal";
import QuizPanel from "@/components/explorer/QuizPanel";
import type { CrossLinkQuery } from "@/components/explorer/CrossLinkDrawer";
import ReferencesList from "@/components/explorer/ReferencesList";
import WaypointContextSection from "@/components/explorer/WaypointContextSection";
import type { DetailEntity } from "@/components/explorer/EntityDetailModal";
import type { ReferenceItem } from "@/types/api";

export type InspectorTab =
  | "overview"
  | "itinerary"
  | "fleet"
  | "crew"
  | "sources"
  | "quiz";

interface ExpeditionInspectorProps {
  t: TranslationDict;
  locale?: Locale;
  expedition: Expedition | null;
  allExpeditions?: Expedition[];
  onClose: () => void;
  onFocusMap?: (expeditionId: number) => void;
  onSelectExpedition?: (expeditionId: number) => void;
  requestedTab?: InspectorTab;
  highlightedStopId?: number | null;
  onCrossLink?: (query: CrossLinkQuery) => void;
  onOpenDetail?: (detail: DetailEntity) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (expeditionId: number) => void;
  studyNote?: string;
  onChangeStudyNote?: (expeditionId: number, text: string) => void;
  onExportNoteMarkdown?: (expedition: Expedition) => void;
}

export default function ExpeditionInspector({
  t,
  locale = "pt-BR",
  expedition,
  allExpeditions = [],
  onClose,
  onFocusMap,
  onSelectExpedition,
  requestedTab,
  highlightedStopId = null,
  onCrossLink,
  onOpenDetail,
  isFavorite = false,
  onToggleFavorite,
  studyNote = "",
  onChangeStudyNote,
  onExportNoteMarkdown,
}: ExpeditionInspectorProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>("overview");
  const [fleetModalState, setFleetModalState] = useState<{
    mode: FleetModalMode;
    vesselId: number | null;
  } | null>(null);
  const tabsRef = useRef<HTMLElement | null>(null);

  const scrollTabs = (delta: number) => {
    tabsRef.current?.scrollBy({ left: delta, behavior: "smooth" });
  };

  useEffect(() => {
    if (requestedTab) {
      setActiveTab(requestedTab);
    }
  }, [requestedTab, expedition?.id]);

  if (!expedition) return null;

  const localizedExpeditionName = getLocalizedText(
    expedition,
    "name",
    locale
  );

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
    { id: "quiz", label: "Quiz" },
  ];

  return (
    <>
    <section
      role="dialog"
      aria-modal="true"
      aria-label={localizedExpeditionName}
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
            {localizedExpeditionName}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onToggleFavorite && (
            <button
              type="button"
              onClick={() => onToggleFavorite(expedition.id)}
              title={
                isFavorite
                  ? t.studyNotes.favoriteRemove
                  : t.studyNotes.favoriteAdd
              }
              aria-label={
                isFavorite
                  ? t.studyNotes.favoriteRemove
                  : t.studyNotes.favoriteAdd
              }
              className={`rounded-lg border px-2.5 py-1.5 text-xs transition cursor-pointer ${
                isFavorite
                  ? "bg-amber-500/25 border-amber-400 text-amber-300"
                  : "bg-slate-900/70 hover:bg-slate-800 border-slate-700 text-slate-400 hover:text-amber-200"
              }`}
            >
              {isFavorite ? "★" : "☆"}
            </button>
          )}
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
      <div className="relative flex items-center border-b border-amber-500/15 bg-slate-900/40 pt-1.5">
        <button
          type="button"
          onClick={() => scrollTabs(-140)}
          aria-label="Scroll tabs left"
          className="shrink-0 px-1.5 py-2 text-xs text-slate-400 hover:text-amber-300 transition cursor-pointer"
        >
          ‹
        </button>
        <nav
          ref={tabsRef}
          aria-label="Expedition sections"
          className="flex flex-1 gap-1 overflow-x-auto nautical-tabs-scroll px-1"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 px-2.5 py-2 text-xs font-medium rounded-t-lg border-b-2 transition cursor-pointer whitespace-nowrap ${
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
        <button
          type="button"
          onClick={() => scrollTabs(140)}
          aria-label="Scroll tabs right"
          className="shrink-0 px-1.5 py-2 text-xs text-slate-400 hover:text-amber-300 transition cursor-pointer"
        >
          ›
        </button>
      </div>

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
              {getLocalizedText(expedition, "description", locale) ||
                t.inspector.noDescription}
            </div>

            {expedition.patron && (
              <div className="rounded-xl bg-amber-500/5 border border-amber-500/25 p-3.5 flex items-start gap-3">
                <div className="w-11 h-11 rounded-full bg-slate-900 border border-amber-500/40 overflow-hidden flex items-center justify-center shrink-0">
                  {expedition.patron.image_url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={resolveMediaUrl(expedition.patron.image_url)}
                      alt={expedition.patron.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-base text-amber-300">👑</span>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-amber-400">
                      Patron / Mecenas
                    </span>
                    {expedition.patron.era && (
                      <span className="text-[10px] font-mono text-slate-400">
                        {expedition.patron.era}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenDetail && expedition.patron) {
                        onOpenDetail({ kind: "patron", entity: expedition.patron });
                      } else {
                        onCrossLink?.({
                          kind: "patron",
                          label: expedition.patron!.name,
                        });
                      }
                    }}
                    className="text-left font-serif text-sm font-semibold text-amber-100 hover:text-amber-300 underline decoration-amber-500/30 underline-offset-2 transition cursor-pointer"
                  >
                    {getLocalizedText(expedition.patron, "name", locale)}
                  </button>
                  {(expedition.patron.title || expedition.patron.kingdom_or_institution) && (
                    <p className="text-[11px] text-slate-400">
                      {[
                        getLocalizedText(expedition.patron, "title", locale),
                        getLocalizedText(
                          expedition.patron,
                          "kingdom_or_institution",
                          locale
                        ),
                      ]
                        .filter(Boolean)
                        .join(" • ")}
                    </p>
                  )}
                </div>
              </div>
            )}

            {expedition.character_links && expedition.character_links.length > 0 && (
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-[11px] uppercase tracking-wider font-semibold text-amber-300 flex items-center gap-1.5">
                    <span>🧭</span> {t.inspector.crewOverviewHeading} ({expedition.character_links.length})
                  </h4>
                </div>
                <div className="space-y-2">
                  {expedition.character_links.map((link, idx) => {
                    const charName =
                      getLocalizedText(link.character, "name", locale) ||
                      link.character.name;
                    const charRole =
                      link.role ||
                      getLocalizedText(link.character, "char_class", locale) ||
                      link.character.char_class;
                    return (
                      <button
                        key={`${link.character.id}-${idx}`}
                        type="button"
                        onClick={() => {
                          if (onOpenDetail) {
                            onOpenDetail({
                              kind: "character",
                              entity: link.character,
                              role: charRole,
                            });
                          } else {
                            onCrossLink?.({
                              kind: "character",
                              label: link.character.name,
                            });
                          }
                        }}
                        className="w-full flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-950/60 p-2 text-left hover:border-amber-500/40 hover:bg-slate-900 transition cursor-pointer"
                      >
                        <div className="w-9 h-9 rounded-full bg-slate-900 border border-amber-500/30 overflow-hidden flex items-center justify-center shrink-0">
                          {link.character.image_url ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={resolveMediaUrl(link.character.image_url)}
                              alt={charName}
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            <span className="text-sm text-amber-300">🧭</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-amber-100 truncate">
                            {charName}
                          </div>
                          {charRole && (
                            <div className="text-[11px] text-slate-400 truncate">
                              {charRole}
                            </div>
                          )}
                        </div>
                        <span className="text-xs text-amber-400/80 shrink-0">→</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {onChangeStudyNote && (
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-amber-200 flex items-center gap-1.5">
                    <span>📝</span> {t.studyNotes.heading}
                  </h4>
                  {onExportNoteMarkdown && (
                    <button
                      type="button"
                      onClick={() => onExportNoteMarkdown(expedition)}
                      className="rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 px-2 py-1 text-[11px] font-medium text-amber-200 transition cursor-pointer"
                    >
                      ⬇ {t.studyNotes.exportMarkdown}
                    </button>
                  )}
                </div>
                <textarea
                  rows={3}
                  value={studyNote}
                  onChange={(e) =>
                    onChangeStudyNote(expedition.id, e.target.value)
                  }
                  placeholder={t.studyNotes.placeholder}
                  className="w-full rounded-lg bg-slate-950/80 border border-slate-700/80 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
                <div className="text-[10px] text-slate-500">
                  {t.studyNotes.savedLocally}
                </div>
              </div>
            )}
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
                    <button
                      type="button"
                      onClick={() =>
                        onOpenDetail
                          ? onOpenDetail({
                              kind: "stop",
                              stop,
                              expedition,
                              stopRole: kind,
                            })
                          : onCrossLink?.({ kind: "port", label: stop.location })
                      }
                      title={t.crossLink.clickToFilter}
                      className="text-left text-xs font-semibold text-amber-100 hover:text-amber-300 underline decoration-amber-500/30 underline-offset-2 transition cursor-pointer"
                    >
                      {kind === "start" ? "🚩" : kind === "end" ? "🏁" : "⚓"}{" "}
                      {getLocalizedText(stop, "location", locale)}
                    </button>
                    <span className="font-mono text-[10px] text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded">
                      {stop.data}
                    </span>
                  </div>
                  <WaypointContextSection
                    stop={stop}
                    expedition={expedition}
                    allExpeditions={allExpeditions}
                    locale={locale}
                    onSelectExpedition={onSelectExpedition}
                    theme="dark"
                  />
                  {stop.description && (
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {getLocalizedText(stop, "description", locale)}
                    </p>
                  )}
                  {stop.indigenous_local_perspective && (
                    <div className="rounded-lg bg-emerald-950/30 border border-emerald-500/20 p-2 text-[11px] text-emerald-100/90 leading-relaxed">
                      <span className="font-semibold text-emerald-300">
                        Perspectiva local/indígena:{' '}
                      </span>
                      {getLocalizedText(stop, "indigenous_local_perspective", locale)}
                    </div>
                  )}
                  <div className="font-mono text-[10px] text-slate-500">
                    {stop.latitude.toFixed(3)}°, {stop.longitude.toFixed(3)}°
                  </div>
                  {stop.references && stop.references.length > 0 && (
                    <div className="pt-1">
                      <ReferencesList references={stop.references} compact />
                    </div>
                  )}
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
              <>
                <div className="rounded-xl bg-gradient-to-r from-amber-950/50 to-slate-900/90 border border-amber-500/30 p-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-amber-200">
                      ⚓ Frota da Expedição ({expedition.vessels.length})
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Compare todas as embarcações juntas em escala real ou amplie cada navio.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setFleetModalState({ mode: "armada", vesselId: null })
                    }
                    className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold shadow transition cursor-pointer"
                  >
                    ⛵ Ver Frota 3D
                  </button>
                </div>

                {expedition.vessels.map((vessel) => {
                  const modelUrl = resolveVesselModelUrl(
                    vessel.vessel_class?.model_3d
                  );
                  return (
                    <div
                      key={vessel.id}
                      className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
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
                        {modelUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setFleetModalState({
                                mode: "single",
                                vesselId: vessel.id,
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-amber-600/90 border border-slate-700 hover:border-amber-400/60 text-[11px] font-medium text-amber-200 hover:text-white transition cursor-pointer"
                            title="Ampliar modelo 3D"
                          >
                            ⤢ Ampliar
                          </button>
                        )}
                      </div>
                      {modelUrl && (
                        <div className="h-44 w-full rounded-lg overflow-hidden border border-slate-800 bg-slate-950">
                          <ModelViewer3D
                            modelUrl={modelUrl}
                            onExpand={() =>
                              setFleetModalState({
                                mode: "single",
                                vesselId: vessel.id,
                              })
                            }
                          />
                        </div>
                      )}
                      {vessel.vessel_class?.description && (
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {getLocalizedText(vessel.vessel_class, "description", locale)}
                        </p>
                      )}
                      {((vessel.references?.length ?? 0) > 0 ||
                        (vessel.vessel_class?.references?.length ?? 0) > 0) && (
                        <ReferencesList
                          references={[
                            ...(vessel.references ?? []),
                            ...(vessel.vessel_class?.references ?? []),
                          ]}
                          compact
                        />
                      )}
                    </div>
                  );
                })}
              </>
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
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-slate-950 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                        {link.character.image_url ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={resolveMediaUrl(link.character.image_url)}
                            alt={link.character.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-sm text-slate-500">👤</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (onOpenDetail) {
                              onOpenDetail({
                                kind: "character",
                                entity: link.character,
                                role: link.role,
                              });
                            } else {
                              onCrossLink?.({
                                kind: "character",
                                label: link.character.name,
                              });
                            }
                          }}
                          title={t.crossLink.clickToFilter}
                          className="text-left font-serif text-base font-semibold text-amber-100 hover:text-amber-300 underline decoration-amber-500/30 underline-offset-2 transition cursor-pointer"
                        >
                          {getLocalizedText(link.character, "name", locale)}
                        </button>
                        <p className="text-[11px] text-amber-300">
                          {link.role} • {getLocalizedText(link.character, "char_class", locale)}
                        </p>
                      </div>
                    </div>
                    {(link.character.patron_entity?.name || link.character.patron) && (
                      <button
                        type="button"
                        onClick={() => {
                          if (onOpenDetail && link.character.patron_entity) {
                            onOpenDetail({
                              kind: "patron",
                              entity: link.character.patron_entity,
                            });
                          } else {
                            onCrossLink?.({
                              kind: "patron",
                              label:
                                link.character.patron_entity?.name ||
                                link.character.patron,
                            });
                          }
                        }}
                        title={t.crossLink.clickToFilter}
                        className="rounded bg-slate-800 hover:bg-amber-500/20 hover:text-amber-200 px-2 py-0.5 text-[10px] text-slate-300 transition cursor-pointer shrink-0"
                      >
                        👑{" "}
                        {link.character.patron_entity
                          ? getLocalizedText(link.character.patron_entity, "name", locale)
                          : getLocalizedText(link.character, "patron", locale)}
                      </button>
                    )}
                  </div>
                  {link.character.description && (
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {getLocalizedText(link.character, "description", locale)}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "sources" && (() => {
          const unifiedRefs: ReferenceItem[] =
            expedition.references && expedition.references.length > 0
              ? expedition.references
              : (expedition.bibliography_links ?? []).map((link) => ({
                  type: "article" as const,
                  url: link.url,
                  title: link.title,
                }));

          const hasAnySources =
            Boolean(expedition.historical_context) ||
            Boolean(expedition.primary_source_quote) ||
            Boolean(expedition.indigenous_local_perspective) ||
            unifiedRefs.length > 0;

          return (
            <div className="space-y-4">
              {!hasAnySources ? (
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
                        {getLocalizedText(expedition, "historical_context", locale)}
                      </p>
                    </div>
                  )}

                  {expedition.primary_source_quote && (
                    <blockquote className="rounded-xl bg-gradient-to-br from-amber-950/50 to-stone-900/80 border border-amber-400/30 p-4 space-y-2 shadow-inner">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                        📜 {t.inspector.primarySourceHeading}
                      </div>
                      <p className="font-serif italic text-sm text-amber-100 leading-relaxed">
                        “{getLocalizedText(expedition, "primary_source_quote", locale)}”
                      </p>
                      {expedition.primary_source_ref && (
                        <footer className="text-[11px] text-amber-300/80 font-medium pt-1 border-t border-amber-500/15">
                          — {getLocalizedText(expedition, "primary_source_ref", locale)}
                        </footer>
                      )}
                    </blockquote>
                  )}

                  {expedition.indigenous_local_perspective && (
                    <div className="rounded-xl bg-emerald-950/25 border border-emerald-500/25 p-4 space-y-1.5">
                      <h4 className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                        🌿 Perspectiva Indígena &amp; Local
                      </h4>
                      <p className="text-xs text-emerald-50/90 leading-relaxed">
                        {getLocalizedText(expedition, "indigenous_local_perspective", locale)}
                      </p>
                    </div>
                  )}

                  {unifiedRefs.length > 0 && (
                    <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-4 space-y-2">
                      <h4 className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                        {t.inspector.bibliographyHeading}
                      </h4>
                      <ReferencesList references={unifiedRefs} />
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })()}

        {activeTab === "quiz" && (
          <QuizPanel
            expeditionId={expedition.id}
            questions={expedition.quiz ?? []}
          />
        )}
      </div>
    </section>
    {fleetModalState && (
      <Fleet3DModal
        expedition={expedition}
        initialMode={fleetModalState.mode}
        initialVesselId={fleetModalState.vesselId}
        onClose={() => setFleetModalState(null)}
      />
    )}
    </>
  );
}
