'use client';

import { useState } from "react";
import Link from "next/link";
import FilterPanel, { FilterState } from "@/components/FilterPanel";
import ExpeditionMap from "@/components/Map";
import RangeSlider from "@/components/RangeSlider";

export default function Home() {
  // State to hold the current filters selected in the FilterPanel
  const [activeFilters, setActiveFilters] = useState<FilterState>({
    character: '',
    characterClass: '',
    vessel: '',
    stop: '',
  });

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <main className="max-w-6xl mx-auto">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-4xl font-bold mb-1">Navegações</h1>
              <h2 className="text-2xl text-gray-400">Age of Discovery - Expedition Tracker</h2>
            </div>
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 px-4 py-2.5 self-start sm:self-auto rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-medium border border-slate-600 text-slate-200 hover:text-white transition shadow-sm"
            >
              <span>⚙️</span>
              <span>Manage Expeditions</span>
            </Link>
          </div>
          
          <div className="mb-6">
            <RangeSlider minVal={1490} maxVal={1550} />
          </div>

          <div className="flex w-full gap-6 h-150">
            {/* The Panel updates the state when filters change */}
            <FilterPanel onFilterChange={setActiveFilters} />
            
            {/* The Map consumes the current filters to adjust what it displays */}
            <div className="flex-1 bg-slate-800 rounded-xl overflow-hidden border border-slate-700 shadow-xl relative">
               <ExpeditionMap filters={activeFilters} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
