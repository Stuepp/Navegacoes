"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ExpeditionMap from "@/components/Map";
import TopBar from "@/components/explorer/TopBar";
import ExplorerDrawer from "@/components/explorer/ExplorerDrawer";
import ExpeditionInspector, {
  type InspectorTab,
} from "@/components/explorer/ExpeditionInspector";
import TimelineBar, {
  type PlaybackSpeed,
} from "@/components/explorer/TimelineBar";
import PresentationOverlay from "@/components/explorer/PresentationOverlay";
import CrossLinkDrawer, {
  type CrossLinkQuery,
} from "@/components/explorer/CrossLinkDrawer";
import CompareModal from "@/components/explorer/CompareModal";
import EntityDetailModal, {
  type DetailEntity,
} from "@/components/explorer/EntityDetailModal";
import { useExpeditions } from "@/hooks/useExpeditions";
import { useLocale } from "@/hooks/useLocale";
import { useStudyNotes } from "@/hooks/useStudyNotes";
import {
  calculateBearingDegrees,
  getExpeditionProgressCoords,
  interpolateRoutePoint,
} from "@/lib/geoUtils";
import { INITIAL_TERRITORIES } from "@/lib/mockData";
import { fetchTerritories } from "@/services/api";
import type { HistoricalTerritory, Stop } from "@/types/api";

export default function Home() {
  const { locale, toggleLocale, t } = useLocale();
  const {
    expeditions,
    filteredExpeditions,
    connectionStatus,
    activeFilters,
    setActiveFilters,
    yearRange,
    setYearRange,
    yearBounds,
    clearFilters,
  } = useExpeditions();

  const {
    isFavorite,
    toggleFavorite,
    getNote,
    setNote,
    exportNoteMarkdown,
  } = useStudyNotes();
  const [crossLinkQuery, setCrossLinkQuery] = useState<CrossLinkQuery | null>(
    null
  );
  const [detailEntity, setDetailEntity] = useState<DetailEntity | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareIds, setCompareIds] = useState<[number | null, number | null]>([
    null,
    null,
  ]);

  const [isDrawerOpen, setIsDrawerOpen] = useState(true);
  const [selectedExpeditionId, setSelectedExpeditionId] = useState<
    number | null
  >(null);
  const [visibleExpeditionIds, setVisibleExpeditionIds] = useState<
    number[] | null
  >(null);
  const [focusRequestKey, setFocusRequestKey] = useState(0);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("overview");
  const [highlightedStopId, setHighlightedStopId] = useState<number | null>(
    null
  );
  const [projection, setProjection] = useState<"globe" | "mercator">("globe");
  const [classroomMode, setClassroomMode] = useState(false);
  const [classroomFocusedStop, setClassroomFocusedStop] = useState<Stop | null>(null);
  const [flyToTarget, setFlyToTarget] = useState<{
    longitude: number;
    latitude: number;
    zoom?: number;
    key: number;
  } | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeed>(1);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const lastFrameTimeRef = useRef<number | null>(null);
  const [territories, setTerritories] = useState<HistoricalTerritory[]>(INITIAL_TERRITORIES);

  useEffect(() => {
    let active = true;
    fetchTerritories()
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setTerritories(data);
        }
      })
      .catch(() => {
        // Keep INITIAL_TERRITORIES offline fallback
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedExpedition = useMemo(
    () => expeditions.find((e) => e.id === selectedExpeditionId) ?? null,
    [expeditions, selectedExpeditionId]
  );

  const playbackCoords = useMemo(
    () => getExpeditionProgressCoords(selectedExpedition),
    [selectedExpedition]
  );

  const playbackState = useMemo(() => {
    if (!selectedExpedition || playbackCoords.length < 2) {
      return { coord: null as [number, number] | null, bearing: 0 };
    }
    if (!isPlaying && playbackProgress === 0) {
      return { coord: null as [number, number] | null, bearing: 0 };
    }
    const point = interpolateRoutePoint(playbackCoords, playbackProgress);
    if (!point) {
      return { coord: null as [number, number] | null, bearing: 0 };
    }
    const p1 = playbackCoords[point.segmentIndex];
    const p2 = playbackCoords[point.segmentIndex + 1];
    const bearing =
      p1 && p2
        ? calculateBearingDegrees([p1[0], p1[1]], [p2[0], p2[1]])
        : 0;
    return { coord: point.coord, bearing };
  }, [selectedExpedition, playbackCoords, isPlaying, playbackProgress]);

  const playbackCoord = playbackState.coord;
  const playbackBearing = playbackState.bearing;

  const activeYear = useMemo(() => {
    if (selectedExpedition) {
      const startYear = Number(selectedExpedition.start?.data?.slice(0, 4));
      const endYear = Number(selectedExpedition.end?.data?.slice(0, 4));
      if (Number.isFinite(startYear) && startYear > 0) {
        if ((isPlaying || playbackProgress > 0) && Number.isFinite(endYear) && endYear >= startYear) {
          return Math.round(startYear + (endYear - startYear) * playbackProgress);
        }
        return startYear;
      }
    }
    return Math.round((yearRange.min + yearRange.max) / 2);
  }, [selectedExpedition, isPlaying, playbackProgress, yearRange.min, yearRange.max]);

  useEffect(() => {
    setIsPlaying(false);
    setPlaybackProgress(0);
    lastFrameTimeRef.current = null;
  }, [selectedExpeditionId]);

  // Hydrate classroom / expedition query params on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("classroom") === "1") {
      setClassroomMode(true);
      setIsDrawerOpen(false);
    }
    const expParam = params.get("expedition");
    if (expParam) {
      const parsedId = Number(expParam);
      if (Number.isFinite(parsedId) && parsedId > 0) {
        setSelectedExpeditionId(parsedId);
      }
    }
  }, []);

  // Keep URL query params synced for shareable classroom links
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (classroomMode) {
      url.searchParams.set("classroom", "1");
    } else {
      url.searchParams.delete("classroom");
    }
    if (selectedExpeditionId !== null) {
      url.searchParams.set("expedition", String(selectedExpeditionId));
    } else {
      url.searchParams.delete("expedition");
    }
    window.history.replaceState({}, "", url.toString());
  }, [classroomMode, selectedExpeditionId]);

  useEffect(() => {
    if (!isPlaying || playbackCoords.length < 2) {
      lastFrameTimeRef.current = null;
      return;
    }

    let rafId = 0;
    // 70% of previous 18,000ms base speed so 1x playback is calmer and easier to follow
    const BASE_DURATION_MS = Math.round(18000 / 0.7);

    const tick = (now: number) => {
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now;
      }
      const deltaMs = now - lastFrameTimeRef.current;
      lastFrameTimeRef.current = now;

      setPlaybackProgress((prev) => {
        const next = prev + (deltaMs * playbackSpeed) / BASE_DURATION_MS;
        if (next >= 1) {
          setIsPlaying(false);
          return 1;
        }
        return next;
      });

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      lastFrameTimeRef.current = null;
    };
  }, [isPlaying, playbackSpeed, playbackCoords.length]);

  const mapExpeditions = useMemo(() => {
    if (visibleExpeditionIds === null) return filteredExpeditions;
    const allowed = new Set(visibleExpeditionIds);
    if (compareOpen) {
      if (compareIds[0] !== null) allowed.add(compareIds[0]);
      if (compareIds[1] !== null) allowed.add(compareIds[1]);
    }
    return filteredExpeditions.filter((exp) => allowed.has(exp.id));
  }, [filteredExpeditions, visibleExpeditionIds, compareOpen, compareIds]);

  const handleToggleExpeditionVisibility = (id: number) => {
    setVisibleExpeditionIds((prev) => {
      if (prev === null) {
        return filteredExpeditions.map((e) => e.id).filter((eid) => eid !== id);
      }
      return prev.includes(id)
        ? prev.filter((eid) => eid !== id)
        : [...prev, id];
    });
  };

  const handleSelectExpedition = (id: number) => {
    setSelectedExpeditionId(id);
    setVisibleExpeditionIds((prev) => {
      if (prev === null || prev.includes(id)) return prev;
      return [...prev, id];
    });
    setInspectorTab("overview");
    setHighlightedStopId(null);
    setFocusRequestKey((k) => k + 1);
  };

  const handleSelectStop = (stop: Stop, expeditionId?: number) => {
    if (expeditionId !== undefined) {
      setSelectedExpeditionId(expeditionId);
    }
    setHighlightedStopId(stop.id);
    setInspectorTab("itinerary");
  };

  // Close inspector (or drawer on narrow screens) with Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedExpeditionId !== null) {
          setSelectedExpeditionId(null);
        } else if (isDrawerOpen) {
          setIsDrawerOpen(false);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedExpeditionId, isDrawerOpen]);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-slate-950 text-slate-100">
      {/* Fullscreen Interactive Map */}
      <div className="absolute inset-0">
        <ExpeditionMap
          filters={activeFilters}
          expeditions={mapExpeditions}
          selectedExpeditionId={selectedExpeditionId}
          focusRequestKey={focusRequestKey}
          onSelectExpedition={handleSelectExpedition}
          onSelectStop={handleSelectStop}
          projection={projection}
          onProjectionChange={setProjection}
          playbackCoord={playbackCoord}
          playbackBearing={playbackBearing}
          flyToTarget={flyToTarget}
          compareIds={compareOpen ? compareIds : null}
          isInspectorOpen={Boolean(selectedExpedition && !classroomMode)}
          locale={locale}
          territories={territories}
          activeYear={activeYear}
          classroomFocusedStop={classroomMode ? classroomFocusedStop : null}
        />
      </div>

      {/* Floating Top Bar */}
      <TopBar
        t={t}
        locale={locale}
        onToggleLocale={toggleLocale}
        searchQuery={activeFilters.expeditionName}
        onSearchChange={(value) =>
          setActiveFilters({ ...activeFilters, expeditionName: value })
        }
        isDrawerOpen={isDrawerOpen}
        onToggleDrawer={() => setIsDrawerOpen((prev) => !prev)}
        connectionStatus={connectionStatus}
        projection={projection}
        onToggleProjection={() =>
          setProjection((p) => (p === "globe" ? "mercator" : "globe"))
        }
        classroomMode={classroomMode}
        onToggleClassroomMode={() =>
          setClassroomMode((prev) => {
            if (prev) setClassroomFocusedStop(null);
            return !prev;
          })
        }
        compareMode={compareOpen}
        onToggleCompare={() => {
          setCompareOpen((prev) => {
            const next = !prev;
            if (next && compareIds[0] === null && expeditions.length > 0) {
              setCompareIds([
                selectedExpeditionId ?? expeditions[0]?.id ?? null,
                expeditions[1]?.id ?? null,
              ]);
            }
            return next;
          });
        }}
      />

      {!classroomMode && (
        <>
          {/* Collapsible Left Explorer & Filters Drawer */}
          <ExplorerDrawer
            t={t}
            locale={locale}
            isOpen={isDrawerOpen}
            onClose={() => setIsDrawerOpen(false)}
            expeditions={filteredExpeditions}
            selectedExpeditionId={selectedExpeditionId}
            onSelectExpedition={handleSelectExpedition}
            activeFilters={activeFilters}
            onFilterChange={setActiveFilters}
            yearBounds={yearBounds}
            yearRange={yearRange}
            onYearRangeChange={(min, max) => setYearRange({ min, max })}
            onClearFilters={clearFilters}
            visibleExpeditionIds={visibleExpeditionIds}
            onToggleExpeditionVisibility={handleToggleExpeditionVisibility}
            onShowAllRoutes={() => setVisibleExpeditionIds(null)}
            onHideAllRoutes={() => setVisibleExpeditionIds([])}
          />

          {/* Right Slide-Over Expedition Inspector */}
          <ExpeditionInspector
            t={t}
            locale={locale}
            expedition={selectedExpedition}
            allExpeditions={expeditions}
            onClose={() => setSelectedExpeditionId(null)}
            onFocusMap={() => setFocusRequestKey((k) => k + 1)}
            onSelectExpedition={handleSelectExpedition}
            requestedTab={inspectorTab}
            highlightedStopId={highlightedStopId}
            onCrossLink={setCrossLinkQuery}
            onOpenDetail={setDetailEntity}
            isFavorite={
              selectedExpedition ? isFavorite(selectedExpedition.id) : false
            }
            onToggleFavorite={toggleFavorite}
            studyNote={selectedExpedition ? getNote(selectedExpedition.id) : ""}
            onChangeStudyNote={setNote}
            onExportNoteMarkdown={exportNoteMarkdown}
          />

          <CrossLinkDrawer
            t={t}
            query={crossLinkQuery}
            expeditions={expeditions}
            onSelectExpedition={handleSelectExpedition}
            onOpenDetail={setDetailEntity}
            onClose={() => setCrossLinkQuery(null)}
          />

          <EntityDetailModal
            detail={detailEntity}
            allExpeditions={expeditions}
            locale={locale}
            onClose={() => setDetailEntity(null)}
            onSelectExpedition={(exp) => handleSelectExpedition(exp.id)}
            onSwitchToPatron={(patron) =>
              setDetailEntity({ kind: "patron", entity: patron })
            }
          />

          <CompareModal
            t={t}
            isOpen={compareOpen}
            expeditions={expeditions}
            compareIds={compareIds}
            onChangeCompareIds={setCompareIds}
            onClose={() => setCompareOpen(false)}
          />

          {/* Dynamic Floating Timeline & Route Playback */}
          <TimelineBar
            t={t}
            yearBounds={yearBounds}
            yearRange={yearRange}
            onYearRangeChange={(min, max) => setYearRange({ min, max })}
            selectedExpedition={selectedExpedition}
            isPlaying={isPlaying}
            onTogglePlay={() => {
              if (playbackProgress >= 1) setPlaybackProgress(0);
              setIsPlaying((prev) => !prev);
            }}
            onResetPlayback={() => {
              setIsPlaying(false);
              setPlaybackProgress(0);
            }}
            playbackProgress={playbackProgress}
            onSeekPlayback={(p) => {
              setIsPlaying(false);
              setPlaybackProgress(p);
            }}
            playbackSpeed={playbackSpeed}
            onChangeSpeed={setPlaybackSpeed}
          />
        </>
      )}

      {classroomMode && (
        <PresentationOverlay
          t={t}
          locale={locale}
          expeditions={filteredExpeditions}
          selectedExpedition={selectedExpedition}
          onSelectExpedition={handleSelectExpedition}
          onFlyToStop={(stop) => {
            setClassroomFocusedStop(stop);
            setFlyToTarget({
              longitude: stop.longitude,
              latitude: stop.latitude,
              zoom: 4.5,
              key: Date.now(),
            });
          }}
          onExitClassroomMode={() => {
            setClassroomMode(false);
            setClassroomFocusedStop(null);
          }}
        />
      )}
    </main>
  );
}
