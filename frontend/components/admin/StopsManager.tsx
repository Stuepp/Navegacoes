'use client';

import React, { useState, useRef } from 'react';
import '@/lib/maplibre';
import Map, { Marker, NavigationControl, MapRef } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Stop, StopCreate } from '@/types/api';
import ImageUploader from '@/components/admin/ImageUploader';
import TranslationFieldsPanel from '@/components/admin/TranslationFieldsPanel';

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

  // Form State
  const [formData, setFormData] = useState<StopCreate>({
    location: '',
    data: '',
    description: '',
    latitude: 38.7223,
    longitude: -9.1393,
    indigenous_local_perspective: '',
    image_url: '',
    source_locale: 'pt-BR',
    translations: {},
  });

  // Geocoding Search State
  const [geoQuery, setGeoQuery] = useState('');
  const [geoSuggestions, setGeoSuggestions] = useState<GeocodeFeature[]>([]);
  const [isSearchingCity, setIsSearchingCity] = useState(false);

  const miniMapRef = useRef<MapRef>(null);

  const handleOpenAdd = () => {
    setEditingStop(null);
    setFormData({
      location: '',
      data: '',
      description: '',
      latitude: 38.7223,
      longitude: -9.1393,
      indigenous_local_perspective: '',
      image_url: '',
      source_locale: 'pt-BR',
      translations: {},
    });
    setGeoQuery('');
    setGeoSuggestions([]);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (stop: Stop) => {
    setEditingStop(stop);
    setFormData({
      location: stop.location,
      data: stop.data,
      description: stop.description,
      latitude: stop.latitude ?? 38.7223,
      longitude: stop.longitude ?? -9.1393,
      indigenous_local_perspective: stop.indigenous_local_perspective ?? '',
      image_url: stop.image_url ?? '',
      source_locale: stop.source_locale ?? 'pt-BR',
      translations: stop.translations ?? {},
    });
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
    setFormData((prev) => ({
      ...prev,
      location: feature.place_name,
      longitude: parseFloat(lng.toFixed(5)),
      latitude: parseFloat(lat.toFixed(5)),
    }));
    setGeoSuggestions([]);
    setGeoQuery(feature.place_name);

    // Pan mini map to location
    miniMapRef.current?.flyTo({ center: [lng, lat], zoom: 4 });
  };

  // Map click handler (Way B)
  const handleMapClick = (e: { lngLat: { lng: number; lat: number } }) => {
    const lng = parseFloat(e.lngLat.lng.toFixed(5));
    const lat = parseFloat(e.lngLat.lat.toFixed(5));
    setFormData((prev) => ({
      ...prev,
      longitude: lng,
      latitude: lat,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.location || !formData.data) return;

    if (editingStop) {
      await onUpdateStop(editingStop.id, formData);
    } else {
      await onAddStop(formData);
    }
    setIsModalOpen(false);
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
                      longitude: formData.longitude || -9.1393,
                      latitude: formData.latitude || 38.7223,
                      zoom: 3,
                    }}
                    style={{ width: '100%', height: '100%' }}
                    mapStyle="https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
                    onClick={handleMapClick}
                  >
                    <NavigationControl position="top-right" />
                    {formData.latitude !== undefined && formData.longitude !== undefined && (
                      <Marker
                        longitude={formData.longitude}
                        latitude={formData.latitude}
                        anchor="bottom"
                        draggable
                        onDragEnd={(e) => {
                          setFormData((prev) => ({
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
                    value={formData.latitude}
                    onChange={(e) =>
                      setFormData({ ...formData, latitude: parseFloat(e.target.value) || 0 })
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
                    value={formData.longitude}
                    onChange={(e) =>
                      setFormData({ ...formData, longitude: parseFloat(e.target.value) || 0 })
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
                    value={formData.data}
                    onChange={(e) => setFormData({ ...formData, data: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Location Display Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lisbon, Portugal"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Historical Context / Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Significance of this stop or port in the voyage..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Indigenous / Local Perspective
                </label>
                <textarea
                  rows={2}
                  placeholder="Local society, indigenous context or impact at this port..."
                  value={formData.indigenous_local_perspective ?? ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      indigenous_local_perspective: e.target.value,
                    })
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <ImageUploader
                label="Waypoint / Port Image"
                value={formData.image_url}
                onChange={(url) => setFormData({ ...formData, image_url: url })}
              />

              <TranslationFieldsPanel
                entityType="stop"
                entityId={editingStop?.id}
                sourceLocale={formData.source_locale ?? 'pt-BR'}
                onSourceLocaleChange={(loc) =>
                  setFormData({ ...formData, source_locale: loc })
                }
                translations={formData.translations ?? {}}
                onTranslationsChange={(next) =>
                  setFormData({ ...formData, translations: next })
                }
                fields={[
                  { key: 'location', label: 'Location', sourceValue: formData.location },
                  {
                    key: 'description',
                    label: 'Description',
                    multiline: true,
                    sourceValue: formData.description,
                  },
                  {
                    key: 'indigenous_local_perspective',
                    label: 'Indigenous / Local Perspective',
                    multiline: true,
                    sourceValue: formData.indigenous_local_perspective ?? '',
                  },
                ]}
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
    </div>
  );
}
