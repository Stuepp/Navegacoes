'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import FilterPanel, { FilterState } from '@/components/FilterPanel';
import ExpeditionMap from '@/components/Map';
import RangeSlider from '@/components/RangeSlider';
import * as api from '@/services/api';
import { Expedition } from '@/types/api';
import { INITIAL_EXPEDITIONS } from '@/lib/mockData';

export default function Home() {
  // Start with INITIAL_EXPEDITIONS so routes & markers are immediately visible even offline!
  const [expeditions, setExpeditions] = useState<Expedition[]>(INITIAL_EXPEDITIONS);
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'offline' | 'idle'>('idle');

  // State to hold the current filters selected in the FilterPanel
  const [activeFilters, setActiveFilters] = useState<FilterState>({
    character: '',
    characterClass: '',
    vessel: '',
    stop: '',
  });

  const [yearRange, setYearRange] = useState<{ min: number; max: number }>({
    min: 1490,
    max: 1550,
  });

  useEffect(() => {
    async function fetchAll() {
      try {
        const data = await api.fetchExpeditions();
        if (data && data.length > 0) {
          setExpeditions(data);
        }
        setConnectionStatus('connected');
      } catch (err) {
        console.warn('FastAPI backend offline, running in offline demo mode with sample expeditions.');
        setConnectionStatus('offline');
      }
    }
    fetchAll();
  }, []);

  const filteredExpeditions = useMemo(() => {
    return expeditions.filter((exp) => {
      // 1. Filter by Explorer / Character name
      if (activeFilters.character) {
        const hasChar = exp.character_links?.some((link) =>
          link.character.name.toLowerCase().includes(activeFilters.character.toLowerCase())
        );
        if (!hasChar) return false;
      }

      // 2. Filter by Character Class
      if (activeFilters.characterClass) {
        const hasClass = exp.character_links?.some((link) =>
          link.character.char_class.toLowerCase().includes(activeFilters.characterClass.toLowerCase())
        );
        if (!hasClass) return false;
      }

      // 3. Filter by Vessel name
      if (activeFilters.vessel) {
        const hasVessel = exp.vessels?.some((v) =>
          v.name.toLowerCase().includes(activeFilters.vessel.toLowerCase())
        );
        if (!hasVessel) return false;
      }

      // 4. Filter by Stop / Port location
      if (activeFilters.stop) {
        const hasStop = exp.stops?.some((s) =>
          s.location.toLowerCase().includes(activeFilters.stop.toLowerCase())
        );
        if (!hasStop) return false;
      }

      // 5. Filter by Year Range (Checks if start stop year is within slider bounds)
      if (exp.start?.data) {
        const expYear = parseInt(exp.start.data.slice(0, 4));
        if (!isNaN(expYear) && (expYear < yearRange.min || expYear > yearRange.max)) {
          return false;
        }
      }

      return true;
    });
  }, [expeditions, activeFilters, yearRange]);

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <main className="max-w-6xl mx-auto">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-4xl font-bold">Navegações</h1>
                {connectionStatus === 'connected' && (
                  <span className="text-xs px-2.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Live API Connected
                  </span>
                )}
                {connectionStatus === 'offline' && (
                  <span className="text-xs px-2.5 py-0.5 rounded bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 flex items-center gap-1.5 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-yellow-400" />
                    Offline Demo Mode
                  </span>
                )}
              </div>
              <h2 className="text-2xl text-gray-400 mt-1">Age of Discovery - Expedition Tracker</h2>
            </div>

            <Link
              href="/admin"
              className="inline-flex items-center gap-2 px-4 py-2.5 self-start sm:self-auto rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-medium border border-slate-600 text-slate-200 hover:text-white transition shadow-sm"
            >
              <span>⚙️</span>
              <span>Manage Expeditions</span>
            </Link>
          </div>

          {/* Timeline Range Slider */}
          <div className="mb-6">
            <RangeSlider
              minVal={1490}
              maxVal={1550}
              onChange={(min, max) => setYearRange({ min, max })}
            />
          </div>

          {/* Main Explorer View: Filter Panel + 3D Map */}
          <div className="flex w-full gap-6 h-150">
            {/* The Panel updates the state when filters change */}
            <FilterPanel onFilterChange={setActiveFilters} />

            {/* The Map consumes the filtered expeditions */}
            <div className="flex-1 bg-slate-800 rounded-xl overflow-hidden border border-slate-700 shadow-xl relative">
              <ExpeditionMap filters={activeFilters} expeditions={filteredExpeditions} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
