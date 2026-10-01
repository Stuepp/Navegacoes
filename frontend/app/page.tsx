'use client';

import { useState } from "react";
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
          <h1 className="text-4xl font-bold mb-2">Navegações</h1>
          <h2 className="text-3xl text-gray-400 mb-8">Age of Discovery - Expedition Tracker</h2>
          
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
