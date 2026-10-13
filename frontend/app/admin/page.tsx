'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Stop,
  StopCreate,
  Character,
  CharacterCreate,
  Vessel,
  VesselCreate,
  VesselClass,
  VesselClassCreate,
  Expedition,
  ExpeditionCreate,
} from '@/types/api';
import * as api from '@/services/api';

import StopsManager from '@/components/admin/StopsManager';
import CharactersManager from '@/components/admin/CharactersManager';
import VesselsManager from '@/components/admin/VesselsManager';
import ExpeditionsManager from '@/components/admin/ExpeditionsManager';
import {
  INITIAL_STOPS,
  INITIAL_CLASSES,
  INITIAL_VESSELS,
  INITIAL_CHARACTERS,
  INITIAL_EXPEDITIONS,
} from '@/lib/mockData';

type TabType = 'expeditions' | 'characters' | 'vessels' | 'stops';

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<TabType>('expeditions');

  // Main State
  const [stops, setStops] = useState<Stop[]>(INITIAL_STOPS);
  const [characters, setCharacters] = useState<Character[]>(INITIAL_CHARACTERS);
  const [vesselClasses, setVesselClasses] = useState<VesselClass[]>(INITIAL_CLASSES);
  const [vessels, setVessels] = useState<Vessel[]>(INITIAL_VESSELS);
  const [expeditions, setExpeditions] = useState<Expedition[]>(INITIAL_EXPEDITIONS);

  const [isLoading, setIsLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'offline' | 'idle'>('idle');
  const [notification, setNotification] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  // ==========================================
  // INITIAL DATA LOAD FROM FASTAPI BACKEND
  // ==========================================
  const loadAllData = useCallback(async () => {
    // 1. Check localStorage first for instant offline fallback
    try {
      const cached = localStorage.getItem('navegacoes_expeditions');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setExpeditions(parsed);
        }
      }
    } catch {}

    try {
      setIsLoading(true);
      const [stopsData, charsData, classesData, vesselsData, expsData] = await Promise.all([
        api.fetchStops(),
        api.fetchCharacters(),
        api.fetchVesselClasses(),
        api.fetchVessels(),
        api.fetchExpeditions(),
      ]);

      // If backend returns lists, update state; otherwise keep fallback
      setStops(stopsData.length > 0 ? stopsData : INITIAL_STOPS);
      setCharacters(charsData.length > 0 ? charsData : INITIAL_CHARACTERS);
      setVesselClasses(classesData.length > 0 ? classesData : INITIAL_CLASSES);
      setVessels(vesselsData.length > 0 ? vesselsData : INITIAL_VESSELS);
      if (expsData.length > 0) {
        setExpeditions(expsData);
        try {
          localStorage.setItem('navegacoes_expeditions', JSON.stringify(expsData));
        } catch {}
      }

      setConnectionStatus('connected');
    } catch (err: unknown) {
      console.warn('FastAPI backend unreachable, keeping local state:', err);
      setConnectionStatus('offline');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // ==========================================
  // STOPS HANDLERS
  // ==========================================
  const handleAddStop = async (stopData: StopCreate) => {
    try {
      const created = await api.createStop(stopData);
      setStops((prev) => [...prev, created]);
      showToast(`Stop "${created.location}" saved to backend!`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('Error creating stop:', err);
      // Local fallback
      const fallbackStop: Stop = { id: Date.now(), ...stopData };
      setStops((prev) => [...prev, fallbackStop]);
      showToast(`Saved locally (backend unreachable: ${message})`);
    }
  };

  const handleUpdateStop = async (id: number, stopData: StopCreate) => {
    try {
      const updated = await api.updateStop(id, stopData);
      setStops((prev) => prev.map((s) => (s.id === id ? updated : s)));
      showToast(`Stop #${id} updated!`);
    } catch (err: unknown) {
      console.error('Error updating stop:', err);
      setStops((prev) => prev.map((s) => (s.id === id ? { ...s, ...stopData } : s)));
      showToast(`Stop #${id} updated locally.`);
    }
  };

  const handleDeleteStop = async (id: number) => {
    try {
      await api.deleteStop(id);
      setStops((prev) => prev.filter((s) => s.id !== id));
      showToast(`Stop #${id} deleted.`);
    } catch (err: unknown) {
      console.error('Error deleting stop:', err);
      setStops((prev) => prev.filter((s) => s.id !== id));
      showToast(`Stop #${id} deleted locally.`);
    }
  };

  // ==========================================
  // CHARACTERS HANDLERS
  // ==========================================
  const handleAddCharacter = async (charData: CharacterCreate) => {
    try {
      const created = await api.createCharacter(charData);
      setCharacters((prev) => [...prev, created]);
      showToast(`Character "${created.name}" saved to backend!`);
    } catch (err: unknown) {
      console.error('Error creating character:', err);
      const fallbackChar: Character = { id: Date.now(), ...charData };
      setCharacters((prev) => [...prev, fallbackChar]);
      showToast(`Character "${charData.name}" saved locally.`);
    }
  };

  const handleUpdateCharacter = async (id: number, charData: CharacterCreate) => {
    try {
      const updated = await api.updateCharacter(id, charData);
      setCharacters((prev) => prev.map((c) => (c.id === id ? updated : c)));
      showToast(`Character #${id} updated!`);
    } catch (err: unknown) {
      console.error('Error updating character:', err);
      setCharacters((prev) => prev.map((c) => (c.id === id ? { ...c, ...charData } : c)));
      showToast(`Character #${id} updated locally.`);
    }
  };

  const handleDeleteCharacter = async (id: number) => {
    try {
      await api.deleteCharacter(id);
      setCharacters((prev) => prev.filter((c) => c.id !== id));
      showToast(`Character #${id} deleted.`);
    } catch (err: unknown) {
      console.error('Error deleting character:', err);
      setCharacters((prev) => prev.filter((c) => c.id !== id));
      showToast(`Character #${id} deleted locally.`);
    }
  };

  // ==========================================
  // VESSELS & CLASSES HANDLERS
  // ==========================================
  const handleAddVessel = async (vesselData: VesselCreate) => {
    try {
      const created = await api.createVessel(vesselData);
      const vClass = vesselClasses.find((c) => c.id === created.vessel_class_id);
      const completeVessel: Vessel = {
        ...created,
        vessel_class: created.vessel_class || vClass,
      };
      setVessels((prev) => [...prev, completeVessel]);
      showToast(`Vessel "${completeVessel.name}" registered!`);
    } catch (err: unknown) {
      console.error('Error registering vessel:', err);
      const vClass = vesselClasses.find((c) => c.id === vesselData.vessel_class_id);
      const fallbackVessel: Vessel = {
        id: Date.now(),
        ...vesselData,
        vessel_class: vClass,
      };
      setVessels((prev) => [...prev, fallbackVessel]);
      showToast(`Vessel "${vesselData.name}" registered locally.`);
    }
  };

  const handleAddVesselClass = async (classData: VesselClassCreate) => {
    try {
      const created = await api.createVesselClass(classData);
      setVesselClasses((prev) => [...prev, created]);
      showToast(`Vessel Class "${created.name}" created!`);
    } catch (err: unknown) {
      console.error('Error creating vessel class:', err);
      const fallbackClass: VesselClass = { id: Date.now(), ...classData };
      setVesselClasses((prev) => [...prev, fallbackClass]);
      showToast(`Vessel Class created locally.`);
    }
  };

  // ==========================================
  // EXPEDITIONS HANDLERS
  // ==========================================
  const handleAddExpedition = async (expData: ExpeditionCreate, intermediateStopIds?: number[]) => {
    try {
      // 1. Create base expedition
      const createdExp = await api.createExpedition(expData);

      // 2. Attach selected intermediate stops
      if (intermediateStopIds && intermediateStopIds.length > 0) {
        for (const stopId of intermediateStopIds) {
          try {
            await api.addStopToExpedition(createdExp.id, stopId);
          } catch (stopErr: unknown) {
            console.warn(`Failed to attach stop #${stopId}:`, stopErr);
          }
        }
      }

      // 3. Re-fetch all expeditions to reflect populated relations
      const refreshed = await api.fetchExpeditions();
      if (refreshed.length > 0) {
        setExpeditions(refreshed);
        try { localStorage.setItem('navegacoes_expeditions', JSON.stringify(refreshed)); } catch {}
      } else {
        setExpeditions((prev) => {
          const updated = [...prev, createdExp];
          try { localStorage.setItem('navegacoes_expeditions', JSON.stringify(updated)); } catch {}
          return updated;
        });
      }
      showToast(`Expedition "${createdExp.name}" created!`);
    } catch (err: unknown) {
      console.warn('Backend unavailable, creating expedition locally:', err);
      // Fallback local addition
      const startStop = stops.find((s) => s.id === expData.start_stop_id);
      const endStop = stops.find((s) => s.id === expData.end_stop_id);
      const middleStops = (intermediateStopIds || [])
        .map((sid) => stops.find((s) => s.id === sid))
        .filter(Boolean) as Stop[];

      const routeStops: Stop[] = [];
      if (startStop) routeStops.push(startStop);
      routeStops.push(...middleStops);
      if (endStop && endStop.id !== startStop?.id) routeStops.push(endStop);

      const fallbackExp: Expedition = {
        id: Date.now(),
        ...expData,
        stops: routeStops,
        vessels: [],
        character_links: [],
      };
      setExpeditions((prev) => {
        const updated = [...prev, fallbackExp];
        try { localStorage.setItem('navegacoes_expeditions', JSON.stringify(updated)); } catch {}
        return updated;
      });
      showToast(`Expedition created locally (saved to browser storage).`);
    }
  };

  const handleUpdateExpedition = async (id: number, expData: ExpeditionCreate, intermediateStopIds?: number[]) => {
    try {
      await api.updateExpedition(id, expData);
      const refreshed = await api.fetchExpeditions();
      if (refreshed.length > 0) {
        setExpeditions(refreshed);
        try { localStorage.setItem('navegacoes_expeditions', JSON.stringify(refreshed)); } catch {}
      } else {
        setExpeditions((prev) => {
          const updated = prev.map((e) => (e.id === id ? { ...e, ...expData } : e));
          try { localStorage.setItem('navegacoes_expeditions', JSON.stringify(updated)); } catch {}
          return updated;
        });
      }
      showToast(`Expedition #${id} updated!`);
    } catch (err: unknown) {
      console.warn('Backend unavailable, updating expedition locally:', err);
      const startStop = stops.find((s) => s.id === expData.start_stop_id);
      const endStop = stops.find((s) => s.id === expData.end_stop_id);
      const middleStops = (intermediateStopIds || [])
        .map((sid) => stops.find((s) => s.id === sid))
        .filter(Boolean) as Stop[];
      const routeStops: Stop[] = [];
      if (startStop) routeStops.push(startStop);
      routeStops.push(...middleStops);
      if (endStop && endStop.id !== startStop?.id) routeStops.push(endStop);

      setExpeditions((prev) => {
        const updated = prev.map((e) =>
          e.id === id
            ? {
                ...e,
                ...expData,
                stops: routeStops.length > 0 ? routeStops : e.stops,
              }
            : e
        );
        try { localStorage.setItem('navegacoes_expeditions', JSON.stringify(updated)); } catch {}
        return updated;
      });
      showToast(`Expedition #${id} updated locally (saved to browser storage).`);
    }
  };

  const handleDeleteExpedition = async (id: number) => {
    try {
      await api.deleteExpedition(id);
      setExpeditions((prev) => {
        const updated = prev.filter((e) => e.id !== id);
        try { localStorage.setItem('navegacoes_expeditions', JSON.stringify(updated)); } catch {}
        return updated;
      });
      showToast(`Expedition #${id} deleted.`);
    } catch (err: unknown) {
      console.warn('Backend unavailable, deleting expedition locally:', err);
      setExpeditions((prev) => {
        const updated = prev.filter((e) => e.id !== id);
        try { localStorage.setItem('navegacoes_expeditions', JSON.stringify(updated)); } catch {}
        return updated;
      });
      showToast(`Expedition #${id} deleted locally.`);
    }
  };

  // Relationship handlers for Expedition
  const handleAddStopToExpedition = async (expId: number, stopId: number) => {
    try {
      const updated = await api.addStopToExpedition(expId, stopId);
      setExpeditions((prev) => prev.map((e) => (e.id === expId ? updated : e)));
      showToast(`Added stop to expedition!`);
    } catch (err: unknown) {
      console.error('Error adding stop to expedition:', err);
      const stopToAdd = stops.find((s) => s.id === stopId);
      if (!stopToAdd) return;
      setExpeditions((prev) =>
        prev.map((e) => {
          if (e.id === expId) {
            const current = e.stops || [];
            if (current.some((s) => s.id === stopId)) return e;
            return { ...e, stops: [...current, stopToAdd] };
          }
          return e;
        })
      );
      showToast(`Added stop locally.`);
    }
  };

  const handleRemoveStopFromExpedition = async (expId: number, stopId: number) => {
    try {
      const updated = await api.removeStopFromExpedition(expId, stopId);
      setExpeditions((prev) => prev.map((e) => (e.id === expId ? updated : e)));
      showToast(`Removed stop from expedition.`);
    } catch (err: unknown) {
      console.error('Error removing stop:', err);
      setExpeditions((prev) =>
        prev.map((e) => {
          if (e.id === expId) {
            return { ...e, stops: (e.stops || []).filter((s) => s.id !== stopId) };
          }
          return e;
        })
      );
      showToast(`Removed stop locally.`);
    }
  };

  const handleAddVesselToExpedition = async (expId: number, vesselId: number) => {
    try {
      const updated = await api.addVesselToExpedition(expId, vesselId);
      setExpeditions((prev) => prev.map((e) => (e.id === expId ? updated : e)));
      showToast(`Added vessel to expedition fleet!`);
    } catch (err: unknown) {
      console.error('Error adding vessel:', err);
      const vesselToAdd = vessels.find((v) => v.id === vesselId);
      if (!vesselToAdd) return;
      setExpeditions((prev) =>
        prev.map((e) => {
          if (e.id === expId) {
            const current = e.vessels || [];
            if (current.some((v) => v.id === vesselId)) return e;
            return { ...e, vessels: [...current, vesselToAdd] };
          }
          return e;
        })
      );
      showToast(`Added vessel locally.`);
    }
  };

  const handleRemoveVesselFromExpedition = async (expId: number, vesselId: number) => {
    try {
      const updated = await api.removeVesselFromExpedition(expId, vesselId);
      setExpeditions((prev) => prev.map((e) => (e.id === expId ? updated : e)));
      showToast(`Removed vessel from expedition.`);
    } catch (err: unknown) {
      console.error('Error removing vessel:', err);
      setExpeditions((prev) =>
        prev.map((e) => {
          if (e.id === expId) {
            return { ...e, vessels: (e.vessels || []).filter((v) => v.id !== vesselId) };
          }
          return e;
        })
      );
      showToast(`Removed vessel locally.`);
    }
  };

  const handleAddCharacterToExpedition = async (
    expId: number,
    charId: number,
    role: string
  ) => {
    try {
      const updated = await api.addCharacterToExpedition(expId, charId, role);
      setExpeditions((prev) => prev.map((e) => (e.id === expId ? updated : e)));
      showToast(`Added crew member as ${role}!`);
    } catch (err: unknown) {
      console.error('Error adding character to expedition:', err);
      const charToAdd = characters.find((c) => c.id === charId);
      if (!charToAdd) return;
      setExpeditions((prev) =>
        prev.map((e) => {
          if (e.id === expId) {
            const current = e.character_links || [];
            if (current.some((l) => l.character.id === charId)) return e;
            return { ...e, character_links: [...current, { role, character: charToAdd }] };
          }
          return e;
        })
      );
      showToast(`Added crew member locally.`);
    }
  };

  const handleRemoveCharacterFromExpedition = async (expId: number, charId: number) => {
    try {
      const updated = await api.removeCharacterFromExpedition(expId, charId);
      setExpeditions((prev) => prev.map((e) => (e.id === expId ? updated : e)));
      showToast(`Removed crew member from expedition.`);
    } catch (err: unknown) {
      console.error('Error removing character from expedition:', err);
      setExpeditions((prev) =>
        prev.map((e) => {
          if (e.id === expId) {
            return {
              ...e,
              character_links: (e.character_links || []).filter(
                (l) => l.character.id !== charId
              ),
            };
          }
          return e;
        })
      );
      showToast(`Removed crew member locally.`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <main className="max-w-6xl mx-auto space-y-6">
        {/* Header Navigation */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-gray-300 hover:text-white transition border border-slate-700"
              >
                ← Back to Explorer
              </Link>
              <span className="text-xs uppercase tracking-wider font-semibold px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                Admin Center
              </span>
              {connectionStatus === 'connected' && (
                <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live API Connected
                </span>
              )}
              {connectionStatus === 'offline' && (
                <span className="text-xs px-2 py-0.5 rounded bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-yellow-400" />
                  Local Mode (Backend Offline)
                </span>
              )}
            </div>
            <h1 className="text-3xl font-bold mt-2">Manage Historical Data</h1>
            <p className="text-sm text-gray-400">
              Curate expeditions, register historical vessels, configure waypoints, and assign crew members.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadAllData}
              disabled={isLoading}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-gray-200 border border-slate-700 transition flex items-center gap-2 disabled:opacity-50"
            >
              <span className={isLoading ? 'animate-spin' : ''}>⟳</span>
              <span>{isLoading ? 'Syncing...' : 'Sync with Backend'}</span>
            </button>
          </div>
        </div>

        {/* Toast Alert */}
        {notification && (
          <div className="fixed bottom-6 right-6 z-50 bg-amber-600 text-white text-sm px-4 py-2.5 rounded-lg shadow-xl border border-amber-500/50 flex items-center gap-2 animate-bounce">
            <span>✓</span>
            <span>{notification}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
          <button
            onClick={() => setActiveTab('expeditions')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
              activeTab === 'expeditions'
                ? 'bg-amber-600 text-white shadow'
                : 'bg-slate-800/80 text-gray-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <span>🗺️</span>
            <span>Expeditions</span>
            <span className="text-xs bg-slate-900/60 px-2 py-0.5 rounded-full">
              {expeditions.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('characters')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
              activeTab === 'characters'
                ? 'bg-amber-600 text-white shadow'
                : 'bg-slate-800/80 text-gray-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <span>👤</span>
            <span>Characters</span>
            <span className="text-xs bg-slate-900/60 px-2 py-0.5 rounded-full">
              {characters.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('vessels')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
              activeTab === 'vessels'
                ? 'bg-amber-600 text-white shadow'
                : 'bg-slate-800/80 text-gray-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <span>⛵</span>
            <span>Vessels & Classes</span>
            <span className="text-xs bg-slate-900/60 px-2 py-0.5 rounded-full">
              {vessels.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('stops')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
              activeTab === 'stops'
                ? 'bg-amber-600 text-white shadow'
                : 'bg-slate-800/80 text-gray-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <span>📍</span>
            <span>Waypoints & Stops</span>
            <span className="text-xs bg-slate-900/60 px-2 py-0.5 rounded-full">
              {stops.length}
            </span>
          </button>
        </div>

        {/* Tab View Panels */}
        <div>
          {activeTab === 'expeditions' && (
            <ExpeditionsManager
              expeditions={expeditions}
              stops={stops}
              vessels={vessels}
              characters={characters}
              onAddExpedition={handleAddExpedition}
              onUpdateExpedition={handleUpdateExpedition}
              onDeleteExpedition={handleDeleteExpedition}
              onAddStopToExpedition={handleAddStopToExpedition}
              onRemoveStopFromExpedition={handleRemoveStopFromExpedition}
              onAddVesselToExpedition={handleAddVesselToExpedition}
              onRemoveVesselFromExpedition={handleRemoveVesselFromExpedition}
              onAddCharacterToExpedition={handleAddCharacterToExpedition}
              onRemoveCharacterFromExpedition={handleRemoveCharacterFromExpedition}
            />
          )}

          {activeTab === 'characters' && (
            <CharactersManager
              characters={characters}
              onAddCharacter={handleAddCharacter}
              onUpdateCharacter={handleUpdateCharacter}
              onDeleteCharacter={handleDeleteCharacter}
            />
          )}

          {activeTab === 'vessels' && (
            <VesselsManager
              vessels={vessels}
              vesselClasses={vesselClasses}
              onAddVessel={handleAddVessel}
              onAddVesselClass={handleAddVesselClass}
            />
          )}

          {activeTab === 'stops' && (
            <StopsManager
              stops={stops}
              onAddStop={handleAddStop}
              onUpdateStop={handleUpdateStop}
              onDeleteStop={handleDeleteStop}
            />
          )}
        </div>
      </main>
    </div>
  );
}
