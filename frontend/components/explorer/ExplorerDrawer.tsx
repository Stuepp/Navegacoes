"use client";

import type { Expedition } from "@/types/api";
import type { FilterState } from "@/components/FilterPanel";
import type { Locale, TranslationDict } from "@/lib/i18n";
import { getLocalizedText } from "@/lib/localizeEntity";

interface ExplorerDrawerProps {
  t: TranslationDict;
  locale?: Locale;
  isOpen: boolean;
  onClose: () => void;
  expeditions: Expedition[];
  selectedExpeditionId: number | null;
  onSelectExpedition: (id: number) => void;
  activeFilters: FilterState;
  onFilterChange: (filters: FilterState) => void;
  yearBounds: { min: number; max: number };
  yearRange: { min: number; max: number };
  onYearRangeChange: (min: number, max: number) => void;
  onClearFilters: () => void;
  visibleExpeditionIds?: number[] | null;
  onToggleExpeditionVisibility?: (id: number) => void;
  onShowAllRoutes?: () => void;
  onHideAllRoutes?: () => void;
}

export default function ExplorerDrawer({
  t,
  locale = "pt-BR",
  isOpen,
  onClose,
  expeditions,
  selectedExpeditionId,
  onSelectExpedition,
  activeFilters,
  onFilterChange,
  yearBounds,
  yearRange,
  onYearRangeChange,
  onClearFilters,
  visibleExpeditionIds = null,
  onToggleExpeditionVisibility,
  onShowAllRoutes,
  onHideAllRoutes,
}: ExplorerDrawerProps) {
  if (!isOpen) return null;

  const isAllVisible =
    visibleExpeditionIds === null ||
    (expeditions.length > 0 &&
      expeditions.every((exp) => visibleExpeditionIds.includes(exp.id)));
  const visibleCount =
    visibleExpeditionIds === null
      ? expeditions.length
      : expeditions.filter((exp) => visibleExpeditionIds.includes(exp.id)).length;

  const hasActiveFilters =
    Boolean(activeFilters.expeditionName) ||
    Boolean(activeFilters.character) ||
    Boolean(activeFilters.characterClass) ||
    Boolean(activeFilters.vessel) ||
    Boolean(activeFilters.stop) ||
    yearRange.min > yearBounds.min ||
    yearRange.max < yearBounds.max;

  const updateFilter = (key: keyof FilterState, value: string) => {
    onFilterChange({ ...activeFilters, [key]: value });
  };

  return (
    <aside
      aria-label={t.drawer.title}
      className="fixed left-3 right-3 top-28 sm:top-20 sm:right-auto sm:w-88 max-h-[calc(100vh-14.5rem)] sm:max-h-[calc(100vh-13.5rem)] z-20 flex flex-col rounded-2xl bg-slate-950/80 backdrop-blur-md border border-amber-500/20 shadow-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-amber-500/15 px-4 py-3">
        <div>
          <h2 className="font-serif text-lg font-bold text-amber-100">
            {t.drawer.title}
          </h2>
          <p className="text-xs text-slate-400">
            {expeditions.length} {t.drawer.expeditionsCount}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 px-2.5 py-1 text-[11px] font-medium text-amber-300 transition cursor-pointer"
            >
              {t.drawer.clearFilters}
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

      {/* Filters Section */}
      <div className="border-b border-amber-500/15 px-4 py-3 space-y-3 bg-slate-900/40">
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={activeFilters.character}
            onChange={(e) => updateFilter("character", e.target.value)}
            placeholder={t.drawer.personLabel}
            className="w-full rounded-lg bg-slate-900/80 border border-slate-700/80 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500/50"
          />
          <input
            type="text"
            value={activeFilters.stop}
            onChange={(e) => updateFilter("stop", e.target.value)}
            placeholder={t.drawer.stopPlaceholder}
            className="w-full rounded-lg bg-slate-900/80 border border-slate-700/80 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500/50"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <select
            value={activeFilters.characterClass}
            onChange={(e) => updateFilter("characterClass", e.target.value)}
            aria-label={t.drawer.nationLabel}
            className="w-full rounded-lg bg-slate-900/80 border border-slate-700/80 px-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500/50"
          >
            <option value="">{t.drawer.allPeople}</option>
            <option value="Navigator">{t.drawer.roles.Navigator}</option>
            <option value="Explorer">{t.drawer.roles.Explorer}</option>
            <option value="Admiral">{t.drawer.roles.Admiral}</option>
            <option value="Monarch">{t.drawer.roles.Monarch}</option>
            <option value="Cartographer">{t.drawer.roles.Cartographer}</option>
          </select>

          <input
            type="text"
            value={activeFilters.vessel}
            onChange={(e) => updateFilter("vessel", e.target.value)}
            placeholder={t.drawer.vesselPlaceholder}
            className="w-full rounded-lg bg-slate-900/80 border border-slate-700/80 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500/50"
          />
        </div>

        {/* Active filter chips */}
        {hasActiveFilters && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {activeFilters.expeditionName && (
              <button
                type="button"
                onClick={() => updateFilter("expeditionName", "")}
                className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] text-amber-200 cursor-pointer"
              >
                “{activeFilters.expeditionName}” ✕
              </button>
            )}
            {activeFilters.character && (
              <button
                type="button"
                onClick={() => updateFilter("character", "")}
                className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] text-amber-200 cursor-pointer"
              >
                {activeFilters.character} ✕
              </button>
            )}
            {activeFilters.stop && (
              <button
                type="button"
                onClick={() => updateFilter("stop", "")}
                className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] text-amber-200 cursor-pointer"
              >
                {activeFilters.stop} ✕
              </button>
            )}
            {activeFilters.vessel && (
              <button
                type="button"
                onClick={() => updateFilter("vessel", "")}
                className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] text-amber-200 cursor-pointer"
              >
                {activeFilters.vessel} ✕
              </button>
            )}
          </div>
        )}
      </div>

      {/* Route Visibility Controls */}
      {expeditions.length > 0 && onToggleExpeditionVisibility && (
        <div className="flex items-center justify-between gap-2 border-b border-amber-500/15 px-4 py-2 bg-slate-900/60 text-[11px]">
          <span className="text-slate-400 font-mono">
            {visibleCount}/{expeditions.length} {t.drawer.visibleOnMap}
          </span>
          <div className="flex items-center gap-1.5">
            {onShowAllRoutes && (
              <button
                type="button"
                onClick={onShowAllRoutes}
                className={`rounded-md px-2 py-0.5 font-medium border transition cursor-pointer ${
                  isAllVisible
                    ? "bg-amber-500/20 border-amber-500/40 text-amber-200"
                    : "bg-slate-800/80 border-slate-700 text-slate-300 hover:text-amber-200"
                }`}
              >
                {t.drawer.showAllRoutes}
              </button>
            )}
            {onHideAllRoutes && visibleCount > 0 && (
              <button
                type="button"
                onClick={onHideAllRoutes}
                className="rounded-md px-2 py-0.5 font-medium bg-slate-800/80 border border-slate-700 text-slate-400 hover:text-slate-200 transition cursor-pointer"
              >
                {t.drawer.hideAllRoutes}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Expedition List */}
      <div className="flex-1 min-h-0 overflow-y-auto atlas-scrollbar p-3 space-y-2">
        {expeditions.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-center text-xs text-slate-400">
            {t.drawer.noResults}
          </div>
        ) : (
          expeditions.map((exp) => {
            const isSelected = exp.id === selectedExpeditionId;
            const isVisibleOnMap =
              visibleExpeditionIds === null ||
              visibleExpeditionIds.includes(exp.id);
            const startYear = exp.start?.data?.slice(0, 4) ?? "—";
            const endYear = exp.end?.data?.slice(0, 4) ?? "—";
            const stopCount =
              (exp.start ? 1 : 0) +
              (exp.stops?.length ?? 0) +
              (exp.end ? 1 : 0);

            return (
              <div
                key={exp.id}
                className={`w-full rounded-xl p-3 border transition flex items-start gap-2.5 ${
                  isSelected
                    ? "bg-amber-500/15 border-amber-400/60 shadow-lg shadow-amber-500/10"
                    : "bg-slate-900/60 border-slate-800/80 hover:border-amber-500/30 hover:bg-slate-900/90"
                }`}
              >
                {onToggleExpeditionVisibility && (
                  <input
                    type="checkbox"
                    checked={isVisibleOnMap}
                    onChange={() => onToggleExpeditionVisibility(exp.id)}
                    aria-label={t.drawer.toggleRouteVisibility}
                    title={t.drawer.toggleRouteVisibility}
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded accent-amber-500 cursor-pointer"
                  />
                )}
                <button
                  type="button"
                  onClick={() => onSelectExpedition(exp.id)}
                  className="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-serif text-sm font-semibold text-amber-50 leading-snug">
                      {getLocalizedText(exp, "name", locale)}
                    </h3>
                    <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                      {startYear}–{endYear}
                    </span>
                  </div>

                  {exp.start?.location && exp.end?.location && (
                    <p className="mt-1 text-[11px] text-slate-400 truncate">
                      {getLocalizedText(exp.start, "location", locale)} →{" "}
                      {getLocalizedText(exp.end, "location", locale)}
                    </p>
                  )}

                  <div className="mt-2 flex items-center gap-3 text-[10px] text-slate-400">
                    <span>⚓ {stopCount}</span>
                    <span>⛵ {exp.vessels?.length ?? 0}</span>
                    {exp.crew_size ? <span>👥 {exp.crew_size}</span> : null}
                  </div>
                </button>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
