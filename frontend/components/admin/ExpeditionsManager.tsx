'use client';

import React, { useState, useRef } from 'react';
import LanguageTabsBar from '@/components/admin/LanguageTabsBar';
import IncompleteTranslationsModal from '@/components/admin/IncompleteTranslationsModal';
import ReferencesEditor, { sanitizeReferences } from '@/components/admin/ReferencesEditor';
import ImageUploader from '@/components/admin/ImageUploader';
import { useUnifiedLanguageTabs } from '@/components/admin/useUnifiedLanguageTabs';

const EXPEDITION_TRANSLATABLE_FIELDS = [
  'name',
  'description',
  'historical_context',
  'primary_source_quote',
  'primary_source_ref',
  'indigenous_local_perspective',
] as const;
const EXPEDITION_REQUIRED_FIELDS = ['name'] as const;
import '@/lib/maplibre';
import Map, { NavigationControl, Source, Layer, Marker } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  Expedition,
  ExpeditionCreate,
  ExpeditionStopMediaItem,
  Patron,
  ReferenceItem,
  Stop,
  Vessel,
  Character,
} from '@/types/api';
import {
  parseExpeditionBundle,
  parseRouteFile,
  serializeExpeditionBundle,
  serializeRouteToGeoJson,
} from '@/lib/routeFormats';
import { createZipBlob } from '@/lib/zipUtils';

interface ExpeditionsManagerProps {
  expeditions: Expedition[];
  stops: Stop[];
  vessels: Vessel[];
  characters: Character[];
  patrons: Patron[];
  onAddExpedition: (exp: ExpeditionCreate, intermediateStopIds?: number[]) => Promise<void> | void;
  onUpdateExpedition: (id: number, exp: ExpeditionCreate, intermediateStopIds?: number[]) => Promise<void> | void;
  onDeleteExpedition: (id: number) => Promise<void> | void;
  onAddStopToExpedition?: (expId: number, stopId: number) => Promise<void> | void;
  onRemoveStopFromExpedition?: (expId: number, stopId: number) => Promise<void> | void;
  onAddVesselToExpedition?: (expId: number, vesselId: number) => Promise<void> | void;
  onRemoveVesselFromExpedition?: (expId: number, vesselId: number) => Promise<void> | void;
  onAddCharacterToExpedition?: (expId: number, charId: number, role: string) => Promise<void> | void;
  onRemoveCharacterFromExpedition?: (expId: number, charId: number) => Promise<void> | void;
}

export default function ExpeditionsManager({
  expeditions,
  stops,
  vessels,
  characters,
  patrons,
  onAddExpedition,
  onUpdateExpedition,
  onDeleteExpedition,
  onAddStopToExpedition,
  onRemoveStopFromExpedition,
  onAddVesselToExpedition,
  onRemoveVesselFromExpedition,
  onAddCharacterToExpedition,
  onRemoveCharacterFromExpedition,
}: ExpeditionsManagerProps) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingExpedition, setEditingExpedition] = useState<Expedition | null>(null);
  const [managingExpedition, setManagingExpedition] = useState<Expedition | null>(null);
  const [search, setSearch] = useState('');
  const [routeGeometry, setRouteGeometry] = useState<number[][]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bundleInputRef = useRef<HTMLInputElement>(null);
  const [isSteeringMode, setIsSteeringMode] = useState(false);
  const [canvasViewState, setCanvasViewState] = useState({
    longitude: -20,
    latitude: 15,
    zoom: 2,
  });

  const [editorTab, setEditorTab] = useState<'editor' | 'coords'>('editor');
  const [formError, setFormError] = useState<string | null>(null);

  const langTabs = useUnifiedLanguageTabs({
    fields: EXPEDITION_TRANSLATABLE_FIELDS,
    requiredFields: EXPEDITION_REQUIRED_FIELDS,
  });

  // Form shared non-translatable state
  const [formData, setFormData] = useState<
    Pick<
      ExpeditionCreate,
      'start_stop_id' | 'end_stop_id' | 'crew_size' | 'bibliography_links' | 'patron_id'
    >
  >({
    start_stop_id: stops[0]?.id || 1,
    end_stop_id: stops[1]?.id || stops[0]?.id || 1,
    crew_size: 170,
    bibliography_links: [],
    patron_id: null,
  });
  const [references, setReferences] = useState<ReferenceItem[]>([]);

  // Intermediate stops selected for this expedition
  const [intermediateStopIds, setIntermediateStopIds] = useState<number[]>([]);
  const [stopMediaMap, setStopMediaMap] = useState<
    Record<number, { outbound_image_url: string; return_image_url: string }>
  >({});
  const [showStopMediaPanel, setShowStopMediaPanel] = useState(false);
  const [selectedIntermediateCandidate, setSelectedIntermediateCandidate] = useState<number>(
    stops[0]?.id || 0
  );

  // Manifest modal states
  const [selectedManifestStopId, setSelectedManifestStopId] = useState<number>(stops[0]?.id || 0);
  const [selectedVesselId, setSelectedVesselId] = useState<number>(vessels[0]?.id || 0);
  const [selectedCharId, setSelectedCharId] = useState<number>(characters[0]?.id || 0);
  const [charRole, setCharRole] = useState('Captain-Major');

  const handleOpenCreate = () => {
    setEditingExpedition(null);
    setFormError(null);
    setFormData({
      start_stop_id: stops[0]?.id || 1,
      end_stop_id: stops[1]?.id || stops[0]?.id || 1,
      crew_size: 170,
      bibliography_links: [],
      patron_id: null,
    });
    setReferences([]);
    langTabs.resetFromEntity(null, 'pt-BR');
    setIntermediateStopIds([]);
    setStopMediaMap({});
    setShowStopMediaPanel(false);
    setSelectedIntermediateCandidate(stops[0]?.id || 0);
    setIsCreateModalOpen(true);
    setRouteGeometry([]);
    setIsSteeringMode(false);
  };

  const handleOpenEdit = (exp: Expedition) => {
    setEditingExpedition(exp);
    setFormError(null);
    setFormData({
      start_stop_id: exp.start_stop_id,
      end_stop_id: exp.end_stop_id,
      crew_size: exp.crew_size ?? 0,
      bibliography_links: exp.bibliography_links ?? [],
      patron_id: exp.patron_id ?? exp.patron?.id ?? null,
    });
    const initialRefs: ReferenceItem[] =
      exp.references && exp.references.length > 0
        ? exp.references
        : (exp.bibliography_links ?? []).map((link) => ({
            type: 'article' as const,
            url: link.url,
            title: link.title,
          }));
    setReferences(initialRefs);
    langTabs.resetFromEntity(exp, 'pt-BR');
    // Extract stops that are neither start nor end
    const betweenStops = (exp.stops || [])
      .map((s) => s.id)
      .filter((id) => id !== exp.start_stop_id && id !== exp.end_stop_id);
    setIntermediateStopIds(betweenStops);
    const initialMediaMap: Record<number, { outbound_image_url: string; return_image_url: string }> = {};
    for (const item of exp.stop_media || []) {
      initialMediaMap[item.stop_id] = {
        outbound_image_url: item.outbound_image_url || '',
        return_image_url: item.return_image_url || '',
      };
    }
    setStopMediaMap(initialMediaMap);
    setShowStopMediaPanel(false);
    setIsCreateModalOpen(true);
    setRouteGeometry(exp.route_geometry || []);
    setIsSteeringMode(false);
  };

  const updateStopMediaField = (
    stopId: number,
    field: 'outbound_image_url' | 'return_image_url',
    value: string
  ) => {
    setStopMediaMap((prev) => ({
      ...prev,
      [stopId]: {
        outbound_image_url: prev[stopId]?.outbound_image_url || '',
        return_image_url: prev[stopId]?.return_image_url || '',
        [field]: value,
      },
    }));
  };

  const attachedStopIds = Array.from(
    new Set([formData.start_stop_id, ...intermediateStopIds, formData.end_stop_id].filter(Boolean))
  );

  const handleAddIntermediateStop = () => {
    if (!selectedIntermediateCandidate) return;
    if (intermediateStopIds.includes(selectedIntermediateCandidate)) return;
    setIntermediateStopIds([...intermediateStopIds, selectedIntermediateCandidate]);
  };

  const handleRemoveIntermediateStop = (id: number) => {
    setIntermediateStopIds(intermediateStopIds.filter((stopId) => stopId !== id));
  };

  const handleMoveIntermediateStop = (index: number, direction: 'up' | 'down') => {
    const newArr = [...intermediateStopIds];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newArr.length) return;
    const temp = newArr[index];
    newArr[index] = newArr[targetIndex];
    newArr[targetIndex] = temp;
    setIntermediateStopIds(newArr);
  };

  const executeSaveExpedition = async () => {
    const ml = langTabs.buildPayload();
    const cleanedLinks = (formData.bibliography_links || []).filter(
      (link) => link.title.trim() || link.url.trim()
    );
    const stopMediaPayload: ExpeditionStopMediaItem[] = attachedStopIds
      .map((stopId) => {
        const entry = stopMediaMap[stopId];
        const outbound = (entry?.outbound_image_url || '').trim();
        const ret = (entry?.return_image_url || '').trim();
        if (!outbound && !ret) return null;
        return {
          stop_id: stopId,
          outbound_image_url: outbound || null,
          return_image_url: ret || null,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    const payload: ExpeditionCreate = {
      name: ml.name,
      description: ml.description,
      start_stop_id: formData.start_stop_id,
      end_stop_id: formData.end_stop_id,
      crew_size: formData.crew_size,
      patron_id: formData.patron_id,
      historical_context: ml.historical_context || null,
      primary_source_quote: ml.primary_source_quote || null,
      primary_source_ref: ml.primary_source_ref || null,
      indigenous_local_perspective: ml.indigenous_local_perspective || null,
      bibliography_links: cleanedLinks,
      references: sanitizeReferences(references),
      route_geometry: routeGeometry,
      intermediate_stop_ids: intermediateStopIds,
      stop_media: stopMediaPayload,
      source_locale: ml.source_locale,
      translations: ml.translations,
    };

    if (editingExpedition) {
      await onUpdateExpedition(editingExpedition.id, payload, intermediateStopIds);
    } else {
      await onAddExpedition(payload, intermediateStopIds);
    }
    langTabs.setShowIncompleteModal(false);
    setIsCreateModalOpen(false);
  };

  const handleSaveExpedition = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (langTabs.filledLocales.length === 0) {
      setFormError('Preencha o Título da Expedição em pelo menos um idioma.');
      return;
    }
    if (langTabs.missingLocales.length > 0) {
      langTabs.setShowIncompleteModal(true);
      return;
    }
    await executeSaveExpedition();
  };

  const filteredExpeditions = expeditions.filter(
    (e) =>
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.description.toLowerCase().includes(search.toLowerCase())
  );

  const downloadTextFile = (filename: string, content: string, mime = 'application/json') => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleImportTrackFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const coords = parseRouteFile((event.target?.result as string) ?? '', file.name);
        setRouteGeometry(coords);
      } catch (err) {
        alert(err instanceof Error ? err.message : 'Invalid route file format.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportRouteGeoJson = () => {
    if (routeGeometry.length === 0) return;
    try {
      const activeName = (langTabs.activeValues.name ?? '').trim();
      const geojson = serializeRouteToGeoJson(
        routeGeometry,
        activeName || 'Expedition Route'
      );
      const slug = (activeName || 'expedition-route')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      downloadTextFile(`${slug}.geojson`, geojson, 'application/geo+json');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not export route.');
    }
  };

  const handleExportBundle = () => {
    const json = serializeExpeditionBundle(expeditions);
    downloadTextFile('navegacoes-expeditions-bundle.json', json);
  };

  const handleExportZip = () => {
    const entries = [
      {
        name: 'navegacoes-expeditions-bundle.json',
        content: serializeExpeditionBundle(expeditions),
      },
      {
        name: 'LESSON_GUIDE.md',
        content: [
          '# Navegações — Classroom Expedition Package',
          '',
          ...expeditions.map(
            (exp) =>
              `## ${exp.name}\n- Route: ${exp.start?.location ?? '?'} -> ${exp.end?.location ?? '?'}\n- Crew: ${exp.crew_size ?? 0}\n- Context: ${exp.historical_context ?? exp.description}\n`
          ),
        ].join('\n'),
      },
    ];

    for (const exp of expeditions) {
      if (exp.route_geometry && exp.route_geometry.length >= 2) {
        const slug = (exp.name || `expedition-${exp.id}`)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-');
        entries.push({
          name: `routes/${slug}.geojson`,
          content: serializeRouteToGeoJson(exp.route_geometry, exp.name),
        });
      }
    }

    const blob = createZipBlob(entries);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'navegacoes-classroom-pack.zip';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBundleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const imported = parseExpeditionBundle((event.target?.result as string) ?? '');
        const fallbackStopId = stops[0]?.id ?? 1;
        let createdCount = 0;

        for (const item of imported) {
          const payload: ExpeditionCreate = {
            name: item.name,
            description: item.description ?? '',
            start_stop_id: item.start_stop_id || fallbackStopId,
            end_stop_id: item.end_stop_id || fallbackStopId,
            crew_size: item.crew_size ?? 0,
            route_geometry: item.route_geometry ?? [],
            historical_context: item.historical_context ?? null,
            primary_source_quote: item.primary_source_quote ?? null,
            primary_source_ref: item.primary_source_ref ?? null,
            indigenous_local_perspective: item.indigenous_local_perspective ?? null,
            bibliography_links: item.bibliography_links ?? null,
          };
          const waypointIds = (item.stops ?? []).map((s) => s.id).filter(Boolean);
          await onAddExpedition(payload, waypointIds);
          createdCount += 1;
        }
        alert(`Imported ${createdCount} expedition(s) from bundle.`);
      } catch (err) {
        alert(err instanceof Error ? err.message : 'Invalid expedition bundle.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAutoConnectStops = () => {
    const startStop = stops.find((s) => s.id === formData.start_stop_id);
    const endStop = stops.find((s) => s.id === formData.end_stop_id);
    const middleStops = intermediateStopIds
      .map((id) => stops.find((s) => s.id === id))
      .filter(Boolean) as Stop[];
  
    const fullStops = [startStop, ...middleStops, endStop].filter(
      (s): s is Stop => Boolean(s && s.longitude !== 0 && s.latitude !== 0)
    );
    const baselineCoords = fullStops.map((s) => [s.longitude, s.latitude]);
    setRouteGeometry(baselineCoords);
  };

  const handleCanvasMapClick = (e: {lngLat: {lng: number; lat: number} }) => {
    if(!isSteeringMode) return;

    const newCoord: [number, number] = [
      parseFloat(e.lngLat.lng.toFixed(4)),
      parseFloat(e.lngLat.lat.toFixed(4)),
    ];

    setRouteGeometry((prev) => [...prev, newCoord]);
  };

  const handleDragControlPoint = (index: number, lng: number, lat: number) => {
    setRouteGeometry((prev) => {
      const updated = [...prev];
      updated[index] = [parseFloat(lng.toFixed(4)), parseFloat(lat.toFixed(4))];
      return updated;
    });
  };

  const handleUndoLastPoint = () => {
    setRouteGeometry((prev) => prev.slice(0, -1));
  };

  const handleDeletePoint = (index: number) => {
    setRouteGeometry((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-6">
      {/* Top action row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-800/80 p-4 rounded-xl border border-slate-700">
        <div className="w-full sm:w-72">
          <input
            type="text"
            placeholder="Search expeditions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-400 focus:outline-none focus:border-amber-500"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleExportBundle}
            className="px-3 py-2 bg-slate-700/80 hover:bg-slate-600 text-gray-200 text-xs font-medium rounded-lg border border-slate-600 transition cursor-pointer"
            title="Export all expeditions as a JSON bundle"
          >
            ⬇ Export Bundle
          </button>
          <button
            type="button"
            onClick={handleExportZip}
            className="px-3 py-2 bg-slate-700/80 hover:bg-slate-600 text-amber-200 text-xs font-medium rounded-lg border border-amber-500/30 transition cursor-pointer"
            title="Export classroom pack (.zip with JSON, GeoJSON routes and lesson guide)"
          >
            📦 Export .ZIP
          </button>
          <button
            type="button"
            onClick={() => bundleInputRef.current?.click()}
            className="px-3 py-2 bg-slate-700/80 hover:bg-slate-600 text-gray-200 text-xs font-medium rounded-lg border border-slate-600 transition cursor-pointer"
            title="Import expeditions from a JSON bundle"
          >
            ⬆ Import Bundle
          </button>
          <input
            ref={bundleInputRef}
            type="file"
            accept=".json"
            onChange={handleImportBundleFile}
            className="hidden"
          />
          <button
            onClick={handleOpenCreate}
            className="flex-1 sm:flex-initial px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-sm font-medium rounded-lg transition shadow flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>+</span>
            <span>New Expedition</span>
          </button>
        </div>
      </div>

      {/* Table list */}
      <div className="bg-slate-800/80 rounded-xl border border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-slate-900/60 text-xs uppercase text-gray-400 border-b border-slate-700">
              <tr>
                <th className="px-6 py-3">ID</th>
                <th className="px-6 py-3">Expedition Name</th>
                <th className="px-6 py-3">Route (Start ➔ Stops ➔ End)</th>
                <th className="px-6 py-3">Manifest Summary</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/60">
              {filteredExpeditions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-400">
                    No expeditions found. Click &ldquo;New Expedition&rdquo; to create one.
                  </td>
                </tr>
              ) : (
                filteredExpeditions.map((exp) => {
                  const startStop = stops.find((s) => s.id === exp.start_stop_id);
                  const endStop = stops.find((s) => s.id === exp.end_stop_id);
                  const stopsCount = exp.stops?.length || 0;
                  const vesselsCount = exp.vessels?.length || 0;
                  const crewCount = exp.character_links?.length || 0;

                  // Intermediate stops
                  const middleStops = (exp.stops || []).filter(
                    (s) => s.id !== exp.start_stop_id && s.id !== exp.end_stop_id
                  );

                  return (
                    <tr key={exp.id} className="hover:bg-slate-700/30 transition">
                      <td className="px-6 py-4 font-mono text-xs text-gray-400">#{exp.id}</td>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-white">{exp.name}</div>
                        <div className="text-xs text-gray-400 max-w-xs truncate" title={exp.description}>
                          {exp.description}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs">
                        <div className="flex flex-col gap-1">
                          <div className="text-amber-300 flex items-center gap-1.5 font-medium">
                            <span>🚩</span>
                            <span>{startStop?.location || `Stop #${exp.start_stop_id}`}</span>
                          </div>
                          {middleStops.length > 0 && (
                            <div className="text-gray-400 text-[11px] pl-4 border-l border-slate-700 space-y-0.5">
                              {middleStops.map((ms, idx) => (
                                <div key={ms.id} className="text-slate-300">
                                  ↓ {ms.location} ({ms.data})
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="text-emerald-300 flex items-center gap-1.5 font-medium">
                            <span>🏁</span>
                            <span>{endStop?.location || `Stop #${exp.end_stop_id}`}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          <span className="px-2 py-0.5 bg-slate-900 border border-slate-700 rounded text-xs text-blue-300" title="Assigned Vessels">
                            ⛵ {vesselsCount} Ships
                          </span>
                          <span className="px-2 py-0.5 bg-slate-900 border border-slate-700 rounded text-xs text-purple-300" title="Recorded Total Historical Crew">
                            👥 {exp.crew_size ?? 0} Crew
                          </span>
                          <span className="px-2 py-0.5 bg-slate-900 border border-slate-700 rounded text-xs text-indigo-300" title="Historical Named Figures / Officers">
                            📜 {crewCount} Officers
                          </span>
                          <span className="px-2 py-0.5 bg-slate-900 border border-slate-700 rounded text-xs text-amber-300" title="Waypoints & Stops">
                            📍 {stopsCount} Stops
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => setManagingExpedition(exp)}
                          className="px-3 py-1 bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 border border-amber-500/40 text-xs font-medium rounded transition"
                        >
                          Manage Manifest
                        </button>
                        <button
                          onClick={() => handleOpenEdit(exp)}
                          className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-xs font-medium rounded text-slate-200 transition"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => onDeleteExpedition(exp.id)}
                          className="px-3 py-1 bg-red-900/40 hover:bg-red-800/60 text-red-300 text-xs font-medium rounded border border-red-700/50 transition"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal for Create/Edit Expedition (Includes Start, End, and Intermediate Stops!) */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 w-full max-w-2xl shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-slate-700">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {editingExpedition ? `Edit Expedition #${editingExpedition.id}` : 'Create New Expedition'}
                </h3>
                <p className="text-xs text-gray-400">
                  Define expedition details, departure, destination, and all intermediate stops.
                </p>
              </div>
              <button onClick={() => setIsCreateModalOpen(false)} className="text-gray-400 hover:text-white text-lg">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveExpedition} className="space-y-4">
              <LanguageTabsBar
                activeLocale={langTabs.activeLocale}
                onSelectLocale={langTabs.setActiveLocale}
                valuesByLocale={langTabs.valuesByLocale}
                requiredFields={EXPEDITION_REQUIRED_FIELDS}
                allFields={EXPEDITION_TRANSLATABLE_FIELDS}
                highlightAttention={langTabs.highlightAttention}
                containerRef={langTabs.languageBarRef}
              />

              {formError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Expedition Title ({langTabs.activeLocale.toUpperCase()}) *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Primeira Viagem à Índia"
                  value={langTabs.activeValues.name ?? ''}
                  onChange={(e) => langTabs.updateField('name', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Historical Description ({langTabs.activeLocale.toUpperCase()})
                </label>
                <textarea
                  rows={2}
                  placeholder="Historical scope, mission, significance..."
                  value={langTabs.activeValues.description ?? ''}
                  onChange={(e) => langTabs.updateField('description', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Start & End Stops */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-amber-400 mb-1 flex items-center gap-1.5">
                    <span>🚩</span> Start Stop (Departure) *
                  </label>
                  {stops.length === 0 ? (
                    <p className="text-xs text-amber-400">Add stops first in the Stops tab.</p>
                  ) : (
                    <select
                      value={formData.start_stop_id}
                      onChange={(e) => setFormData({ ...formData, start_stop_id: parseInt(e.target.value) })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                    >
                      {stops.map((s) => (
                        <option key={s.id} value={s.id}>
                          #{s.id} {s.location} ({s.data})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-emerald-400 mb-1 flex items-center gap-1.5">
                    <span>🏁</span> End Stop (Destination) *
                  </label>
                  {stops.length === 0 ? (
                    <p className="text-xs text-amber-400">Add stops first in the Stops tab.</p>
                  ) : (
                    <select
                      value={formData.end_stop_id}
                      onChange={(e) => setFormData({ ...formData, end_stop_id: parseInt(e.target.value) })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                    >
                      {stops.map((s) => (
                        <option key={s.id} value={s.id}>
                          #{s.id} {s.location} ({s.data})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Recorded Historical Crew Complement & Patron */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1 flex items-center justify-between">
                    <span>Recorded Crew Size *</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="e.g. 170"
                    value={formData.crew_size ?? 0}
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      setFormData({ ...formData, crew_size: isNaN(val) ? 0 : Math.max(0, val) });
                    }}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">
                    Expedition Patron / Sponsor
                  </label>
                  <select
                    value={formData.patron_id ?? ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        patron_id: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="">None / Unassigned</option>
                    {patrons.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                        {p.kingdom_or_institution ? ` — ${p.kingdom_or_institution}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* STOPS BETWEEN START AND END (INTERMEDIATE WAYPOINTS) */}
              <div className="bg-slate-900/70 p-4 rounded-xl border border-slate-700/80 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-amber-400 flex items-center gap-2">
                      <span>📍</span> Route Stops Between Start and End
                    </h4>
                    <p className="text-xs text-gray-400">
                      Add and order the waypoints visited along this voyage route.
                    </p>
                  </div>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-gray-300">
                    {intermediateStopIds.length} Intermediate Stop(s)
                  </span>
                </div>

                {/* Candidate Dropdown + Add button */}
                <div className="flex gap-2">
                  <select
                    value={selectedIntermediateCandidate}
                    onChange={(e) => setSelectedIntermediateCandidate(parseInt(e.target.value))}
                    className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  >
                    {stops
                      .filter(
                        (s) =>
                          s.id !== formData.start_stop_id &&
                          s.id !== formData.end_stop_id &&
                          !intermediateStopIds.includes(s.id)
                      )
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          #{s.id} {s.location} ({s.data})
                        </option>
                      ))}
                    {stops.filter(
                      (s) =>
                        s.id !== formData.start_stop_id &&
                        s.id !== formData.end_stop_id &&
                        !intermediateStopIds.includes(s.id)
                    ).length === 0 && (
                      <option disabled value={0}>
                        No other stops available
                      </option>
                    )}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddIntermediateStop}
                    disabled={
                      stops.filter(
                        (s) =>
                          s.id !== formData.start_stop_id &&
                          s.id !== formData.end_stop_id &&
                          !intermediateStopIds.includes(s.id)
                      ).length === 0
                    }
                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-xs font-semibold text-white rounded-lg transition"
                  >
                    + Add Stop
                  </button>
                </div>

                {/* Ordered List of Intermediate Stops */}
                {intermediateStopIds.length === 0 ? (
                  <p className="text-xs text-gray-500 italic py-2">
                    No intermediate stops added yet. (Voyage goes directly from departure to destination).
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {intermediateStopIds.map((id, index) => {
                      const stop = stops.find((s) => s.id === id);
                      return (
                        <div
                          key={id}
                          className="flex items-center justify-between gap-3 bg-slate-800 px-3 py-2 rounded-lg border border-slate-700 text-xs text-slate-200"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span className="font-mono text-amber-400 font-bold">
                              #{index + 1}
                            </span>
                            <span className="font-medium text-white">{stop?.location}</span>
                            <span className="text-gray-400 font-mono">({stop?.data})</span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleMoveIntermediateStop(index, 'up')}
                              disabled={index === 0}
                              className="px-1.5 py-0.5 rounded bg-slate-700 hover:bg-slate-600 disabled:opacity-30 text-[11px]"
                              title="Move stop earlier"
                            >
                              ▲
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveIntermediateStop(index, 'down')}
                              disabled={index === intermediateStopIds.length - 1}
                              className="px-1.5 py-0.5 rounded bg-slate-700 hover:bg-slate-600 disabled:opacity-30 text-[11px]"
                              title="Move stop later"
                            >
                              ▼
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveIntermediateStop(id)}
                              className="px-2 py-0.5 rounded bg-red-900/40 hover:bg-red-800 text-red-300 text-xs font-bold transition ml-1"
                              title="Remove stop"
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Per-Expedition Outbound / Return Stop Images */}
              <div className="bg-slate-900/70 p-4 rounded-xl border border-slate-700/80 space-y-3">
                <button
                  type="button"
                  onClick={() => setShowStopMediaPanel((v) => !v)}
                  className="w-full flex items-center justify-between text-left"
                >
                  <div>
                    <h4 className="text-sm font-semibold text-amber-400 flex items-center gap-2">
                      <span>🖼️</span> Imagens da Escala nesta Expedição (Ida / Volta)
                    </h4>
                    <p className="text-xs text-gray-400">
                      Opcional: defina imagens específicas de ida e/ou volta para cada porto/escala nesta expedição.
                    </p>
                  </div>
                  <span className="text-xs px-2 py-1 rounded bg-slate-800 border border-slate-700 text-amber-300 font-semibold">
                    {showStopMediaPanel ? '▲ Recolher' : `▼ Expandir (${attachedStopIds.length})`}
                  </span>
                </button>

                {showStopMediaPanel && (
                  <div className="space-y-3 pt-2 border-t border-slate-800">
                    {attachedStopIds.map((stopId) => {
                      const stop = stops.find((s) => s.id === stopId);
                      const media = stopMediaMap[stopId] || {
                        outbound_image_url: '',
                        return_image_url: '',
                      };
                      const roleTag =
                        stopId === formData.start_stop_id
                          ? 'Partida'
                          : stopId === formData.end_stop_id
                            ? 'Chegada'
                            : 'Escala';
                      return (
                        <div
                          key={stopId}
                          className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-white">
                              {stop?.location || `Stop #${stopId}`}
                            </span>
                            <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-amber-300">
                              {roleTag}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <ImageUploader
                              label="Imagem de Ida"
                              value={media.outbound_image_url}
                              onChange={(url) => updateStopMediaField(stopId, 'outbound_image_url', url)}
                            />
                            <ImageUploader
                              label="Imagem de Volta"
                              value={media.return_image_url}
                              onChange={(url) => updateStopMediaField(stopId, 'return_image_url', url)}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Historical Context & Primary Sources */}
              <div className="bg-slate-900/70 p-4 rounded-xl border border-slate-700/80 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-amber-400 flex items-center gap-2">
                    <span>📜</span> Historical Context & Primary Sources
                  </h4>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">
                    Historical Context ({langTabs.activeLocale.toUpperCase()})
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Geopolitical background, trade routes, royal patronage..."
                    value={langTabs.activeValues.historical_context ?? ''}
                    onChange={(e) => langTabs.updateField('historical_context', e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">
                      Primary Source Quote ({langTabs.activeLocale.toUpperCase()})
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Excerpt from chronicler or logbook..."
                      value={langTabs.activeValues.primary_source_quote ?? ''}
                      onChange={(e) => langTabs.updateField('primary_source_quote', e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">
                      Source Reference ({langTabs.activeLocale.toUpperCase()})
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Álvaro Velho, Roteiro (1498)"
                      value={langTabs.activeValues.primary_source_ref ?? ''}
                      onChange={(e) => langTabs.updateField('primary_source_ref', e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">
                    Indigenous / Local Perspective ({langTabs.activeLocale.toUpperCase()})
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Local societies, indigenous accounts, non-European context..."
                    value={langTabs.activeValues.indigenous_local_perspective ?? ''}
                    onChange={(e) =>
                      langTabs.updateField('indigenous_local_perspective', e.target.value)
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <ReferencesEditor
                  references={references}
                  onChange={setReferences}
                  title="Referências & Fontes"
                />
              </div>

              {/* Oceanic Route Track & Visual Steering Canvas */}
              <div className="bg-slate-900/70 p-4 rounded-xl border border-slate-700/80 space-y-3">
                {/* Header & Controls Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-amber-400 flex items-center gap-2">
                      <span>🌊</span> Oceanic Route Track & Visual Steering Canvas
                    </h4>
                    <p className="text-xs text-gray-400">
                      Trace or steer the nautical path across the ocean to curve around landmasses.
                    </p>
                  </div>

                  {/* Canvas Toolbar Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAutoConnectStops}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded text-xs text-amber-300 font-medium transition cursor-pointer"
                      title="Connect start, waypoints, and end stops as a starting baseline"
                    >
                      ⚡ Auto-Connect
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsSteeringMode(!isSteeringMode)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold transition border cursor-pointer ${
                        isSteeringMode
                          ? 'bg-amber-600 text-white border-amber-500 shadow-md'
                          : 'bg-slate-800 hover:bg-slate-700 text-gray-300 border-slate-600'
                      }`}
                    >
                      {isSteeringMode ? '✏️ Adding Points (Click Map)' : '+ Click to Steer'}
                    </button>

                    {routeGeometry.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={handleUndoLastPoint}
                          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded text-xs text-gray-300 transition cursor-pointer"
                          title="Remove last point"
                        >
                          ↺ Undo
                        </button>
                        <button
                          type="button"
                          onClick={() => setRouteGeometry([])}
                          className="px-2 py-1 bg-red-900/40 hover:bg-red-800/60 border border-red-700/40 rounded text-xs text-red-300 transition cursor-pointer"
                        >
                          Clear
                        </button>
                      </>
                    )}

                    {/* Upload KML / GPX / GeoJSON file button */}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded text-xs text-gray-200 transition cursor-pointer"
                    >
                      📁 Import KML/GPX/GeoJSON
                    </button>
                    {routeGeometry.length > 0 && (
                      <button
                        type="button"
                        onClick={handleExportRouteGeoJson}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded text-xs text-emerald-300 transition cursor-pointer"
                      >
                        ⬇ Export GeoJSON
                      </button>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".geojson,.json,.kml,.gpx"
                      onChange={handleImportTrackFile}
                      className="hidden"
                    />
                  </div>
                </div>

                {/* Embedded Interactive Steering Canvas */}
                <div className="w-full h-80 rounded-xl overflow-hidden border border-slate-700 relative shadow-inner">
                  <Map
                    initialViewState={canvasViewState}
                    style={{ width: '100%', height: '100%' }}
                    mapStyle="https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
                    onClick={handleCanvasMapClick}
                    cursor={isSteeringMode ? 'crosshair' : 'grab'}
                  >
                    <NavigationControl position="top-right" />

                    {/* 1. Stop Reference Pins (Departure 🚩, Waypoints ⚓, Destination 🏁) */}
                    {(() => {
                      const startStop = stops.find((s) => s.id === formData.start_stop_id);
                      const endStop = stops.find((s) => s.id === formData.end_stop_id);
                      return (
                        <>
                          {startStop && startStop.longitude !== 0 && (
                            <Marker
                              longitude={startStop.longitude}
                              latitude={startStop.latitude}
                              anchor="bottom"
                            >
                              <div className="pointer-events-none select-none flex flex-col items-center filter drop-shadow">
                                <span className="text-sm">🚩</span>
                                <span className="text-[10px] font-medium bg-slate-900/80 px-1 rounded text-amber-300 border border-slate-700">
                                  {startStop.location}
                                </span>
                              </div>
                            </Marker>
                          )}
                          {intermediateStopIds.map((id) => {
                            const stp = stops.find((s) => s.id === id);
                            if (!stp || stp.longitude === 0) return null;
                            return (
                              <Marker
                                key={`canvas-mid-${stp.id}`}
                                longitude={stp.longitude}
                                latitude={stp.latitude}
                                anchor="bottom"
                              >
                                <div className="pointer-events-none select-none flex flex-col items-center filter drop-shadow">
                                  <span className="text-sm">⚓</span>
                                  <span className="text-[10px] font-medium bg-slate-900/80 px-1 rounded text-sky-300 border border-slate-700">
                                    {stp.location}
                                  </span>
                                </div>
                              </Marker>
                            );
                          })}
                          {endStop && endStop.id !== startStop?.id && endStop.longitude !== 0 && (
                            <Marker
                              longitude={endStop.longitude}
                              latitude={endStop.latitude}
                              anchor="bottom"
                            >
                              <div className="pointer-events-none select-none flex flex-col items-center filter drop-shadow">
                                <span className="text-sm">🏁</span>
                                <span className="text-[10px] font-medium bg-slate-900/80 px-1 rounded text-emerald-300 border border-slate-700">
                                  {endStop.location}
                                </span>
                              </div>
                            </Marker>
                          )}
                        </>
                      );
                    })()}

                    {/* 2. Render Current Route Line */}
                    {routeGeometry.length >= 2 && (
                      <Source
                        id="canvas-route-source"
                        type="geojson"
                        data={{
                          type: 'Feature',
                          geometry: {
                            type: 'LineString',
                            coordinates: routeGeometry,
                          },
                          properties: {},
                        }}
                      >
                        <Layer
                          id="canvas-route-line"
                          type="line"
                          paint={{
                            'line-color': '#fbbf24',
                            'line-width': 3,
                            'line-dasharray': [2, 1.5],
                          }}
                        />
                      </Source>
                    )}

                    {/* 3. Render Draggable Control Handles on the Line */}
                    {routeGeometry.map((coord, index) => (
                      <Marker
                        key={`ctrl-${index}`}
                        longitude={coord[0]}
                        latitude={coord[1]}
                        anchor="center"
                        draggable
                        onDragEnd={(e) => handleDragControlPoint(index, e.lngLat.lng, e.lngLat.lat)}
                      >
                        <div
                          onClick={(e) => e.stopPropagation()}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleDeletePoint(index);
                          }}
                          className="w-3.5 h-3.5 rounded-full bg-amber-400 border-2 border-slate-900 shadow-md hover:scale-150 transition-transform cursor-move"
                          title={`Point #${index + 1}: [${coord[0]}, ${coord[1]}] (Drag to bend, right-click to delete)`}
                        />
                      </Marker>
                    ))}
                  </Map>

                  {/* Hint pill at the bottom of the canvas */}
                  <div className="absolute bottom-2 left-3 bg-slate-900/80 px-2 py-0.5 rounded text-[11px] text-gray-400 border border-slate-700 pointer-events-none">
                    {isSteeringMode
                      ? '🎯 Click anywhere in the ocean to drop a steering point'
                      : '✋ Drag amber circles to bend the line around landmasses | Right-click point to delete'}
                  </div>
                </div>

                {/* Track points count badge & status */}
                <div className="text-xs text-gray-400 flex items-center justify-between">
                  <span>
                    Current track: <strong className="text-amber-400">{routeGeometry.length}</strong> points
                  </span>
                  {routeGeometry.length > 0 ? (
                    <span className="text-emerald-400 text-[11px]">✓ Ready to save with expedition</span>
                  ) : (
                    <span className="text-gray-500 italic text-[11px]">
                      No custom path (route defaults to straight stop-to-stop links)
                    </span>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm text-gray-200 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={stops.length === 0}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 rounded-lg text-sm font-semibold text-white transition shadow"
                >
                  {editingExpedition ? 'Save Changes' : 'Create Expedition'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal for Managing Manifest (Fleet, Crew, and Stops) */}
      {managingExpedition && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 w-full max-w-2xl shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-slate-700">
              <div>
                <h3 className="text-lg font-bold text-white">Manifest: {managingExpedition.name}</h3>
                <p className="text-xs text-gray-400">Connect vessels, waypoints, and crew members</p>
              </div>
              <button onClick={() => setManagingExpedition(null)} className="text-gray-400 hover:text-white text-lg">
                ✕
              </button>
            </div>

            {/* 1. Fleet */}
            <div className="bg-slate-900/60 p-4 rounded-lg border border-slate-700/80 space-y-3">
              <h4 className="text-sm font-bold text-amber-400 flex items-center gap-2">
                <span>⛵</span> Fleet (Vessels Assigned)
              </h4>
              <div className="flex flex-wrap gap-2">
                {(managingExpedition.vessels || []).length === 0 ? (
                  <p className="text-xs text-gray-400">No vessels attached to this voyage yet.</p>
                ) : (
                  managingExpedition.vessels?.map((v) => (
                    <div
                      key={v.id}
                      className="inline-flex items-center gap-2 px-3 py-1 rounded bg-slate-800 border border-slate-700 text-xs text-slate-200"
                    >
                      <span>{v.name}</span>
                      <button
                        onClick={() => onRemoveVesselFromExpedition?.(managingExpedition.id, v.id)}
                        className="text-red-400 hover:text-red-300 font-bold"
                        title="Remove vessel"
                      >
                        ×
                      </button>
                    </div>
                  ))
                )}
              </div>
              <div className="flex gap-2 pt-2">
                <select
                  value={selectedVesselId}
                  onChange={(e) => setSelectedVesselId(parseInt(e.target.value))}
                  className="bg-slate-800 border border-slate-700 rounded px-2.5 py-1 text-xs text-white"
                >
                  {vessels.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onAddVesselToExpedition?.(managingExpedition.id, selectedVesselId)}
                  disabled={vessels.length === 0}
                  className="px-3 py-1 bg-amber-600 hover:bg-amber-500 rounded text-xs font-semibold text-white transition"
                >
                  + Add to Fleet
                </button>
              </div>
            </div>

            {/* 2. Crew */}
            <div className="bg-slate-900/60 p-4 rounded-lg border border-slate-700/80 space-y-3">
              <h4 className="text-sm font-bold text-amber-400 flex items-center gap-2">
                <span>👥</span> Expedition Crew & Historical Figures
              </h4>
              <div className="flex flex-wrap gap-2">
                {(managingExpedition.character_links || []).length === 0 ? (
                  <p className="text-xs text-gray-400">No crew registered for this expedition.</p>
                ) : (
                  managingExpedition.character_links?.map((link) => (
                    <div
                      key={link.character.id}
                      className="inline-flex items-center gap-2 px-3 py-1 rounded bg-slate-800 border border-slate-700 text-xs text-slate-200"
                    >
                      <span className="font-semibold text-white">{link.character.name}</span>
                      <span className="text-amber-300">({link.role})</span>
                      <button
                        onClick={() => onRemoveCharacterFromExpedition?.(managingExpedition.id, link.character.id)}
                        className="text-red-400 hover:text-red-300 font-bold"
                        title="Remove character"
                      >
                        ×
                      </button>
                    </div>
                  ))
                )}
              </div>
              <div className="flex flex-col sm:flex-row gap-2 pt-2">
                <select
                  value={selectedCharId}
                  onChange={(e) => setSelectedCharId(parseInt(e.target.value))}
                  className="bg-slate-800 border border-slate-700 rounded px-2.5 py-1 text-xs text-white"
                >
                  {characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.char_class})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Role (e.g. Captain, Pilot)"
                  value={charRole}
                  onChange={(e) => setCharRole(e.target.value)}
                  className="bg-slate-800 border border-slate-700 rounded px-2.5 py-1 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => onAddCharacterToExpedition?.(managingExpedition.id, selectedCharId, charRole)}
                  disabled={characters.length === 0}
                  className="px-3 py-1 bg-amber-600 hover:bg-amber-500 rounded text-xs font-semibold text-white transition whitespace-nowrap"
                >
                  + Add to Crew
                </button>
              </div>
            </div>

            {/* 3. Stops Waypoints */}
            <div className="bg-slate-900/60 p-4 rounded-lg border border-slate-700/80 space-y-3">
              <h4 className="text-sm font-bold text-amber-400 flex items-center gap-2">
                <span>📍</span> Route Stops / Intermediate Waypoints
              </h4>
              <div className="flex flex-wrap gap-2">
                {(managingExpedition.stops || []).length === 0 ? (
                  <p className="text-xs text-gray-400">No waypoints added yet.</p>
                ) : (
                  managingExpedition.stops?.map((s) => (
                    <div
                      key={s.id}
                      className="inline-flex items-center gap-2 px-3 py-1 rounded bg-slate-800 border border-slate-700 text-xs text-slate-200"
                    >
                      <span>{s.location} ({s.data})</span>
                      <button
                        onClick={() => onRemoveStopFromExpedition?.(managingExpedition.id, s.id)}
                        className="text-red-400 hover:text-red-300 font-bold"
                        title="Remove stop"
                      >
                        ×
                      </button>
                    </div>
                  ))
                )}
              </div>
              <div className="flex gap-2 pt-2">
                <select
                  value={selectedManifestStopId}
                  onChange={(e) => setSelectedManifestStopId(parseInt(e.target.value))}
                  className="bg-slate-800 border border-slate-700 rounded px-2.5 py-1 text-xs text-white"
                >
                  {stops.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.location} ({s.data})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onAddStopToExpedition?.(managingExpedition.id, selectedManifestStopId)}
                  disabled={stops.length === 0}
                  className="px-3 py-1 bg-amber-600 hover:bg-amber-500 rounded text-xs font-semibold text-white transition"
                >
                  + Add Waypoint
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-700">
              <button
                type="button"
                onClick={() => setManagingExpedition(null)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm text-gray-200 transition"
              >
                Close Manifest
              </button>
            </div>
          </div>
        </div>
      )}

      <IncompleteTranslationsModal
        isOpen={langTabs.showIncompleteModal}
        filledLocales={langTabs.filledLocales}
        missingLocales={langTabs.missingLocales}
        onConfirmSave={executeSaveExpedition}
        onAddMoreLanguages={langTabs.triggerAttentionHighlight}
        onCancel={() => langTabs.setShowIncompleteModal(false)}
      />
    </div>
  );
}
