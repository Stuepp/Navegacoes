'use client';

import React, { useMemo, useState, useRef, useCallback, useEffect } from 'react';
import '@/lib/maplibre';
import Map, { NavigationControl, Source, Layer, Marker, Popup, type MapRef } from 'react-map-gl/maplibre';
import type { ProjectionSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { FilterState } from '@/components/FilterPanel';
import { Expedition, HistoricalTerritory, Stop } from '@/types/api';
import { getRouteBounds } from '@/lib/geoUtils';
import { getTranslations, type Locale } from '@/lib/i18n';
import { getLocalizedText } from '@/lib/localizeEntity';
import ReferencesList from '@/components/explorer/ReferencesList';
import WaypointContextSection from '@/components/explorer/WaypointContextSection';
import LayerControl, {
  type HistoricalLayerState,
} from '@/components/explorer/LayerControl';
import Map3DFleetOverlay from '@/components/Map3DFleetOverlay';

interface ExpeditionMapProps {
  filters?: FilterState;
  expeditions: Expedition[];
  selectedExpeditionId?: number | null;
  focusRequestKey?: number;
  onSelectExpedition?: (id: number) => void;
  onSelectStop?: (stop: Stop, expeditionId?: number) => void;
  projection?: 'globe' | 'mercator';
  onProjectionChange?: (projection: 'globe' | 'mercator') => void;
  playbackCoord?: [number, number] | null;
  playbackBearing?: number;
  flyToTarget?: { longitude: number; latitude: number; zoom?: number; key: number } | null;
  compareIds?: [number | null, number | null] | null;
  isInspectorOpen?: boolean;
  locale?: Locale;
  territories?: HistoricalTerritory[];
  activeYear?: number;
  classroomFocusedStop?: Stop | null;
}

interface ActiveStopItem {
  stop: Stop;
  expId: number;
  expName: string;
  isStart: boolean;
  isEnd: boolean;
}

const MAP_STYLES = {
  voyager: {
    name: 'Colored (Voyager)',
    url: 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json',
    icon: '🎨',
  },
  liberty: {
    name: 'Vibrant (Liberty)',
    url: 'https://tiles.openfreemap.org/styles/liberty',
    icon: '🌿',
  },
  dark: {
    name: 'Dark Matter',
    url: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
    icon: '🌑',
  },
} as const;

type MapStyleKey = keyof typeof MAP_STYLES;

export default function ExpeditionMap({
  expeditions,
  selectedExpeditionId = null,
  focusRequestKey = 0,
  onSelectExpedition,
  onSelectStop,
  projection: controlledProjection,
  onProjectionChange,
  playbackCoord = null,
  playbackBearing = 0,
  flyToTarget = null,
  compareIds = null,
  isInspectorOpen = false,
  locale = 'pt-BR',
  territories = [],
  activeYear = 1500,
  classroomFocusedStop = null,
}: ExpeditionMapProps) {
  const mapRef = useRef<MapRef | null>(null);
  const t = getTranslations(locale);
  const ml = t.mapLayers;

  const [selectedStop, setSelectedStop] = useState<{
    stop: Stop;
    expId?: number;
    expeditionName?: string;
  } | null>(null);

  const [selectedTerritory, setSelectedTerritory] = useState<{
    territory: HistoricalTerritory;
    longitude: number;
    latitude: number;
  } | null>(null);

  const [selectedSphere, setSelectedSphere] = useState<{
    id: string;
    name: string;
    color: string;
    description: string;
    longitude: number;
    latitude: number;
  } | null>(null);

  const [hoveredSphere, setHoveredSphere] = useState<{
    id: string;
    name: string;
    color: string;
    description: string;
    x: number;
    y: number;
  } | null>(null);

  // Globe vs Flat map projection state (supports controlled or uncontrolled mode)
  const [internalProjection, setInternalProjection] = useState<'globe' | 'mercator'>('globe');
  const projection = controlledProjection ?? internalProjection;
  const updateProjection = useCallback(
    (next: 'globe' | 'mercator') => {
      setInternalProjection(next);
      onProjectionChange?.(next);
    },
    [onProjectionChange]
  );

  // Colored map style state (Default to CARTO Voyager)
  const [activeStyleKey, setActiveStyleKey] = useState<MapStyleKey>('voyager');
  const [historicalLayers, setHistoricalLayers] = useState<HistoricalLayerState>({
    officialBorders: true,
    indigenousAndDecentralized: true,
    tordesillas: false,
    windsAndCurrents: false,
    empires: false,
  });
  const [fleet3DFallback, setFleet3DFallback] = useState(false);

  const playbackVessels = useMemo(
    () => expeditions.find((e) => e.id === selectedExpeditionId)?.vessels ?? [],
    [expeditions, selectedExpeditionId]
  );

  // Smoothly fit bounds when selectedExpeditionId changes or focus is requested
  useEffect(() => {
    if (selectedExpeditionId == null || !mapRef.current) return;
    const targetExp = expeditions.find((e) => e.id === selectedExpeditionId);
    if (!targetExp) return;

    let coords: number[][] = [];
    if (targetExp.route_geometry && targetExp.route_geometry.length >= 2) {
      coords = targetExp.route_geometry;
    } else {
      const pts = [
        targetExp.start,
        ...(targetExp.stops ?? []),
        targetExp.end,
      ].filter((s): s is Stop => Boolean(s && (s.longitude !== 0 || s.latitude !== 0)));
      coords = pts.map((s) => [s.longitude, s.latitude]);
    }

    const bounds = getRouteBounds(coords);
    if (bounds) {
      try {
        mapRef.current.fitBounds(bounds, {
          padding: { top: 96, bottom: 80, left: 80, right: 80 },
          duration: 1000,
          maxZoom: 5.5,
        });
      } catch {
        // Ignore if map not ready
      }
    }
  }, [selectedExpeditionId, focusRequestKey, expeditions]);

  useEffect(() => {
    if (!flyToTarget || !mapRef.current) return;
    try {
      mapRef.current.flyTo({
        center: [flyToTarget.longitude, flyToTarget.latitude],
        zoom: flyToTarget.zoom ?? 4.5,
        duration: 1100,
      });
    } catch {
      // Ignore if map not ready
    }
  }, [flyToTarget]);

  const applySky = useCallback((mapInstance: { setSky?: (sky: Record<string, unknown>) => void } | null | undefined) => {
    if (mapInstance && typeof mapInstance.setSky === 'function') {
      try {
        mapInstance.setSky({
          'sky-color': '#030712',
          'horizon-color': '#38bdf8',
          'fog-color': '#0f172a',
          'fog-ground-blend': 0.5,
          'atmosphere-blend': 0.85,
        });
      } catch (err) {
        console.warn('MapLibre setSky not applicable to current style:', err);
      }
    }
  }, []);

  const handleSwitchToGlobe = () => {
    updateProjection('globe');
    mapRef.current?.flyTo({
      center: [-20, 5],
      zoom: 1.35,
      pitch: 0,
      duration: 1000,
    });
  };

  const handleSwitchToFlat = () => {
    updateProjection('mercator');
    mapRef.current?.flyTo({
      center: [-20, 15],
      zoom: 2.2,
      pitch: 0,
      duration: 1000,
    });
  };

  const handleRecenter = () => {
    if (projection === 'globe') {
      mapRef.current?.flyTo({
        center: [-20, 5],
        zoom: 1.35,
        pitch: 0,
        duration: 800,
      });
    } else {
      mapRef.current?.flyTo({
        center: [-20, 15],
        zoom: 2.2,
        pitch: 0,
        duration: 800,
      });
    }
  };

  // 1. Transform active expeditions into GeoJSON LineStrings
  const routesGeoJSON = useMemo(() => {
    const features: GeoJSON.Feature<GeoJSON.LineString>[] = [];

    (expeditions || []).forEach((exp) => {
      let coordinates: number[][] = [];

      if (exp.route_geometry && exp.route_geometry.length >= 2) {
        coordinates = exp.route_geometry;
      } else {
        const startStop = exp.start || exp.stops?.find((s) => s.id === exp.start_stop_id);
        const middleStops = (exp.stops || []).filter(
          (s) => s && s.id !== exp.start_stop_id && s.id !== exp.end_stop_id
        );
        const endStop = exp.end || exp.stops?.find((s) => s.id === exp.end_stop_id);
        const stopsList: Stop[] = [startStop, ...middleStops, endStop].filter(
          (s): s is Stop => Boolean(s && (s.longitude !== 0 || s.latitude !== 0))
        );

        coordinates = stopsList.map((s) => [s.longitude, s.latitude]);
      }

      if (coordinates.length >= 2) {
        features.push({
          type: 'Feature',
          properties: {
            id: exp.id,
            name: exp.name,
            description: exp.description,
            crew_size: exp.crew_size || 0,
            vesselsCount: exp.vessels?.length || 0,
          },
          geometry: {
            type: 'LineString',
            coordinates,
          },
        });
      }
    });

    const featureCollection: GeoJSON.FeatureCollection<GeoJSON.LineString> = {
      type: 'FeatureCollection',
      features,
    };

    return featureCollection;
  }, [expeditions]);

  // 2. Collect unique stops from active expeditions with correct Departure (🚩), Waypoint (⚓), Arrival (🏁) identification
  const activeStops = useMemo<ActiveStopItem[]>(() => {
    const stopDict: Record<number, ActiveStopItem> = {};

    (expeditions || []).forEach((exp) => {
      // 1. Departure Start Stop
      const startStop = exp.start || exp.stops?.find((s) => s.id === exp.start_stop_id);
      if (startStop && (startStop.longitude !== 0 || startStop.latitude !== 0)) {
        stopDict[startStop.id] = {
          stop: startStop,
          expId: exp.id,
          expName: exp.name,
          isStart: true,
          isEnd: false,
        };
      }

      // 2. Intermediate Waypoints
      (exp.stops || []).forEach((stop) => {
        if (
          stop &&
          stop.id !== exp.start_stop_id &&
          stop.id !== exp.end_stop_id &&
          (stop.longitude !== 0 || stop.latitude !== 0)
        ) {
          if (!stopDict[stop.id]) {
            stopDict[stop.id] = {
              stop,
              expId: exp.id,
              expName: exp.name,
              isStart: false,
              isEnd: false,
            };
          }
        }
      });

      // 3. Destination Arrival Stop
      const endStop = exp.end || exp.stops?.find((s) => s.id === exp.end_stop_id);
      if (endStop && (endStop.longitude !== 0 || endStop.latitude !== 0)) {
        // If end stop is distinct from start, mark as arrival
        if (endStop.id !== startStop?.id) {
          stopDict[endStop.id] = {
            stop: endStop,
            expId: exp.id,
            expName: exp.name,
            isStart: false,
            isEnd: true,
          };
        }
      }
    });

    return Object.values(stopDict);
  }, [expeditions]);

  const hasSelection = selectedExpeditionId !== null;
  const activeIdExpr = selectedExpeditionId ?? -1;
  const compareIdA = compareIds?.[0] ?? -1;
  const compareIdB = compareIds?.[1] ?? -1;
  const hasCompare = compareIdA !== -1 || compareIdB !== -1;

  // Period-filtered historical territories grouped by category
  const territoryCollections = useMemo(() => {
    const active = (territories || []).filter(
      (t) => t.valid_from_year <= activeYear && activeYear <= t.valid_to_year
    );

    const toCollection = (items: HistoricalTerritory[]): GeoJSON.FeatureCollection => ({
      type: 'FeatureCollection',
      features: items
        .filter((t) => t.geojson && (t.geojson.type === 'Polygon' || t.geojson.type === 'MultiPolygon'))
        .map((t) => ({
          type: 'Feature' as const,
          properties: {
            territoryId: t.id,
            color: t.color || '#d97706',
            name: getLocalizedText(t, 'name', locale) || t.name,
          },
          geometry: t.geojson as GeoJSON.Geometry,
        })),
    });

    return {
      official: toCollection(active.filter((t) => t.territory_type === 'official_border')),
      indigenous: toCollection(active.filter((t) => t.territory_type === 'indigenous_tribe')),
      decentralized: toCollection(active.filter((t) => t.territory_type === 'decentralized_nation')),
    };
  }, [territories, activeYear, locale]);

  const interactiveLayerIds = useMemo(() => {
    const ids = ['routes-line', 'routes-glow'];
    if (historicalLayers.officialBorders) {
      ids.push('official-territories-fill');
    }
    if (historicalLayers.indigenousAndDecentralized) {
      ids.push('indigenous-territories-fill', 'decentralized-territories-fill');
    }
    if (historicalLayers.empires) {
      ids.push('empires-1500-fill');
    }
    return ids;
  }, [
    historicalLayers.officialBorders,
    historicalLayers.indigenousAndDecentralized,
    historicalLayers.empires,
  ]);

  return (
    <div
      className={`w-full h-full relative bg-[#030712] map-ctrl-dock ${
        isInspectorOpen ? 'map-ctrl-dock--inspector-open' : ''
      }`}
      style={{
        backgroundImage: `
          radial-gradient(1.2px 1.2px at 30px 40px, rgba(255, 255, 255, 0.95) 100%, transparent),
          radial-gradient(1.5px 1.5px at 140px 190px, rgba(255, 255, 255, 0.75) 100%, transparent),
          radial-gradient(1px 1px at 260px 80px, rgba(255, 255, 255, 0.6) 100%, transparent),
          radial-gradient(2px 2px at 350px 320px, rgba(255, 255, 255, 0.9) 100%, transparent),
          radial-gradient(1px 1px at 480px 180px, rgba(255, 255, 255, 0.7) 100%, transparent),
          radial-gradient(1.5px 1.5px at 620px 420px, rgba(255, 255, 255, 0.85) 100%, transparent),
          radial-gradient(circle at 50% 50%, #0e2244 0%, #060e1d 55%, #020617 100%)
        `,
        backgroundSize: '360px 360px, 360px 360px, 360px 360px, 360px 360px, 360px 360px, 360px 360px, 100% 100%',
      }}
    >
      {/* Top-right Map Controls: safely offset from TopBar, Inspector, and TimelineBar */}
      <div
        className={`hidden md:flex absolute top-20 z-10 flex-wrap items-center gap-2 transition-all duration-200 ${
          isInspectorOpen ? 'right-3 sm:right-[444px]' : 'right-3'
        }`}
      >
        {/* Projection Mode Switcher */}
        <div className="bg-slate-900/90 backdrop-blur-md p-1 rounded-lg border border-slate-700 shadow-lg flex items-center gap-1">
          <button
            type="button"
            onClick={handleSwitchToGlobe}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              projection === 'globe'
                ? 'bg-amber-600 text-white shadow'
                : 'text-gray-300 hover:text-white hover:bg-slate-800'
            }`}
            title={t.topBar.globeView}
          >
            <span>🌍</span>
            <span>{t.topBar.globeView}</span>
          </button>
          <button
            type="button"
            onClick={handleSwitchToFlat}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              projection === 'mercator'
                ? 'bg-amber-600 text-white shadow'
                : 'text-gray-300 hover:text-white hover:bg-slate-800'
            }`}
            title={t.topBar.flatView}
          >
            <span>🗺️</span>
            <span>{t.topBar.flatView}</span>
          </button>
          <button
            type="button"
            onClick={handleRecenter}
            className="px-2.5 py-1.5 rounded-md text-xs font-semibold text-gray-300 hover:text-white hover:bg-slate-800 transition cursor-pointer flex items-center gap-1 border-l border-slate-700 ml-0.5"
            title={ml.centerView}
          >
            <span>🎯</span>
            <span className="hidden sm:inline">{ml.centerView}</span>
          </button>
        </div>

        {/* Style Selector (Colored vs Vibrant vs Dark) */}
        <div className="bg-slate-900/90 backdrop-blur-md p-1 rounded-lg border border-slate-700 shadow-lg flex items-center gap-1">
          {(Object.keys(MAP_STYLES) as MapStyleKey[]).map((key) => {
            const st = MAP_STYLES[key];
            const isSelected = activeStyleKey === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveStyleKey(key)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-amber-600/90 text-white shadow'
                    : 'text-gray-300 hover:text-white hover:bg-slate-800'
                }`}
                title={`Switch style to ${st.name}`}
              >
                <span>{st.icon}</span>
                <span className="hidden md:inline">{st.name}</span>
              </button>
            );
          })}
        </div>

        {/* Historical Layers Toggle */}
        <LayerControl
          layers={historicalLayers}
          onChange={setHistoricalLayers}
          locale={locale}
          activeYear={activeYear}
        />
      </div>

      <Map
        ref={mapRef}
        initialViewState={{
          longitude: -20, // Centered on Atlantic / Africa / Europe / Americas
          latitude: 5,
          zoom: 1.35,     // Perfectly centralizes the 3D globe within view
          pitch: 0,
        }}
        projection={
          (projection === 'globe'
            ? { type: 'globe' }
            : { type: 'mercator' }) as unknown as ProjectionSpecification
        }
        mapStyle={MAP_STYLES[activeStyleKey].url}
        style={{ width: '100%', height: '100%' }}
        interactiveLayerIds={interactiveLayerIds}
        onClick={(e) => {
          const features = e.features || [];
          const routeFeature = features.find(
            (f) => f.layer?.id === 'routes-line' || f.layer?.id === 'routes-glow'
          );
          const expId = routeFeature?.properties?.id;
          if (expId !== undefined && onSelectExpedition) {
            onSelectExpedition(Number(expId));
            return;
          }

          const territoryFeature = features.find((f) => f.properties?.territoryId !== undefined);
          const territoryId = territoryFeature?.properties?.territoryId;
          if (territoryId !== undefined) {
            const found = territories.find((t) => t.id === Number(territoryId));
            if (found) {
              setSelectedStop(null);
              setSelectedSphere(null);
              setSelectedTerritory({
                territory: found,
                longitude: e.lngLat.lng,
                latitude: e.lngLat.lat,
              });
              return;
            }
          }

          const sphereFeature = features.find((f) => f.layer?.id === 'empires-1500-fill');
          if (sphereFeature) {
            const sphereId = String(sphereFeature.properties?.id || '');
            const localizedSphere = ml.spheres[sphereId];
            setSelectedStop(null);
            setSelectedTerritory(null);
            setHoveredSphere(null);
            setSelectedSphere({
              id: sphereId,
              name:
                localizedSphere?.name ||
                String(sphereFeature.properties?.name || ml.sphereBadge),
              color: String(sphereFeature.properties?.color || '#10b981'),
              description: localizedSphere?.description || ml.empiresDesc,
              longitude: e.lngLat.lng,
              latitude: e.lngLat.lat,
            });
          }
        }}
        onMouseMove={(e) => {
          const features = e.features || [];
          const canvas = e.target.getCanvas?.();
          if (canvas) {
            canvas.style.cursor = features.length > 0 ? 'pointer' : '';
          }
          const sphereFeature = features.find((f) => f.layer?.id === 'empires-1500-fill');
          if (sphereFeature) {
            const sphereId = String(sphereFeature.properties?.id || '');
            const localizedSphere = ml.spheres[sphereId];
            setHoveredSphere({
              id: sphereId,
              name:
                localizedSphere?.name ||
                String(sphereFeature.properties?.name || ml.sphereBadge),
              color: String(sphereFeature.properties?.color || '#10b981'),
              description: localizedSphere?.description || ml.empiresDesc,
              x: e.point.x,
              y: e.point.y,
            });
          } else if (hoveredSphere) {
            setHoveredSphere(null);
          }
        }}
        onMouseLeave={() => {
          if (hoveredSphere) setHoveredSphere(null);
        }}
        onLoad={(e) => applySky(e.target)}
        onStyleData={(e) => applySky(e.target)}
      >
        <NavigationControl position="top-right" />

        {/* Dynamic Historical Territories (Official Borders) */}
        {historicalLayers.officialBorders && (
          <Source
            id="official-territories-source"
            type="geojson"
            data={territoryCollections.official}
          >
            <Layer
              id="official-territories-fill"
              type="fill"
              paint={{
                'fill-color': ['get', 'color'],
                'fill-opacity': 0.22,
              }}
            />
            <Layer
              id="official-territories-outline"
              type="line"
              paint={{
                'line-color': ['get', 'color'],
                'line-width': 2,
                'line-opacity': 0.85,
              }}
            />
          </Source>
        )}

        {/* Dynamic Historical Territories (Indigenous Tribes & Decentralized Nations) */}
        {historicalLayers.indigenousAndDecentralized && (
          <>
            <Source
              id="indigenous-territories-source"
              type="geojson"
              data={territoryCollections.indigenous}
            >
              <Layer
                id="indigenous-territories-fill"
                type="fill"
                paint={{
                  'fill-color': ['get', 'color'],
                  'fill-opacity': 0.25,
                }}
              />
              <Layer
                id="indigenous-territories-outline"
                type="line"
                paint={{
                  'line-color': ['get', 'color'],
                  'line-width': 2,
                  'line-dasharray': [4, 2],
                  'line-opacity': 0.85,
                }}
              />
            </Source>
            <Source
              id="decentralized-territories-source"
              type="geojson"
              data={territoryCollections.decentralized}
            >
              <Layer
                id="decentralized-territories-fill"
                type="fill"
                paint={{
                  'fill-color': ['get', 'color'],
                  'fill-opacity': 0.2,
                }}
              />
              <Layer
                id="decentralized-territories-outline"
                type="line"
                paint={{
                  'line-color': ['get', 'color'],
                  'line-width': 2,
                  'line-dasharray': [2, 2],
                  'line-opacity': 0.85,
                }}
              />
            </Source>
          </>
        )}

        {/* Historical Map Overlays: Empires & Spheres of Influence (15th-16th c.) */}
        {historicalLayers.empires && (
          <Source
            id="empires-1500-layer"
            type="geojson"
            data="/geo/empires-1500.geojson"
          >
            <Layer
              id="empires-1500-fill"
              type="fill"
              paint={{
                'fill-color': ['get', 'color'],
                'fill-opacity': 0.16,
              }}
            />
            <Layer
              id="empires-1500-outline"
              type="line"
              paint={{
                'line-color': ['get', 'color'],
                'line-width': 1.5,
                'line-opacity': 0.65,
              }}
            />
          </Source>
        )}

        {/* Historical Map Overlays: Treaty of Tordesillas & Zaragoza */}
        {historicalLayers.tordesillas && (
          <Source
            id="tordesillas-layer"
            type="geojson"
            data="/geo/tordesillas-1494.geojson"
          >
            <Layer
              id="tordesillas-line"
              type="line"
              paint={{
                'line-color': ['case', ['==', ['get', 'id'], 'tordesillas-1494'], '#f43f5e', '#fb923c'],
                'line-width': 2.5,
                'line-dasharray': [4, 3],
                'line-opacity': 0.85,
              }}
            />
          </Source>
        )}

        {/* Historical Map Overlays: Atlantic Trade Winds & Volta do Mar */}
        {historicalLayers.windsAndCurrents && (
          <Source
            id="atlantic-winds-layer"
            type="geojson"
            data="/geo/atlantic-winds-currents.geojson"
          >
            <Layer
              id="atlantic-winds-line"
              type="line"
              paint={{
                'line-color': ['case', ['==', ['get', 'kind'], 'wind'], '#38bdf8', '#2dd4bf'],
                'line-width': 2.2,
                'line-dasharray': [3, 2],
                'line-opacity': 0.78,
              }}
            />
          </Source>
        )}

        {/* GeoJSON Nautical Routes */}
        <Source id="expeditions-routes" type="geojson" data={routesGeoJSON}>
          {/* Subtle Golden Glow Line */}
          <Layer
            id="routes-glow"
            type="line"
            paint={{
              'line-color': hasCompare
                ? [
                    'case',
                    ['==', ['get', 'id'], compareIdA],
                    '#fbbf24',
                    ['==', ['get', 'id'], compareIdB],
                    '#22d3ee',
                    '#475569',
                  ]
                : ['case', ['==', ['get', 'id'], activeIdExpr], '#fbbf24', '#d97706'],
              'line-width': hasCompare
                ? [
                    'case',
                    ['any', ['==', ['get', 'id'], compareIdA], ['==', ['get', 'id'], compareIdB]],
                    11,
                    5,
                  ]
                : ['case', ['==', ['get', 'id'], activeIdExpr], 11, 7],
              'line-opacity': hasCompare
                ? [
                    'case',
                    ['any', ['==', ['get', 'id'], compareIdA], ['==', ['get', 'id'], compareIdB]],
                    0.55,
                    0.08,
                  ]
                : hasSelection
                ? ['case', ['==', ['get', 'id'], activeIdExpr], 0.55, 0.12]
                : 0.35,
              'line-blur': 3,
            }}
          />

          {/* Main Dashed Nautical Line (Historical sea-chart style) */}
          <Layer
            id="routes-line"
            type="line"
            paint={{
              'line-color': hasCompare
                ? [
                    'case',
                    ['==', ['get', 'id'], compareIdA],
                    '#fbbf24',
                    ['==', ['get', 'id'], compareIdB],
                    '#22d3ee',
                    '#64748b',
                  ]
                : hasSelection
                ? ['case', ['==', ['get', 'id'], activeIdExpr], '#fbbf24', '#94a3b8']
                : activeStyleKey === 'dark'
                ? '#fbbf24'
                : '#b45309',
              'line-width': hasCompare
                ? [
                    'case',
                    ['any', ['==', ['get', 'id'], compareIdA], ['==', ['get', 'id'], compareIdB]],
                    4.5,
                    2.2,
                  ]
                : ['case', ['==', ['get', 'id'], activeIdExpr], 4.5, 3.2],
              'line-opacity': hasCompare
                ? [
                    'case',
                    ['any', ['==', ['get', 'id'], compareIdA], ['==', ['get', 'id'], compareIdB]],
                    1,
                    0.18,
                  ]
                : hasSelection
                ? ['case', ['==', ['get', 'id'], activeIdExpr], 1, 0.28]
                : 0.95,
              'line-dasharray': [2, 1.5],
            }}
          />
        </Source>

        {/* Waypoint Markers */}
        {activeStops.map(({ stop, expId, expName, isStart, isEnd }) => (
          <Marker
            key={stop.id}
            longitude={stop.longitude}
            latitude={stop.latitude}
            anchor="bottom"
            onClick={(e) => {
              e.originalEvent.stopPropagation();
              setSelectedStop({ stop, expId, expeditionName: expName });
              onSelectStop?.(stop, expId);
              onSelectExpedition?.(expId);
            }}
          >
            <div
              className={`cursor-pointer transition-transform hover:scale-125 select-none filter drop-shadow flex items-center justify-center ${
                isStart
                  ? 'text-xl'
                  : isEnd
                  ? 'text-xl'
                  : 'text-base'
              }`}
              title={`${stop.location} (${stop.data})`}
            >
              {isStart ? '🚩' : isEnd ? '🏁' : '⚓'}
            </div>
          </Marker>
        ))}

        {/* Animated Ship Playback Marker (fallback when 3D WebGL overlay is unavailable) */}
        {playbackCoord && fleet3DFallback && (
          <Marker
            longitude={playbackCoord[0]}
            latitude={playbackCoord[1]}
            anchor="center"
          >
            <div
              aria-label="Active expedition vessel"
              className="relative flex h-9 w-9 items-center justify-center pointer-events-none select-none"
            >
              <span className="absolute inset-0 rounded-full bg-amber-400/35 animate-ping" />
              <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-slate-950/90 border-2 border-amber-400 text-sm shadow-lg">
                ⛵
              </span>
            </div>
          </Marker>
        )}

        {/* Classroom Mode Focused Waypoint Tooltip */}
        {classroomFocusedStop && (
          <Popup
            longitude={classroomFocusedStop.longitude}
            latitude={classroomFocusedStop.latitude}
            anchor="bottom"
            offset={20}
            closeButton={false}
            closeOnClick={false}
            className="z-40"
          >
            <div className="px-2.5 py-1.5 rounded-lg bg-slate-950/95 border border-amber-400/60 text-amber-100 shadow-xl max-w-60">
              <p className="font-serif text-xs font-bold leading-snug text-amber-200">
                {getLocalizedText(classroomFocusedStop, 'location', locale)}
              </p>
              {classroomFocusedStop.data && (
                <p className="text-[10px] font-mono text-amber-400/90 mt-0.5">
                  {classroomFocusedStop.data}
                </p>
              )}
            </div>
          </Popup>
        )}

        {/* Interactive Popup on Marker Click */}
        {selectedStop && (() => {
          const matchedExp = expeditions.find((e) => e.id === selectedStop.expId) || null;
          const localizedExpName = matchedExp
            ? getLocalizedText(matchedExp, 'name', locale)
            : selectedStop.expeditionName;
          const localizedStopLocation = getLocalizedText(selectedStop.stop, 'location', locale);
          const localizedStopDesc = getLocalizedText(selectedStop.stop, 'description', locale);
          return (
          <Popup
            longitude={selectedStop.stop.longitude}
            latitude={selectedStop.stop.latitude}
            anchor="top"
            onClose={() => setSelectedStop(null)}
            closeOnClick={false}
            closeButton={false}
            className="z-50 text-slate-900"
          >
            <div className="p-2 space-y-2 max-w-xs relative">
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2 pr-2">
                <div>
                  <h4 className="font-bold text-sm text-slate-900 leading-snug">
                    {localizedStopLocation}
                  </h4>
                  <span className="inline-block mt-1 text-[11px] font-mono bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-medium">
                    {selectedStop.stop.data}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedStop(null)}
                  className="w-7 h-7 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 font-bold text-base transition cursor-pointer shadow-xs shrink-0"
                  title={ml.closePopup}
                >
                  ✕
                </button>
              </div>
              {localizedExpName && (
                <p className="text-xs font-semibold text-amber-700">
                  {ml.voyagePrefix} {localizedExpName}
                </p>
              )}
              <p className="text-xs text-slate-600 leading-relaxed">
                {localizedStopDesc || ml.defaultWaypointDesc}
              </p>
              <WaypointContextSection
                stop={selectedStop.stop}
                expedition={matchedExp}
                allExpeditions={expeditions}
                locale={locale}
                onSelectExpedition={(id) => {
                  onSelectExpedition?.(id);
                }}
                theme="light"
              />
              <div className="text-[10px] font-mono text-slate-400 pt-1 border-t border-slate-100 flex items-center justify-between">
                <span>Lat: {selectedStop.stop.latitude.toFixed(3)}°</span>
                <span>Lng: {selectedStop.stop.longitude.toFixed(3)}°</span>
              </div>
            </div>
          </Popup>
          );
        })()}

        {/* Interactive Popup on Historical Territory Click */}
        {selectedTerritory && (
          <Popup
            longitude={selectedTerritory.longitude}
            latitude={selectedTerritory.latitude}
            anchor="top"
            onClose={() => setSelectedTerritory(null)}
            closeOnClick={false}
            closeButton={false}
            className="z-50 text-slate-900"
          >
            <div className="p-2 space-y-2 max-w-xs relative">
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2 pr-2">
                <div>
                  <h4 className="font-bold text-sm text-slate-900 leading-snug">
                    {getLocalizedText(selectedTerritory.territory, 'name', locale) ||
                      selectedTerritory.territory.name}
                  </h4>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <span
                      className="inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded text-white"
                      style={{ backgroundColor: selectedTerritory.territory.color || '#d97706' }}
                    >
                      {ml.territoryTypes[selectedTerritory.territory.territory_type]}
                    </span>
                    <span className="inline-block text-[11px] font-mono bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                      {ml.periodLabel}: {selectedTerritory.territory.valid_from_year}–
                      {selectedTerritory.territory.valid_to_year}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTerritory(null)}
                  className="w-7 h-7 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 font-bold text-base transition cursor-pointer shadow-xs shrink-0"
                  title="Close popup"
                >
                  ✕
                </button>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {getLocalizedText(selectedTerritory.territory, 'description', locale) ||
                  selectedTerritory.territory.description ||
                  ml.noDescription}
              </p>
              {selectedTerritory.territory.references &&
                selectedTerritory.territory.references.length > 0 && (
                  <div className="pt-1 border-t border-slate-100">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      {ml.sourcesHeading}
                    </p>
                    <ReferencesList
                      references={selectedTerritory.territory.references}
                      compact
                    />
                  </div>
                )}
            </div>
          </Popup>
        )}

        {/* Interactive Popup on Sphere of Influence Click */}
        {selectedSphere && (
          <Popup
            longitude={selectedSphere.longitude}
            latitude={selectedSphere.latitude}
            anchor="top"
            onClose={() => setSelectedSphere(null)}
            closeOnClick={false}
            closeButton={false}
            className="z-50 text-slate-900"
          >
            <div className="p-2 space-y-2 max-w-xs relative">
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2 pr-2">
                <div>
                  <h4 className="font-bold text-sm text-slate-900 leading-snug">
                    {selectedSphere.name}
                  </h4>
                  <span
                    className="inline-block mt-1 text-[10px] font-semibold px-1.5 py-0.5 rounded text-white"
                    style={{ backgroundColor: selectedSphere.color }}
                  >
                    {ml.sphereBadge}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSphere(null)}
                  className="w-7 h-7 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 font-bold text-base transition cursor-pointer shadow-xs shrink-0"
                  title="Close popup"
                >
                  ✕
                </button>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {selectedSphere.description}
              </p>
            </div>
          </Popup>
        )}
      </Map>

      {/* Hover Tooltip for Spheres of Influence */}
      {hoveredSphere && selectedSphere?.id !== hoveredSphere.id && (
        <div
          className="pointer-events-none absolute z-30 max-w-xs rounded-lg bg-slate-950/92 backdrop-blur-md border border-slate-700/90 px-3 py-2 shadow-2xl text-xs text-slate-100"
          style={{
            left: Math.max(12, hoveredSphere.x + 14),
            top: Math.max(12, hoveredSphere.y + 14),
          }}
        >
          <div className="flex items-center gap-2 mb-1">
            <span
              className="w-2.5 h-2.5 rounded-sm shrink-0 border border-white/30"
              style={{ backgroundColor: hoveredSphere.color }}
            />
            <span className="font-semibold text-slate-50 leading-tight">
              {hoveredSphere.name}
            </span>
          </div>
          <span className="inline-block text-[10px] font-medium text-amber-300 mb-1">
            {ml.sphereBadge}
          </span>
          <p className="text-[11px] text-slate-300 leading-snug">
            {hoveredSphere.description}
          </p>
        </div>
      )}

      {/* Animated 3D Fleet Playback Overlay (synced to MapLibre globe/mercator projection) */}
      {playbackCoord && !fleet3DFallback && (
        <Map3DFleetOverlay
          mapRef={mapRef}
          coord={playbackCoord}
          bearingDeg={playbackBearing}
          vessels={playbackVessels}
          onWebGLFallback={setFleet3DFallback}
        />
      )}

      {/* Floating map legend / status */}
      <div className="absolute bottom-4 left-4 z-10 bg-slate-900/90 backdrop-blur-md px-3 py-2 rounded-xl border border-slate-700 text-xs text-gray-300 shadow-lg max-w-[calc(100vw-2rem)] sm:max-w-lg space-y-2">
        {(historicalLayers.officialBorders ||
          historicalLayers.indigenousAndDecentralized ||
          historicalLayers.tordesillas ||
          historicalLayers.windsAndCurrents ||
          historicalLayers.empires) && (
          <div className="space-y-1.5 pb-1.5 border-b border-slate-700/80">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                {ml.legend.title}
              </span>
              {(historicalLayers.officialBorders ||
                historicalLayers.indigenousAndDecentralized ||
                historicalLayers.empires) && (
                <span className="text-[10px] text-slate-400">
                  {ml.legend.clickOrHoverHint}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
              {historicalLayers.officialBorders && (
                <div className="flex items-center gap-1.5">
                  <span className="w-4 h-2.5 rounded-[2px] border-2 border-amber-500 bg-amber-500/25 inline-block shrink-0" />
                  <span>{ml.legend.officialBorderLine}</span>
                </div>
              )}
              {historicalLayers.indigenousAndDecentralized && (
                <>
                  <div className="flex items-center gap-1.5">
                    <span className="w-4 h-0 border-t-2 border-dashed border-teal-400 inline-block shrink-0" />
                    <span>{ml.legend.indigenousLine}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-4 h-0 border-t-2 border-dotted border-violet-400 inline-block shrink-0" />
                    <span>{ml.legend.decentralizedLine}</span>
                  </div>
                </>
              )}
              {historicalLayers.tordesillas && (
                <>
                  <div className="flex items-center gap-1.5">
                    <span className="w-4 h-0 border-t-2 border-dashed border-rose-500 inline-block shrink-0" />
                    <span>{ml.legend.tordesillasLine}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-4 h-0 border-t-2 border-dashed border-orange-400 inline-block shrink-0" />
                    <span>{ml.legend.zaragozaLine}</span>
                  </div>
                </>
              )}
              {historicalLayers.windsAndCurrents && (
                <>
                  <div className="flex items-center gap-1.5">
                    <span className="w-4 h-0 border-t-2 border-dashed border-sky-400 inline-block shrink-0" />
                    <span>🌬️ {ml.legend.tradeWindsLine}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-4 h-0 border-t-2 border-dashed border-teal-400 inline-block shrink-0" />
                    <span>🌊 {ml.legend.oceanCurrentsLine}</span>
                  </div>
                </>
              )}
              {historicalLayers.empires && (
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/70 border border-emerald-400 inline-block" />
                    <span>{ml.legend.portugueseSphere}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-amber-500/70 border border-amber-400 inline-block" />
                    <span>{ml.legend.spanishSphere}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-red-500/70 border border-red-400 inline-block" />
                    <span>{ml.legend.ottomanSphere}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-violet-500/70 border border-violet-400 inline-block" />
                    <span>{ml.legend.mingSphere}</span>
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <div className="flex items-center gap-1.5">
            <span className="w-4 h-0.5 border-t-2 border-dashed border-amber-400 inline-block" />
            <span>
              {ml.legend.activeRoutes} ({expeditions.length})
            </span>
          </div>
          <span>•</span>
          <div className="flex items-center gap-2">
            <span>🚩 {ml.legend.departure}</span>
            <span>⚓ {ml.legend.waypoint}</span>
            <span>🏁 {ml.legend.arrival}</span>
          </div>
        </div>
      </div>
    </div>
  );
}