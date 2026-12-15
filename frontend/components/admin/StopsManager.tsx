'use client';

import React, { useState, useRef } from 'react';
import '@/lib/maplibre';
import Map, { Marker, NavigationControl, MapRef } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Stop, StopCreate, ReferenceItem } from '@/types/api';
import ImageUploader from '@/components/admin/ImageUploader';
import LanguageTabsBar from '@/components/admin/LanguageTabsBar';
import IncompleteTranslationsModal from '@/components/admin/IncompleteTranslationsModal';
import ReferencesEditor, { sanitizeReferences } from '@/components/admin/ReferencesEditor';
import { useUnifiedLanguageTabs } from '@/components/admin/useUnifiedLanguageTabs';

const STOP_TRANSLATABLE_FIELDS = ['location', 'description', 'indigenous_local_perspective'] as const;
const STOP_REQUIRED_FIELDS = ['location'] as const;

interface StopsManagerProps {
  stops: Stop[];
  onAddStop: (stop: StopCreate) => Promise<void> | void;
  onUpdateStop: (id: number, stop: StopCreate) => Promise<void> | void;
  onDeleteStop: (id: number) => Promise<void> | void;
}

interface GeocodeFeature {
  id: string;
  place_name: string;
  center: [number, number]; // [longitude, latitude]
}

export default function StopsManager({
  stops,
  onAddStop,
  onUpdateStop,
  onDeleteStop,
}: StopsManagerProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStop, setEditingStop] = useState<Stop | null>(null);
  const [search, setSearch] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const langTabs = useUnifiedLanguageTabs({
    fields: STOP_TRANSLATABLE_FIELDS,
    requiredFields: STOP_REQUIRED_FIELDS,
  });

  // Shared non-translatable form state
  const [sharedData, setSharedData] = useState({
    data: '',
    latitude: 38.7223,
    longitude: -9.1393,
    image_url: '',
  });
  const [references, setReferences] = useState<ReferenceItem[]>([]);

  // Geocoding Search State
  const [geoQuery, setGeoQuery] = useState('');
  const [geoSuggestions, setGeoSuggestions] = useState<GeocodeFeature[]>([]);
  const [isSearchingCity, setIsSearchingCity] = useState(false);

  const miniMapRef = useRef<MapRef>(null);

  const handleOpenAdd = () => {
    setEditingStop(null);
    setFormError(null);
    setSharedData({
      data: '',
      latitude: 38.7223,
      longitude: -9.1393,
      image_url: '',
    });
    setReferences([]);
    langTabs.resetFromEntity(null, 'pt-BR');
    setGeoQuery('');
    setGeoSuggestions([]);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (stop: Stop) => {
    setEditingStop(stop);
    setFormError(null);
    setSharedData({
      data: stop.data,
      latitude: stop.latitude ?? 38.7223,
      longitude: stop.longitude ?? -9.1393,
      image_url: stop.image_url ?? '',
    });
    setReferences(stop.references ?? []);
    langTabs.resetFromEntity(stop, 'pt-BR');
    setGeoQuery(stop.location);
    setGeoSuggestions([]);
    setIsModalOpen(true);
  };

  // OpenStreetMap Nominatim Geocoding search (Way A - Free)
  const handleSearchCity = async (queryText: string) => {
    setGeoQuery(queryText);
    if (!queryText.trim()) {
      setGeoSuggestions([]);
      return;
    }

    try {
      setIsSearchingCity(true);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          queryText
        )}&limit=5`
      );
      if (res.ok) {
        const data: Array<{ place_id: string | number; display_name: string; lon: string; lat: string }> = await res.json();
        const formatted: GeocodeFeature[] = (data || []).map((item) => ({
          id: String(item.place_id),
          place_name: item.display_name,
          center: [parseFloat(item.lon), parseFloat(item.lat)],
        }));
        setGeoSuggestions(formatted);
      }
    } catch (err) {
      console.error('Error fetching geocoding suggestions:', err);
    } finally {
      setIsSearchingCity(false);
    }
  };

  const handleSelectSuggestion = (feature: GeocodeFeature) => {
    const [lng, lat] = feature.center;
    setSharedData((prev) => ({
      ...prev,
      longitude: parseFloat(lng.toFixed(5)),
      latitude: parseFloat(lat.toFixed(5)),
    }));
    langTabs.updateField('location', feature.place_name);
    setGeoSuggestions([]);
    setGeoQuery(feature.place_name);

    // Pan mini map to location
    miniMapRef.current?.flyTo({ center: [lng, lat], zoom: 4 });
  };

  // Map click handler (Way B)
  const handleMapClick = (e: { lngLat: { lng: number; lat: number } }) => {
    const lng = parseFloat(e.lngLat.lng.toFixed(5));
    const lat = parseFloat(e.lngLat.lat.toFixed(5));
    setSharedData((prev) => ({
      ...prev,
      longitude: lng,
      latitude: lat,
    }));
  };

  const executeSave = async () => {
    const ml = langTabs.buildPayload();
    const payload: StopCreate = {
      location: ml.location,
      description: ml.description,
      indigenous_local_perspective: ml.indigenous_local_perspective || undefined,
      data: sharedData.data,
      latitude: sharedData.latitude,
      longitude: sharedData.longitude,
      image_url: sharedData.image_url || undefined,
      source_locale: ml.source_locale,
      translations: ml.translations,
      references: sanitizeReferences(references),
    };

    if (editingStop) {
      await onUpdateStop(editingStop.id, payload);
    } else {
      await onAddStop(payload);
    }
    langTabs.setShowIncompleteModal(false);
    setIsModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!sharedData.data.trim() || langTabs.filledLocales.length === 0) {
      setFormError('Preencha a Data e o Nome do Local em pelo menos um idioma.');
      return;
    }
    if (langTabs.missingLocales.length > 0) {
      langTabs.setShowIncompleteModal(true);
      return;
    }
    await executeSave();
  };

  const filteredStops = stops.filter(
    (s) =>
      s.location.toLowerCase().includes(search.toLowerCase()) ||
      s.description.toLowerCase().includes(search.toLowerCase()) ||
      s.data.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top action row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-800/80 p-4 rounded-xl border border-slate-700">
        <div className="w-full sm:w-72">
          <input
            type="text"
            placeholder="Search stops by location, date..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-400 focus:outline-none focus:border-amber-500"
          />
        </div>
        <button
          onClick={handleOpenAdd}
          className="w-full sm:w-auto px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-sm font-medium rounded-lg transition shadow flex items-center justify-center gap-2"
        >
          <span>+</span>
          <span>Add Stop</span>
        </button>
      </div>

      {/* Table list */}
      <div className="bg-slate-800/80 rounded-xl border border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-slate-900/60 text-xs uppercase text-gray-400 border-b border-slate-700">
              <tr>
                <th className="px-6 py-3">ID</th>
                <th className="px-6 py-3">Location & Coordinates</th>
                <th className="px-6 py-3">Date / Era</th>
                <th className="px-6 py-3">Description</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/60">
              {filteredStops.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-400">
                    No stops found. Click &ldquo;Add Stop&rdquo; to create one.
                  </td>
                </tr>
              ) : (
                filteredStops.map((stop) => (
                  <tr key={stop.id} className="hover:bg-slate-700/30 transition">
                    <td className="px-6 py-4 font-mono text-xs text-gray-400">#{stop.id}</td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-white">{stop.location}</div>
                      <div className="text-[11px] font-mono text-amber-400/90 mt-0.5 flex items-center gap-1">
                        <span>📍</span>
                        <span>
                          {stop.latitude !== undefined && stop.longitude !== undefined
                            ? `${stop.latitude.toFixed(3)}°, ${stop.longitude.toFixed(3)}°`
                            : 'No coords'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 rounded bg-slate-900 text-xs font-mono text-amber-300 border border-slate-700">
                        {stop.data}
                      </span>
                    </td>
                    <td className="px-6 py-4 max-w-xs truncate text-gray-300" title={stop.description}>
                      {stop.description}
                    </td>
                    <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => handleOpenEdit(stop)}
                        className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-xs font-medium rounded text-slate-200 transition"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => onDeleteStop(stop.id)}
                        className="px-3 py-1 bg-red-900/40 hover:bg-red-800/60 text-red-300 text-xs font-medium rounded border border-red-700/50 transition"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal for Create/Edit with Both Ways to Pick Coordinates */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 w-full max-w-2xl shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-slate-700">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {editingStop ? `Edit Stop #${editingStop.id}` : 'Create New Historical Stop'}
                </h3>
                <p className="text-xs text-gray-400">
                  Search a place or click anywhere on the globe to set exact coordinates
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-white text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <LanguageTabsBar
                activeLocale={langTabs.activeLocale}
                onSelectLocale={langTabs.setActiveLocale}
                valuesByLocale={langTabs.valuesByLocale}
                requiredFields={STOP_REQUIRED_FIELDS}
                allFields={STOP_TRANSLATABLE_FIELDS}
                highlightAttention={langTabs.highlightAttention}
                containerRef={langTabs.languageBarRef}
              />

              {formError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {formError}
                </div>
              )}

              {/* Way A: Search City or Place */}
              <div className="relative">
                <label className="block text-xs font-medium text-amber-400 mb-1 flex items-center justify-between">
                  <span>Method 1: Search City / Place Name (OpenStreetMap Geocoding)</span>
                  {isSearchingCity && <span className="text-[11px] text-gray-400 animate-pulse">Searching places...</span>}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Type city name (e.g. Lisbon, Calicut, Cape of Good Hope)..."
                    value={geoQuery}
                    onChange={(e) => handleSearchCity(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Autocomplete Suggestions Dropdown */}
                {geoSuggestions.length > 0 && (
                  <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-slate-900 border border-slate-700 rounded-lg shadow-2xl overflow-hidden divide-y divide-slate-800">
                    {geoSuggestions.map((feat) => (
                      <button
                        key={feat.id}
                        type="button"
                        onClick={() => handleSelectSuggestion(feat)}
                        className="w-full text-left px-3 py-2 text-xs text-gray-200 hover:bg-slate-800 transition flex items-center justify-between"
                      >
                        <span className="truncate">{feat.place_name}</span>
                        <span className="font-mono text-amber-400 text-[10px] ml-2 shrink-0">
                          [{feat.center[1].toFixed(2)}°, {feat.center[0].toFixed(2)}°]
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Way B: Click directly on the Mini-Map */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-emerald-400 flex items-center gap-1.5">
                    <span>📍</span>
                    <span>Method 2: Click on Map to Drop Pin</span>
                  </label>
                  <span className="text-[11px] text-gray-400">
                    Click anywhere on the map to reposition the waypoint
                  </span>
                </div>

                {/* Mini Map Canvas */}
                <div className="w-full h-52 rounded-xl overflow-hidden border border-slate-700 relative">
                  <Map
                    ref={miniMapRef}
                    initialViewState={{
                      longitude: sharedData.longitude || -9.1393,
                      latitude: sharedData.latitude || 38.7223,
                      zoom: 3,
                    }}
                    style={{ width: '100%', height: '100%' }}
                    mapStyle="https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
                    onClick={handleMapClick}
                  >
                    <NavigationControl position="top-right" />
                    {sharedData.latitude !== undefined && sharedData.longitude !== undefined && (
                      <Marker
                        longitude={sharedData.longitude}
                        latitude={sharedData.latitude}
                        anchor="bottom"
                        draggable
                        onDragEnd={(e) => {
                          setSharedData((prev) => ({
                            ...prev,
                            longitude: parseFloat(e.lngLat.lng.toFixed(5)),
                            latitude: parseFloat(e.lngLat.lat.toFixed(5)),
                          }));
                        }}
                      >
                        <div className="cursor-grab active:cursor-grabbing text-2xl select-none filter drop-shadow">
                          📍
                        </div>
                      </Marker>
                    )}
                  </Map>
                </div>
              </div>

              {/* Coordinates & Location Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                <div className="sm:col-span-1">
                  <label className="block text-[11px] font-medium text-gray-400 mb-1">
                    Latitude (Lat) *
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={sharedData.latitude}
                    onChange={(e) =>
                      setSharedData({ ...sharedData, latitude: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="sm:col-span-1">
                  <label className="block text-[11px] font-medium text-gray-400 mb-1">
                    Longitude (Lng) *
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={sharedData.longitude}
                    onChange={(e) =>
                      setSharedData({ ...sharedData, longitude: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="sm:col-span-1">
                  <label className="block text-[11px] font-medium text-gray-400 mb-1">
                    Date / Era (Data) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 1497-07-08"
                    value={sharedData.data}
                    onChange={(e) => setSharedData({ ...sharedData, data: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Location Display Name ({langTabs.activeLocale.toUpperCase()}) *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Lisbon, Portugal"
                  value={langTabs.activeValues.location ?? ''}
                  onChange={(e) => langTabs.updateField('location', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Historical Context / Description ({langTabs.activeLocale.toUpperCase()})
                </label>
                <textarea
                  rows={2}
                  placeholder="Significance of this stop or port in the voyage..."
                  value={langTabs.activeValues.description ?? ''}
                  onChange={(e) => langTabs.updateField('description', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Indigenous / Local Perspective ({langTabs.activeLocale.toUpperCase()})
                </label>
                <textarea
                  rows={2}
                  placeholder="Local society, indigenous context or impact at this port..."
                  value={langTabs.activeValues.indigenous_local_perspective ?? ''}
                  onChange={(e) =>
                    langTabs.updateField('indigenous_local_perspective', e.target.value)
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <ImageUploader
                label="Waypoint / Port Image"
                value={sharedData.image_url}
                onChange={(url) => setSharedData({ ...sharedData, image_url: url })}
              />

              <ReferencesEditor
                references={references}
                onChange={setReferences}
              />

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm text-gray-200 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-500 rounded-lg text-sm font-semibold text-white transition shadow"
                >
                  {editingStop ? 'Save Changes' : 'Create Stop'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <IncompleteTranslationsModal
        isOpen={langTabs.showIncompleteModal}
        filledLocales={langTabs.filledLocales}
        missingLocales={langTabs.missingLocales}
        onConfirmSave={executeSave}
        onAddMoreLanguages={langTabs.triggerAttentionHighlight}
        onCancel={() => langTabs.setShowIncompleteModal(false)}
      />
    </div>
  );
}
