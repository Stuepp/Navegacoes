"use client";

import { useEffect, useMemo, useState } from "react";
import ExpeditionMap from "@/components/Map";
import TopBar from "@/components/explorer/TopBar";
import ExplorerDrawer from "@/components/explorer/ExplorerDrawer";
import ExpeditionInspector from "@/components/explorer/ExpeditionInspector";
import { useExpeditions } from "@/hooks/useExpeditions";
import { useLocale } from "@/hooks/useLocale";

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

  const [isDrawerOpen, setIsDrawerOpen] = useState(true);
  const [selectedExpeditionId, setSelectedExpeditionId] = useState<
    number | null
  >(null);

  const selectedExpedition = useMemo(
    () => expeditions.find((e) => e.id === selectedExpeditionId) ?? null,
    [expeditions, selectedExpeditionId]
  );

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
          expeditions={filteredExpeditions}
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
      />

      {/* Collapsible Left Explorer & Filters Drawer */}
      <ExplorerDrawer
        t={t}
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        expeditions={filteredExpeditions}
        selectedExpeditionId={selectedExpeditionId}
        onSelectExpedition={(id) => setSelectedExpeditionId(id)}
        activeFilters={activeFilters}
        onFilterChange={setActiveFilters}
        yearBounds={yearBounds}
        yearRange={yearRange}
        onYearRangeChange={(min, max) => setYearRange({ min, max })}
        onClearFilters={clearFilters}
      />

      {/* Right Slide-Over Expedition Inspector */}
      <ExpeditionInspector
        t={t}
        expedition={selectedExpedition}
        onClose={() => setSelectedExpeditionId(null)}
      />
    </main>
  );
}
