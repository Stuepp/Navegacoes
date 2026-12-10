'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import FilterPanel, { FilterState } from '@/components/FilterPanel';
import ExpeditionMap from '@/components/Map';
import RangeSlider from '@/components/RangeSlider';
import ModelViewer3D from '@/components/admin/ModelViewer3D';
import FleetViewer3D from '@/components/FleetViewer3D';
import * as api from '@/services/api';
import { Expedition, Stop, Character, Vessel } from '@/types/api';
import { INITIAL_EXPEDITIONS } from '@/lib/mockData';
import { resolveVesselModelUrl } from '@/lib/vesselModels';

export default function Home() {
  // Start with INITIAL_EXPEDITIONS so routes & markers are immediately visible even offline!
  const [expeditions, setExpeditions] = useState<Expedition[]>(INITIAL_EXPEDITIONS);
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'offline' | 'idle'>('idle');

  // Interactive Detail Modals
  const [selectedCharacterModal, setSelectedCharacterModal] = useState<{
    character: Character;
    role?: string;
  } | null>(null);
  const [selectedVesselModal, setSelectedVesselModal] = useState<Vessel | null>(null);
  const [selectedStopModal, setSelectedStopModal] = useState<Stop | null>(null);
  const [selectedFleetModal, setSelectedFleetModal] = useState<{
    expeditionName: string;
    vessels: Vessel[];
  } | null>(null);

  // State to hold the current filters selected in the FilterPanel
  const [activeFilters, setActiveFilters] = useState<FilterState>({
    expeditionName: '',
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
    // 1. Immediately check localStorage for locally saved or offline modifications
    try {
      const cached = localStorage.getItem('navegacoes_expeditions');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setExpeditions(parsed);
        }
      }
    } catch {}

    // 2. Query backend for live updates
    async function fetchAll() {
      try {
        const data = await api.fetchExpeditions();
        if (data && data.length > 0) {
          setExpeditions(data);
          try {
            localStorage.setItem('navegacoes_expeditions', JSON.stringify(data));
          } catch {}
        }
        setConnectionStatus('connected');
      } catch (err) {
        console.warn('FastAPI backend offline, running in offline demo mode with sample or cached expeditions.');
        setConnectionStatus('offline');
      }
    }
    fetchAll();
  }, []);

  const filteredExpeditions = useMemo(() => {
    return expeditions.filter((exp) => {
      // 0. Filter by Expedition Name
      if (activeFilters.expeditionName) {
        if (!exp.name.toLowerCase().includes(activeFilters.expeditionName.toLowerCase())) {
          return false;
        }
      }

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

      // 4. Filter by Stop / Port location (checks departure, intermediate stops, arrival)
      if (activeFilters.stop) {
        const allStops = [exp.start, ...(exp.stops || []), exp.end].filter(Boolean) as Stop[];
        const hasStop = allStops.some((s) =>
          s.location?.toLowerCase().includes(activeFilters.stop.toLowerCase())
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
      <main className="max-w-6xl mx-auto space-y-8">
        <div>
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
          <div className="flex flex-col lg:flex-row w-full gap-6 h-auto lg:h-150 mb-10">
            {/* The Panel updates the state when filters change */}
            <FilterPanel onFilterChange={setActiveFilters} />

            {/* The Map consumes the filtered expeditions */}
            <div className="flex-1 bg-slate-800 rounded-xl overflow-hidden border border-slate-700 shadow-xl relative min-h-125 lg:min-h-full">
              <ExpeditionMap filters={activeFilters} expeditions={filteredExpeditions} />
            </div>
          </div>

          {/* Detailed Expedition Showcase / Manifest */}
          <div className="space-y-6 pt-4 border-t border-slate-800">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-2xl font-bold text-white flex items-center gap-2">
                  <span>📜</span> Historical Expedition Manifests
                </h3>
                <p className="text-sm text-gray-400">
                  Comprehensive historical records of fleets, voyagers, and ports of call
                </p>
              </div>
              <span className="text-xs font-mono bg-slate-800 text-amber-400 px-3 py-1 rounded-full border border-slate-700 self-start sm:self-auto">
                Showing {filteredExpeditions.length} of {expeditions.length} Expedition(s)
              </span>
            </div>

            {filteredExpeditions.length === 0 ? (
              <div className="bg-slate-800/60 rounded-xl p-8 border border-slate-700 text-center space-y-2">
                <p className="text-lg font-semibold text-gray-300">No expeditions match your current filters.</p>
                <p className="text-sm text-gray-500">Try adjusting or clearing the search terms in the Filter Panel.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {filteredExpeditions.map((exp) => {
                  const startStop = exp.start || exp.stops?.find((s) => s.id === exp.start_stop_id);
                  const middleStops = (exp.stops || []).filter(
                    (s) => s.id !== exp.start_stop_id && s.id !== exp.end_stop_id
                  );
                  const endStop = exp.end || exp.stops?.find((s) => s.id === exp.end_stop_id);
                  const itinerary = [startStop, ...middleStops, endStop].filter(Boolean) as Stop[];

                  return (
                    <div
                      key={exp.id}
                      className="bg-slate-800/80 backdrop-blur-sm rounded-xl border border-slate-700 overflow-hidden shadow-xl"
                    >
                      {/* Header Banner */}
                      <div className="p-6 bg-gradient-to-r from-slate-900 via-slate-800/90 to-slate-900 border-b border-slate-700/80">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <span className="text-xs font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                                Expedition #{exp.id}
                              </span>
                              {startStop?.data && (
                                <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-gray-300 border border-slate-700">
                                  {startStop.data} {endStop?.data ? `➔ ${endStop.data}` : ''}
                                </span>
                              )}
                              {exp.route_geometry && exp.route_geometry.length > 0 && (
                                <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                                  🌊 {exp.route_geometry.length} Nautical Track Points
                                </span>
                              )}
                            </div>
                            <h4 className="text-2xl font-bold text-white tracking-tight">{exp.name}</h4>
                            <p className="text-sm text-gray-300 mt-1 max-w-3xl leading-relaxed">
                              {exp.description}
                            </p>
                          </div>

                          {/* Stats cards */}
                          <div className="flex flex-wrap md:flex-col gap-2 shrink-0">
                            <div className="bg-slate-800/90 border border-slate-700 px-3.5 py-2 rounded-lg text-xs flex items-center gap-2.5 shadow-sm">
                              <span className="text-lg">👥</span>
                              <div>
                                <div className="text-gray-400 text-[10px] uppercase font-semibold">Crew Complement</div>
                                <div className="font-bold text-amber-400 text-sm">{exp.crew_size || 0} sailors</div>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={!exp.vessels || exp.vessels.length === 0}
                              onClick={() =>
                                exp.vessels &&
                                exp.vessels.length > 0 &&
                                setSelectedFleetModal({
                                  expeditionName: exp.name,
                                  vessels: exp.vessels,
                                })
                              }
                              className="bg-slate-800/90 hover:bg-slate-700/90 disabled:opacity-60 border border-slate-700 hover:border-sky-500/60 px-3.5 py-2 rounded-lg text-xs flex items-center gap-2.5 shadow-sm transition cursor-pointer text-left"
                              title="View full fleet together in 3D"
                            >
                              <span className="text-lg">⛵</span>
                              <div>
                                <div className="text-gray-400 text-[10px] uppercase font-semibold">Armada Fleet</div>
                                <div className="font-bold text-sky-400 text-sm">
                                  {exp.vessels?.length || 0} ships {exp.vessels && exp.vessels.length > 0 ? '• View 3D' : ''}
                                </div>
                              </div>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Content Grid: Voyagers, Vessels, Stops */}
                      <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {/* 1. Voyagers & Explorers */}
                        <div className="space-y-3">
                          <h5 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center justify-between border-b border-slate-700/60 pb-2">
                            <span className="flex items-center gap-1.5">
                              <span>🧭</span> Key Voyagers ({exp.character_links?.length || 0})
                            </span>
                            <span className="text-[10px] text-gray-400 font-normal">Click for Bio</span>
                          </h5>
                          {exp.character_links && exp.character_links.length > 0 ? (
                            <div className="space-y-2.5">
                              {exp.character_links.map((link, idx) => (
                                <div
                                  key={idx}
                                  onClick={() =>
                                    setSelectedCharacterModal({
                                      character: link.character,
                                      role: link.role,
                                    })
                                  }
                                  className="bg-slate-900/60 p-3 rounded-lg border border-slate-700/60 hover:border-amber-400 hover:bg-slate-900/90 transition-all cursor-pointer group shadow-sm hover:shadow-md"
                                  title="Click to view full biography and portrait"
                                >
                                  <div className="flex items-center gap-3">
                                    {/* Character Thumbnail Portrait */}
                                    <div className="w-11 h-11 rounded-lg overflow-hidden border border-amber-500/30 bg-slate-800 shrink-0 flex items-center justify-center relative shadow-inner">
                                      {link.character.image_url ? (
                                        <img
                                          src={link.character.image_url}
                                          alt={link.character.name}
                                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                                          onError={(e) => {
                                            (e.currentTarget as HTMLElement).style.display = 'none';
                                          }}
                                        />
                                      ) : (
                                        <span className="text-xl">🧭</span>
                                      )}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center justify-between gap-1 mb-0.5">
                                        <span className="font-semibold text-sm text-white group-hover:text-amber-300 transition-colors truncate">
                                          {link.character.name}
                                        </span>
                                        <span className="text-[10px] font-medium bg-amber-500/10 text-amber-300 px-1.5 py-0.5 rounded border border-amber-500/20 shrink-0">
                                          {link.role}
                                        </span>
                                      </div>
                                      <div className="flex items-center justify-between text-[11px] text-gray-400">
                                        <span className="text-sky-300 truncate">
                                          {link.character.char_class || 'Navigator'}
                                        </span>
                                        <span className="text-[10px] text-amber-400 font-medium group-hover:underline flex items-center gap-0.5 shrink-0 ml-1">
                                          <span>Dossier</span> <span>➔</span>
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-gray-500 italic bg-slate-900/40 p-3 rounded-lg border border-slate-700/40">
                              No explorer figures linked to this expedition.
                            </p>
                          )}
                        </div>

                        {/* 2. Armada Fleet */}
                        <div className="space-y-3">
                          <h5 className="text-xs font-bold uppercase tracking-wider text-sky-400 flex items-center justify-between border-b border-slate-700/60 pb-2">
                            <span className="flex items-center gap-1.5">
                              <span>⛵</span> Armada Fleet ({exp.vessels?.length || 0})
                            </span>
                            <span className="text-[10px] text-gray-400 font-normal">Click for 3D</span>
                          </h5>
                          {exp.vessels && exp.vessels.length > 0 ? (
                            <div className="space-y-2.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedFleetModal({
                                    expeditionName: exp.name,
                                    vessels: exp.vessels || [],
                                  })
                                }
                                className="w-full py-2 px-3 rounded-lg bg-sky-600/20 hover:bg-sky-600/35 border border-sky-500/40 text-sky-300 text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
                              >
                                <span>⚓</span>
                                <span>View Full Fleet in 3D ({exp.vessels.length} ships)</span>
                              </button>
                              {exp.vessels.map((vessel) => (
                                <div
                                  key={vessel.id}
                                  onClick={() => setSelectedVesselModal(vessel)}
                                  className="bg-slate-900/60 p-3 rounded-lg border border-slate-700/60 hover:border-sky-400 hover:bg-slate-900/90 transition-all cursor-pointer group shadow-sm hover:shadow-md"
                                  title="Click to inspect interactive 3D ship model"
                                >
                                  <div className="flex items-center justify-between gap-1 mb-1">
                                    <span className="font-semibold text-sm text-white group-hover:text-sky-300 transition-colors">
                                      {vessel.name}
                                    </span>
                                    {vessel.vessel_class?.name && (
                                      <span className="text-[11px] font-medium bg-sky-500/10 text-sky-300 px-1.5 py-0.5 rounded border border-sky-500/20">
                                        {vessel.vessel_class.name}
                                      </span>
                                    )}
                                  </div>
                                  {vessel.vessel_class?.size && (
                                    <div className="text-[11px] text-gray-400 mb-1.5">
                                      Displacement: <span className="text-gray-300">{vessel.vessel_class.size}</span>
                                    </div>
                                  )}
                                  <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-[11px]">
                                    <span className="text-gray-400 text-[10px]">3D Model Ready</span>
                                    <span className="text-sky-400 font-medium group-hover:underline flex items-center gap-1 text-[11px]">
                                      <span>🎲</span> <span>Inspect 3D ➔</span>
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-gray-500 italic bg-slate-900/40 p-3 rounded-lg border border-slate-700/40">
                              No ships recorded for this armada.
                            </p>
                          )}
                        </div>

                        {/* 3. Ports of Call */}
                        <div className="space-y-3">
                          <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center justify-between border-b border-slate-700/60 pb-2">
                            <span className="flex items-center gap-1.5">
                              <span>📍</span> Ports of Call ({itinerary.length})
                            </span>
                            <span className="text-[10px] text-gray-400 font-normal">Click for Details</span>
                          </h5>
                          {itinerary.length > 0 ? (
                            <div className="relative pl-6 space-y-3 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-700">
                              {itinerary.map((stop, idx) => {
                                const isStart = idx === 0;
                                const isEnd = idx === itinerary.length - 1;
                                return (
                                  <div key={`${stop.id}-${idx}`} className="relative group">
                                    <div
                                      className={`absolute -left-6 top-1 w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center text-[8px] ${
                                        isStart
                                          ? 'bg-amber-400 border-amber-300'
                                          : isEnd
                                          ? 'bg-emerald-400 border-emerald-300'
                                          : 'bg-sky-400 border-sky-300'
                                      }`}
                                    />
                                    <div
                                      onClick={() => setSelectedStopModal(stop)}
                                      className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-700/60 hover:border-emerald-400 hover:bg-slate-900/90 transition-all cursor-pointer shadow-sm hover:shadow-md"
                                      title="Click to view port image and coordinates"
                                    >
                                      <div className="flex items-center justify-between gap-1">
                                        <span className="font-semibold text-xs text-white group-hover:text-emerald-300 transition-colors">
                                          {isStart ? '🚩 ' : isEnd ? '🏁 ' : '⚓ '}
                                          {stop.location}
                                        </span>
                                        <span className="text-[10px] font-mono text-gray-400 bg-slate-800 px-1.5 py-0.5 rounded">
                                          {stop.data}
                                        </span>
                                      </div>
                                      {stop.description && (
                                        <p className="text-[11px] text-gray-400 mt-1 leading-snug line-clamp-2">
                                          {stop.description}
                                        </p>
                                      )}
                                      <div className="text-right mt-1">
                                        <span className="text-[10px] text-emerald-400 font-medium group-hover:underline">
                                          View Port & Coordinates ➔
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-xs text-gray-500 italic bg-slate-900/40 p-3 rounded-lg border border-slate-700/40">
                              No harbors logged.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ======================================================== */}
        {/* DETAIL MODAL 1: CHARACTER (WITH PORTRAIT IMAGE & BIO)     */}
        {/* ======================================================== */}
        {selectedCharacterModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900/90">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-amber-400">
                    Explorer Dossier
                  </span>
                  <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <span>🧭</span> {selectedCharacterModal.character.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCharacterModal(null)}
                  className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-gray-400 hover:text-white flex items-center justify-center text-lg transition cursor-pointer"
                  title="Close"
                >
                  ✕
                </button>
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto space-y-5">
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
                  {/* Portrait */}
                  <div className="w-36 h-44 rounded-xl overflow-hidden border-2 border-amber-500/40 bg-slate-950 shrink-0 shadow-lg relative flex items-center justify-center">
                    {selectedCharacterModal.character.image_url ? (
                      <img
                        src={selectedCharacterModal.character.image_url}
                        alt={selectedCharacterModal.character.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <span className="text-5xl">🧭</span>
                    )}
                  </div>

                  {/* Fact Sheet */}
                  <div className="flex-1 space-y-2.5 w-full">
                    <div>
                      <div className="text-xs text-gray-400 uppercase font-semibold">Expedition Role</div>
                      <div className="text-base font-bold text-amber-400">
                        {selectedCharacterModal.role || 'Voyage Officer'}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-slate-800/80 p-2.5 rounded-lg border border-slate-700/60">
                        <span className="text-gray-400 block text-[10px] uppercase font-semibold">Age (During Voyage)</span>
                        <span className="font-semibold text-white">
                          {selectedCharacterModal.character.age > 0
                            ? `${selectedCharacterModal.character.age} years old`
                            : 'Unrecorded'}
                        </span>
                      </div>
                      <div className="bg-slate-800/80 p-2.5 rounded-lg border border-slate-700/60">
                        <span className="text-gray-400 block text-[10px] uppercase font-semibold">Gender</span>
                        <span className="font-semibold text-white">
                          {selectedCharacterModal.character.gender || 'Male'}
                        </span>
                      </div>
                      <div className="bg-slate-800/80 p-2.5 rounded-lg border border-slate-700/60 col-span-2">
                        <span className="text-gray-400 block text-[10px] uppercase font-semibold">Social Rank & Title</span>
                        <span className="font-semibold text-sky-300">
                          {selectedCharacterModal.character.char_class || 'Navigator & Explorer'}
                        </span>
                      </div>
                      {selectedCharacterModal.character.patron && (
                        <div className="bg-slate-800/80 p-2.5 rounded-lg border border-slate-700/60 col-span-2">
                          <span className="text-gray-400 block text-[10px] uppercase font-semibold">Royal Patron</span>
                          <span className="font-semibold text-amber-300 flex items-center gap-1">
                            <span>👑</span> {selectedCharacterModal.character.patron}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Historical Biography */}
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-300">
                    Historical Biography & Maritime Achievements
                  </h4>
                  <p className="text-sm text-gray-300 leading-relaxed bg-slate-950/60 p-4 rounded-xl border border-slate-800">
                    {selectedCharacterModal.character.description ||
                      'A pioneering navigator whose maritime calculations and leadership shaped the course of the Portuguese naval expansion during the Age of Discovery.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* DETAIL MODAL 2: VESSEL (WITH INTERACTIVE 3D MODEL VIEWER) */}
        {/* ======================================================== */}
        {selectedVesselModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900/90">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-sky-400">
                    Fleet Vessel Dossier
                  </span>
                  <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <span>⛵</span> {selectedVesselModal.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedVesselModal(null)}
                  className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-gray-400 hover:text-white flex items-center justify-center text-lg transition cursor-pointer"
                  title="Close"
                >
                  ✕
                </button>
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto space-y-5">
                {/* 3D Model Viewer Container */}
                <div>
                  <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
                    <span className="font-semibold text-sky-300 flex items-center gap-1.5">
                      <span>🎲</span> Interactive 3D Naval Architecture Model
                    </span>
                    <span className="text-[11px] text-gray-400">Drag to rotate • Scroll to zoom</span>
                  </div>
                  <div className="h-72 w-full rounded-xl overflow-hidden border border-slate-700 bg-slate-950 shadow-inner">
                    <ModelViewer3D
                      modelUrl={resolveVesselModelUrl(selectedVesselModal)}
                      className="h-full w-full"
                    />
                  </div>
                </div>

                {/* Vessel Specifications */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60">
                    <span className="text-gray-400 block text-[10px] uppercase font-semibold">Vessel Class</span>
                    <span className="text-sm font-bold text-white">
                      {selectedVesselModal.vessel_class?.name || 'Armada Nau'}
                    </span>
                  </div>

                  <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60">
                    <span className="text-gray-400 block text-[10px] uppercase font-semibold">Displacement / Capacity</span>
                    <span className="text-sm font-bold text-sky-400">
                      {selectedVesselModal.vessel_class?.size || 'Standard oceanic displacement'}
                    </span>
                  </div>

                  <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60 sm:col-span-2">
                    <span className="text-gray-400 block text-[10px] uppercase font-semibold">3D Model Asset Source</span>
                    <span className="font-mono text-gray-300 text-xs">
                      {resolveVesselModelUrl(selectedVesselModal)}
                    </span>
                  </div>
                </div>

                {/* Architecture Description */}
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-300">
                    Naval Architecture & Construction
                  </h4>
                  <p className="text-sm text-gray-300 leading-relaxed bg-slate-950/60 p-4 rounded-xl border border-slate-800">
                    {selectedVesselModal.vessel_class?.description ||
                      'A robust exploration vessel built of northern oak and cork-tree timber, fitted with multiple masts, square sails on main and fore, and lateen sails on the mizzen for agile maritime maneuvering.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* DETAIL MODAL 3: PORT / STOP (WITH HARBOR IMAGE & COORDS)  */}
        {/* ======================================================== */}
        {selectedStopModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900/90">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                    Port of Call & Harbor Dossier
                  </span>
                  <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <span>📍</span> {selectedStopModal.location}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedStopModal(null)}
                  className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-gray-400 hover:text-white flex items-center justify-center text-lg transition cursor-pointer"
                  title="Close"
                >
                  ✕
                </button>
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto space-y-5">
                {/* Harbor Landscape Image */}
                <div className="w-full h-48 rounded-xl overflow-hidden border border-slate-700 bg-slate-950 relative shadow-lg flex items-center justify-center">
                  {selectedStopModal.image_url ? (
                    <img
                      src={selectedStopModal.image_url}
                      alt={selectedStopModal.location}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <span className="text-5xl">⚓</span>
                  )}
                  <div className="absolute bottom-2 left-2 bg-slate-900/80 backdrop-blur-xs px-2.5 py-1 rounded text-xs text-white font-mono border border-slate-700">
                    📅 {selectedStopModal.data}
                  </div>
                </div>

                {/* Coordinates & Geographic Position */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60">
                    <span className="text-gray-400 block text-[10px] uppercase font-semibold">Geographic Latitude</span>
                    <span className="text-sm font-bold text-amber-400 font-mono">
                      {selectedStopModal.latitude.toFixed(4)}°
                    </span>
                  </div>

                  <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60">
                    <span className="text-gray-400 block text-[10px] uppercase font-semibold">Geographic Longitude</span>
                    <span className="text-sm font-bold text-sky-400 font-mono">
                      {selectedStopModal.longitude.toFixed(4)}°
                    </span>
                  </div>
                </div>

                {/* Historical Significance */}
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-300">
                    Historical Navigation Context
                  </h4>
                  <p className="text-sm text-gray-300 leading-relaxed bg-slate-950/60 p-4 rounded-xl border border-slate-800">
                    {selectedStopModal.description ||
                      'A strategic maritime harbor vital for provisioning fresh water, repairing sails, and trading spices during the Age of Discovery.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* DETAIL MODAL 4: FULL ARMADA FLEET 3D VISUALIZATION       */}
        {/* ======================================================== */}
        {selectedFleetModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-5xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
              <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900/90">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-amber-400">
                    3D Armada Formation & Scale Comparison
                  </span>
                  <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <span>⚓</span> {selectedFleetModal.expeditionName} ({selectedFleetModal.vessels.length} Vessels)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFleetModal(null)}
                  className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-gray-400 hover:text-white flex items-center justify-center text-lg transition cursor-pointer"
                  title="Close"
                >
                  ✕
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-4">
                <FleetViewer3D
                  vessels={selectedFleetModal.vessels}
                  expeditionName={selectedFleetModal.expeditionName}
                  className="h-[500px]"
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  {selectedFleetModal.vessels.map((v) => (
                    <div
                      key={v.id}
                      className="bg-slate-800/75 p-3 rounded-xl border border-slate-700/70 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-bold text-white">{v.name}</div>
                        <div className="text-[11px] text-sky-300">
                          {v.vessel_class?.name || 'Armada Vessel'}
                        </div>
                        <div className="text-[10px] font-mono text-gray-400 mt-0.5">
                          {resolveVesselModelUrl(v)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFleetModal(null);
                          setSelectedVesselModal(v);
                        }}
                        className="px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600 text-[11px] font-semibold text-amber-300 transition cursor-pointer shrink-0"
                      >
                        Inspect
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
