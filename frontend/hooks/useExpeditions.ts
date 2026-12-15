"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import * as api from "@/services/api";
import { INITIAL_EXPEDITIONS } from "@/lib/mockData";
import { getDynamicYearBounds } from "@/lib/geoUtils";
import type { Expedition, Stop } from "@/types/api";
import type { FilterState } from "@/components/FilterPanel";

export const EXPEDITIONS_CACHE_KEY = "navegacoes_expeditions";

export const EMPTY_FILTERS: FilterState = {
  expeditionName: "",
  character: "",
  characterClass: "",
  vessel: "",
  stop: "",
};

export function useExpeditions() {
  const [expeditions, setExpeditions] =
    useState<Expedition[]>(INITIAL_EXPEDITIONS);
  const [connectionStatus, setConnectionStatus] = useState<
    "connected" | "offline" | "idle"
  >("idle");
  const [activeFilters, setActiveFilters] =
    useState<FilterState>(EMPTY_FILTERS);
  const [customYearRange, setCustomYearRange] = useState<{
    min: number;
    max: number;
  } | null>(null);

  useEffect(() => {
    try {
      const cached = window.localStorage.getItem(EXPEDITIONS_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setExpeditions(parsed);
        }
      }
    } catch {
      // Ignore malformed cache
    }

    async function fetchAll() {
      try {
        const data = await api.fetchExpeditions();
        if (data && data.length > 0) {
          setExpeditions(data);
          try {
            window.localStorage.setItem(
              EXPEDITIONS_CACHE_KEY,
              JSON.stringify(data)
            );
          } catch {
            // Ignore storage quota errors
          }
        }
        setConnectionStatus("connected");
      } catch {
        console.warn(
          "FastAPI backend offline, running in offline demo mode with sample or cached expeditions."
        );
        setConnectionStatus("offline");
      }
    }

    fetchAll();
  }, []);

  const yearBounds = useMemo(
    () => getDynamicYearBounds(expeditions),
    [expeditions]
  );

  const yearRange = useMemo(() => {
    if (!customYearRange) return yearBounds;
    const min = Math.max(yearBounds.min, Math.min(customYearRange.min, yearBounds.max));
    const max = Math.min(yearBounds.max, Math.max(customYearRange.max, min));
    return { min, max };
  }, [customYearRange, yearBounds]);

  const setYearRange = useCallback(
    (next: { min: number; max: number }) => {
      if (next.min <= yearBounds.min && next.max >= yearBounds.max) {
        setCustomYearRange(null);
      } else {
        setCustomYearRange({
          min: Math.max(yearBounds.min, Math.min(next.min, next.max)),
          max: Math.min(yearBounds.max, Math.max(next.max, next.min)),
        });
      }
    },
    [yearBounds]
  );

  const filteredExpeditions = useMemo(() => {
    return expeditions.filter((exp) => {
      if (activeFilters.expeditionName) {
        const q = activeFilters.expeditionName.toLowerCase();
        const matchesName = exp.name.toLowerCase().includes(q);
        const matchesChar = exp.character_links?.some((l) =>
          l.character.name.toLowerCase().includes(q)
        );
        const matchesStop = [exp.start, ...(exp.stops || []), exp.end]
          .filter(Boolean)
          .some((s) => (s as Stop).location?.toLowerCase().includes(q));
        if (!matchesName && !matchesChar && !matchesStop) {
          return false;
        }
      }

      if (activeFilters.character) {
        const hasChar = exp.character_links?.some((link) =>
          link.character.name
            .toLowerCase()
            .includes(activeFilters.character.toLowerCase())
        );
        if (!hasChar) return false;
      }

      if (activeFilters.characterClass) {
        const hasClass = exp.character_links?.some((link) =>
          link.character.char_class
            .toLowerCase()
            .includes(activeFilters.characterClass.toLowerCase())
        );
        if (!hasClass) return false;
      }

      if (activeFilters.vessel) {
        const hasVessel = exp.vessels?.some((v) =>
          v.name.toLowerCase().includes(activeFilters.vessel.toLowerCase())
        );
        if (!hasVessel) return false;
      }

      if (activeFilters.stop) {
        const allStops = [exp.start, ...(exp.stops || []), exp.end].filter(
          Boolean
        ) as Stop[];
        const hasStop = allStops.some((s) =>
          s.location?.toLowerCase().includes(activeFilters.stop.toLowerCase())
        );
        if (!hasStop) return false;
      }

      if (exp.start?.data) {
        const expYear = parseInt(exp.start.data.slice(0, 4), 10);
        if (
          !isNaN(expYear) &&
          (expYear < yearRange.min || expYear > yearRange.max)
        ) {
          return false;
        }
      }

      return true;
    });
  }, [expeditions, activeFilters, yearRange]);

  const clearFilters = useCallback(() => {
    setActiveFilters(EMPTY_FILTERS);
    setCustomYearRange(null);
  }, []);

  return {
    expeditions,
    filteredExpeditions,
    connectionStatus,
    activeFilters,
    setActiveFilters,
    yearRange,
    setYearRange,
    yearBounds,
    clearFilters,
  };
}
