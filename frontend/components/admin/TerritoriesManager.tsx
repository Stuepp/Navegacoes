'use client';

import React, { useMemo, useState, useRef } from 'react';
import '@/lib/maplibre';
import Map, {
  Layer,
  Marker,
  NavigationControl,
  Source,
  MapLayerMouseEvent,
  MapRef,
} from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  HistoricalTerritory,
  HistoricalTerritoryCreate,
  ReferenceItem,
  TerritoryGeoJson,
  TerritoryType,
} from '@/types/api';
import LanguageTabsBar from '@/components/admin/LanguageTabsBar';
import IncompleteTranslationsModal from '@/components/admin/IncompleteTranslationsModal';
import ReferencesEditor, { sanitizeReferences } from '@/components/admin/ReferencesEditor';
import { useUnifiedLanguageTabs } from '@/components/admin/useUnifiedLanguageTabs';

const TERRITORY_TRANSLATABLE_FIELDS = ['name', 'description'] as const;
const TERRITORY_REQUIRED_FIELDS = ['name'] as const;

const TERRITORY_TYPE_LABELS: Record<TerritoryType, { label: string; badgeClass: string; defaultColor: string }> = {
  official_border: {
    label: 'Fronteira Oficial',
    badgeClass: 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300',
    defaultColor: '#16a34a',
  },
  indigenous_tribe: {
    label: 'Tribo / Povo Indígena',
    badgeClass: 'bg-orange-950/60 border-orange-500/40 text-orange-300',
    defaultColor: '#ea580c',
  },
  decentralized_nation: {
    label: 'Nação Descentralizada',
    badgeClass: 'bg-teal-950/60 border-teal-500/40 text-teal-300',
    defaultColor: '#0d9488',
  },
};

function validateTerritoryGeoJson(raw: string): { ok: true; value: TerritoryGeoJson } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'JSON inválido na geometria GeoJSON.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'GeoJSON deve ser um objeto Geometry (Polygon ou MultiPolygon).' };
  }

  const geom = parsed as { type?: unknown; coordinates?: unknown };
  if (geom.type !== 'Polygon' && geom.type !== 'MultiPolygon') {
    return { ok: false, error: 'O campo "type" deve ser "Polygon" ou "MultiPolygon".' };
  }

  const checkRing = (ring: unknown): string | null => {
    if (!Array.isArray(ring) || ring.length < 4) {
      return 'Cada anel do polígono deve ter pelo menos 4 posições [longitude, latitude] (fechado).';
    }
    for (const pos of ring) {
      if (!Array.isArray(pos) || pos.length < 2) {
        return 'Cada coordenada deve ser [longitude, latitude].';
      }
      const [lng, lat] = pos;
      if (typeof lng !== 'number' || typeof lat !== 'number' || Number.isNaN(lng) || Number.isNaN(lat)) {
        return 'Longitude e latitude devem ser números válidos.';
      }
      if (lng < -180 || lng > 180) {
        return `Longitude fora dos limites [-180, 180]: ${lng}`;
      }
      if (lat < -90 || lat > 90) {
        return `Latitude fora dos limites [-90, 90]: ${lat}`;
      }
    }
    return null;
  };

  if (geom.type === 'Polygon') {
    if (!Array.isArray(geom.coordinates) || geom.coordinates.length === 0) {
      return { ok: false, error: 'Polygon deve conter ao menos um anel de coordenadas.' };
    }
    for (const ring of geom.coordinates) {
      const err = checkRing(ring);
      if (err) return { ok: false, error: err };
    }
  } else {
    if (!Array.isArray(geom.coordinates) || geom.coordinates.length === 0) {
      return { ok: false, error: 'MultiPolygon deve conter ao menos um polígono.' };
    }
    for (const poly of geom.coordinates) {
      if (!Array.isArray(poly) || poly.length === 0) {
        return { ok: false, error: 'Cada polígono em MultiPolygon deve conter ao menos um anel.' };
      }
      for (const ring of poly) {
        const err = checkRing(ring);
        if (err) return { ok: false, error: err };
      }
    }
  }

  return { ok: true, value: geom as TerritoryGeoJson };
}

function buildClosedPolygonFromPoints(points: [number, number][]): TerritoryGeoJson | null {
  if (points.length < 3) return null;
  const first = points[0];
  const last = points[points.length - 1];
  const ring =
    first[0] === last[0] && first[1] === last[1]
      ? points
      : [...points, [first[0], first[1]]];
  return {
    type: 'Polygon',
    coordinates: [ring],
  };
}

interface TerritoriesManagerProps {
  territories: HistoricalTerritory[];
  onAddTerritory: (territory: HistoricalTerritoryCreate) => Promise<void> | void;
  onUpdateTerritory: (id: number, territory: HistoricalTerritoryCreate) => Promise<void> | void;
  onDeleteTerritory: (id: number) => Promise<void> | void;
}

export default function TerritoriesManager({
  territories,
  onAddTerritory,
  onUpdateTerritory,
  onDeleteTerritory,
}: TerritoriesManagerProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTerritory, setEditingTerritory] = useState<HistoricalTerritory | null>(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TerritoryType>('all');
  const [formError, setFormError] = useState<string | null>(null);

  const [sharedData, setSharedData] = useState<{
    territory_type: TerritoryType;
    valid_from_year: number;
    valid_to_year: number;
    color: string;
  }>({
    territory_type: 'official_border',
    valid_from_year: 1490,
    valid_to_year: 1520,
    color: '#16a34a',
  });

  const [draftVertices, setDraftVertices] = useState<[number, number][]>([]);
  const [geojsonText, setGeojsonText] = useState<string>(
    JSON.stringify(
      {
        type: 'Polygon',
        coordinates: [[[-10, 36], [-6, 36], [-6, 42], [-10, 42], [-10, 36]]],
      },
      null,
      2
    )
  );
  const [references, setReferences] = useState<ReferenceItem[]>([]);
  const miniMapRef = useRef<MapRef>(null);

  const langTabs = useUnifiedLanguageTabs({
    fields: TERRITORY_TRANSLATABLE_FIELDS,
    requiredFields: TERRITORY_REQUIRED_FIELDS,
  });

  const handleOpenAdd = () => {
    setEditingTerritory(null);
    setFormError(null);
    setSharedData({
      territory_type: 'official_border',
      valid_from_year: 1490,
      valid_to_year: 1520,
      color: '#16a34a',
    });
    setDraftVertices([]);
    setGeojsonText(
      JSON.stringify(
        {
          type: 'Polygon',
          coordinates: [[[-10, 36], [-6, 36], [-6, 42], [-10, 42], [-10, 36]]],
        },
        null,
        2
      )
    );
    setReferences([]);
    langTabs.resetFromEntity(null, 'pt-BR');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (t: HistoricalTerritory) => {
    setEditingTerritory(t);
    setFormError(null);
    setSharedData({
      territory_type: t.territory_type,
      valid_from_year: t.valid_from_year,
      valid_to_year: t.valid_to_year,
      color: t.color || '#d97706',
    });
    if (t.geojson.type === 'Polygon' && Array.isArray(t.geojson.coordinates[0])) {
      const ring = t.geojson.coordinates[0] as [number, number][];
      const openRing =
        ring.length > 1 &&
        ring[0][0] === ring[ring.length - 1][0] &&
        ring[0][1] === ring[ring.length - 1][1]
          ? ring.slice(0, -1)
          : ring;
      setDraftVertices(openRing.map((p) => [Number(p[0].toFixed(4)), Number(p[1].toFixed(4))]));
    } else {
      setDraftVertices([]);
    }
    setGeojsonText(JSON.stringify(t.geojson, null, 2));
    setReferences(t.references ?? []);
    langTabs.resetFromEntity(t, 'pt-BR');
    setIsModalOpen(true);
  };

  const handleMapClick = (e: MapLayerMouseEvent) => {
    const lng = Number(e.lngLat.lng.toFixed(4));
    const lat = Number(e.lngLat.lat.toFixed(4));
    const next = [...draftVertices, [lng, lat] as [number, number]];
    setDraftVertices(next);
    const closed = buildClosedPolygonFromPoints(next);
    if (closed) {
      setGeojsonText(JSON.stringify(closed, null, 2));
    }
  };

  const handleUndoVertex = () => {
    const next = draftVertices.slice(0, -1);
    setDraftVertices(next);
    const closed = buildClosedPolygonFromPoints(next);
    if (closed) {
      setGeojsonText(JSON.stringify(closed, null, 2));
    }
  };

  const handleClearVertices = () => {
    setDraftVertices([]);
  };

  const previewFeatureCollection = useMemo(() => {
    const validated = validateTerritoryGeoJson(geojsonText);
    if (validated.ok) {
      return {
        type: 'FeatureCollection' as const,
        features: [
          {
            type: 'Feature' as const,
            properties: {},
            geometry: validated.value,
          },
        ],
      };
    }
    if (draftVertices.length >= 2) {
      return {
        type: 'FeatureCollection' as const,
        features: [
          {
            type: 'Feature' as const,
            properties: {},
            geometry: {
              type: 'LineString' as const,
              coordinates: draftVertices,
            },
          },
        ],
      };
    }
    return null;
  }, [geojsonText, draftVertices]);

  const executeSave = async () => {
    const validated = validateTerritoryGeoJson(geojsonText);
    if (!validated.ok) {
      setFormError(validated.error);
      langTabs.setShowIncompleteModal(false);
      return;
    }

    const ml = langTabs.buildPayload();
    const payload: HistoricalTerritoryCreate = {
      name: ml.name,
      territory_type: sharedData.territory_type,
      valid_from_year: Number(sharedData.valid_from_year),
      valid_to_year: Number(sharedData.valid_to_year),
      color: sharedData.color,
      description: ml.description || null,
      geojson: validated.value,
      references: sanitizeReferences(references),
      source_locale: ml.source_locale,
      translations: ml.translations,
    };

    if (editingTerritory) {
      await onUpdateTerritory(editingTerritory.id, payload);
    } else {
      await onAddTerritory(payload);
    }
    langTabs.setShowIncompleteModal(false);
    setIsModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (langTabs.filledLocales.length === 0) {
      setFormError('Preencha o Nome do território em pelo menos um idioma.');
      return;
    }
    if (Number(sharedData.valid_to_year) < Number(sharedData.valid_from_year)) {
      setFormError('O ano final deve ser maior ou igual ao ano inicial.');
      return;
    }
    const validated = validateTerritoryGeoJson(geojsonText);
    if (!validated.ok) {
      setFormError(validated.error);
      return;
    }
    if (langTabs.missingLocales.length > 0) {
      langTabs.setShowIncompleteModal(true);
      return;
    }
    await executeSave();
  };

  const filtered = territories.filter((t) => {
    if (typeFilter !== 'all' && t.territory_type !== typeFilter) return false;
    const q = search.toLowerCase();
    return (
      t.name.toLowerCase().includes(q) ||
      (t.description && t.description.toLowerCase().includes(q)) ||
      String(t.valid_from_year).includes(q) ||
      String(t.valid_to_year).includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900 border border-slate-800 p-5 rounded-xl">
        <div>
          <h2 className="text-xl font-bold text-amber-500 flex items-center gap-2">
            <span>🗺️</span>
            <span>Territórios Históricos</span>
          </h2>
          <p className="text-sm text-gray-400">
            Gerencie fronteiras oficiais, territórios indígenas e nações descentralizadas por período histórico.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | TerritoryType)}
            className="bg-slate-950 border border-slate-700 text-sm rounded-lg px-3 py-2 text-white focus:outline-none focus:border-amber-500"
          >
            <option value="all">Todos os tipos</option>
            <option value="official_border">Fronteiras Oficiais</option>
            <option value="indigenous_tribe">Tribos / Povos Indígenas</option>
            <option value="decentralized_nation">Nações Descentralizadas</option>
          </select>
          <input
            type="text"
            placeholder="Buscar território ou ano..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-sm rounded-lg px-3 py-2 text-white focus:outline-none focus:border-amber-500 w-full sm:w-56"
          />
          <button
            onClick={handleOpenAdd}
            className="bg-amber-600 hover:bg-amber-500 text-white px-4 py-2 rounded-lg text-sm font-semibold transition flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <span>+ Novo Território</span>
          </button>
        </div>
      </div>

      {/* Territories List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((t) => {
          const meta = TERRITORY_TYPE_LABELS[t.territory_type] || TERRITORY_TYPE_LABELS.official_border;
          return (
            <div
              key={t.id}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between hover:border-amber-500/40 transition"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/30"
                      style={{ backgroundColor: t.color || '#d97706' }}
                    />
                    <h3 className="text-base font-bold text-white truncate">{t.name}</h3>
                  </div>
                  <span className="text-xs font-mono text-amber-400 shrink-0">
                    {t.valid_from_year}–{t.valid_to_year}
                  </span>
                </div>

                <span
                  className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded border mb-3 ${meta.badgeClass}`}
                >
                  {meta.label}
                </span>

                <p className="text-xs text-gray-400 line-clamp-3 mb-3">
                  {t.description || 'Sem descrição histórica cadastrada.'}
                </p>

                {t.references && t.references.length > 0 && (
                  <p className="text-[11px] text-amber-400/90">
                    📚 {t.references.length} referência(s) historiográfica(s)
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-slate-800">
                <button
                  onClick={() => handleOpenEdit(t)}
                  className="text-xs px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-gray-200 transition cursor-pointer"
                >
                  Editar
                </button>
                <button
                  onClick={() => onDeleteTerritory(t.id)}
                  className="text-xs px-3 py-1.5 rounded bg-red-950/60 hover:bg-red-900/70 text-red-300 border border-red-800/50 transition cursor-pointer"
                >
                  Excluir
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl w-full max-w-3xl p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-amber-500 mb-4">
              {editingTerritory ? `Editar Território: ${editingTerritory.name}` : 'Novo Território Histórico'}
            </h3>

            {formError && (
              <div className="mb-4 rounded-lg border border-red-500/40 bg-red-950/60 px-3 py-2 text-xs text-red-200">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <LanguageTabsBar
                activeLocale={langTabs.activeLocale}
                onSelectLocale={langTabs.setActiveLocale}
                valuesByLocale={langTabs.valuesByLocale}
                requiredFields={TERRITORY_REQUIRED_FIELDS}
                allFields={TERRITORY_TRANSLATABLE_FIELDS}
                highlightAttention={langTabs.highlightAttention}
                containerRef={langTabs.languageBarRef}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-400 mb-1">
                    Nome do Território ({langTabs.activeLocale.toUpperCase()}) *
                  </label>
                  <input
                    type="text"
                    value={langTabs.activeValues.name ?? ''}
                    onChange={(e) => langTabs.updateField('name', e.target.value)}
                    placeholder="Ex: Reino de Portugal / Território Tupiniquim"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:border-amber-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1">
                    Tipo de Território
                  </label>
                  <select
                    value={sharedData.territory_type}
                    onChange={(e) => {
                      const nextType = e.target.value as TerritoryType;
                      setSharedData((prev) => ({
                        ...prev,
                        territory_type: nextType,
                        color: TERRITORY_TYPE_LABELS[nextType].defaultColor,
                      }));
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:border-amber-500 outline-none"
                  >
                    <option value="official_border">Fronteira Oficial</option>
                    <option value="indigenous_tribe">Tribo / Povo Indígena</option>
                    <option value="decentralized_nation">Nação Descentralizada</option>
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1">Ano Início</label>
                    <input
                      type="number"
                      required
                      value={sharedData.valid_from_year}
                      onChange={(e) =>
                        setSharedData((prev) => ({ ...prev, valid_from_year: Number(e.target.value) }))
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-sm text-white focus:border-amber-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1">Ano Fim</label>
                    <input
                      type="number"
                      required
                      value={sharedData.valid_to_year}
                      onChange={(e) =>
                        setSharedData((prev) => ({ ...prev, valid_to_year: Number(e.target.value) }))
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-sm text-white focus:border-amber-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1">Cor</label>
                    <input
                      type="color"
                      value={sharedData.color}
                      onChange={(e) => setSharedData((prev) => ({ ...prev, color: e.target.value }))}
                      className="w-full h-9 bg-slate-950 border border-slate-700 rounded-lg px-1 py-1 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-400 mb-1">
                    Descrição Histórica ({langTabs.activeLocale.toUpperCase()})
                  </label>
                  <textarea
                    rows={3}
                    value={langTabs.activeValues.description ?? ''}
                    onChange={(e) => langTabs.updateField('description', e.target.value)}
                    placeholder="Contexto histórico, extensão territorial e fontes..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:border-amber-500 outline-none"
                  />
                </div>
              </div>

              {/* Interactive MapLibre Polygon Editor */}
              <div className="border border-slate-800 rounded-xl p-3 bg-slate-950/60 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-amber-400">
                      Editor Interativo de Polígono (WGS84 [lng, lat])
                    </p>
                    <p className="text-[11px] text-gray-400">
                      Clique no mapa para adicionar vértices (mín. 3 para fechar o polígono) ou cole o GeoJSON abaixo.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleUndoVertex}
                      disabled={draftVertices.length === 0}
                      className="text-xs px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-gray-200 cursor-pointer"
                    >
                      Desfazer vértice ({draftVertices.length})
                    </button>
                    <button
                      type="button"
                      onClick={handleClearVertices}
                      disabled={draftVertices.length === 0}
                      className="text-xs px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-red-300 cursor-pointer"
                    >
                      Limpar pontos
                    </button>
                  </div>
                </div>

                <div className="h-64 rounded-lg overflow-hidden border border-slate-800 relative">
                  <Map
                    ref={miniMapRef}
                    initialViewState={{ longitude: -15, latitude: 10, zoom: 1.6 }}
                    mapStyle="https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json"
                    onClick={handleMapClick}
                    cursor="crosshair"
                  >
                    <NavigationControl position="top-right" showCompass={false} />
                    {previewFeatureCollection && (
                      <Source id="territory-preview" type="geojson" data={previewFeatureCollection}>
                        <Layer
                          id="territory-preview-fill"
                          type="fill"
                          filter={['==', '$type', 'Polygon']}
                          paint={{
                            'fill-color': sharedData.color,
                            'fill-opacity': 0.3,
                          }}
                        />
                        <Layer
                          id="territory-preview-line"
                          type="line"
                          paint={{
                            'line-color': sharedData.color,
                            'line-width': 2.5,
                          }}
                        />
                      </Source>
                    )}
                    {draftVertices.map((pt, idx) => (
                      <Marker key={`${idx}-${pt[0]}-${pt[1]}`} longitude={pt[0]} latitude={pt[1]}>
                        <div className="w-3 h-3 rounded-full bg-amber-400 border border-slate-950 shadow" />
                      </Marker>
                    ))}
                  </Map>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1">
                    Geometria GeoJSON (Polygon / MultiPolygon em [longitude, latitude])
                  </label>
                  <textarea
                    rows={5}
                    value={geojsonText}
                    onChange={(e) => setGeojsonText(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-emerald-300 focus:border-amber-500 outline-none"
                  />
                </div>
              </div>

              <ReferencesEditor references={references} onChange={setReferences} />

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm text-gray-400 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold rounded-lg bg-amber-600 hover:bg-amber-500 text-white cursor-pointer"
                >
                  Salvar Território
                </button>
              </div>
            </form>
          </div>

          <IncompleteTranslationsModal
            isOpen={langTabs.showIncompleteModal}
            filledLocales={langTabs.filledLocales}
            missingLocales={langTabs.missingLocales}
            onConfirmSave={executeSave}
            onAddMoreLanguages={langTabs.triggerAttentionHighlight}
            onCancel={() => langTabs.setShowIncompleteModal(false)}
          />
        </div>
      )}
    </div>
  );
}
