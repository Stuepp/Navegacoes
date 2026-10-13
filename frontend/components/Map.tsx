'use client';

import React, { useMemo, useState } from 'react';
import Map, { NavigationControl, Source, Layer, Marker, Popup } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import { FilterState } from '@/components/FilterPanel';
import { Expedition, Stop } from '@/types/api';

interface ExpeditionMapProps {
  filters?: FilterState;
  expeditions: Expedition[];
}

interface ActiveStopItem {
  stop: Stop;
  expName: string;
  isStart: boolean;
  isEnd: boolean;
}

export default function ExpeditionMap({ filters, expeditions }: ExpeditionMapProps) {
  const [selectedStop, setSelectedStop] = useState<{
    stop: Stop;
    expeditionName?: string;
  } | null>(null);

  // Globe vs Flat map projection state
  const [projection, setProjection] = useState<'globe' | 'mercator'>('globe');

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
            expName: exp.name,
            isStart: false,
            isEnd: true,
          };
        }
      }
    });

    return Object.values(stopDict);
  }, [expeditions]);

  return (
    <div className="w-full h-150 rounded-lg overflow-hidden border border-gray-700 shadow-xl relative">
      {/* Projection Mode Switcher: 3D Globe vs Flat Map */}
      <div className="absolute top-4 left-4 z-10 bg-slate-900/85 backdrop-blur-md p-1 rounded-lg border border-slate-700 shadow-lg flex items-center gap-1">
        <button
          type="button"
          onClick={() => setProjection('globe')}
          className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
            projection === 'globe'
              ? 'bg-amber-600 text-white shadow'
              : 'text-gray-300 hover:text-white hover:bg-slate-800'
          }`}
          title="Switch to 3D Globe View"
        >
          <span>🌍</span>
          <span>3D Globe</span>
        </button>
        <button
          type="button"
          onClick={() => setProjection('mercator')}
          className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
            projection === 'mercator'
              ? 'bg-amber-600 text-white shadow'
              : 'text-gray-300 hover:text-white hover:bg-slate-800'
          }`}
          title="Switch to Flat 2D Map View"
        >
          <span>🗺️</span>
          <span>Flat Map</span>
        </button>
      </div>

      <Map
        mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
        initialViewState={{
          longitude: -20, // Centered between Europe, Africa, and Atlantic
          latitude: 10,
          zoom: 2.5,
          pitch: 35,
        }}
        projection={projection}
        mapStyle="mapbox://styles/stuepp/cmuoefubq007j01rzad8k0oc0"
        style={{ width: '100%', height: '100%' }}
      >
        <NavigationControl position="top-right" />

        {/* GeoJSON Nautical Routes */}
        <Source id="expeditions-routes" type="geojson" data={routesGeoJSON}>
          {/* Subtle Golden Glow Line */}
          <Layer
            id="routes-glow"
            type="line"
            paint={{
              'line-color': '#f59e0b',
              'line-width': 6,
              'line-opacity': 0.25,
              'line-blur': 4,
            }}
          />

          {/* Main Dashed Nautical Line (Historical sea-chart style) */}
          <Layer
            id="routes-line"
            type="line"
            paint={{
              'line-color': '#fbbf24',
              'line-width': 3,
              'line-opacity': 0.9,
              'line-dasharray': [2, 1.5],
            }}
          />
        </Source>

        {/* Waypoint Markers */}
        {activeStops.map(({ stop, expName, isStart, isEnd }) => (
          <Marker
            key={stop.id}
            longitude={stop.longitude}
            latitude={stop.latitude}
            anchor="bottom"
            onClick={(e) => {
              e.originalEvent.stopPropagation();
              setSelectedStop({ stop, expeditionName: expName });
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

        {/* Interactive Popup on Marker Click */}
        {selectedStop && (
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
                    {selectedStop.stop.location}
                  </h4>
                  <span className="inline-block mt-1 text-[11px] font-mono bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-medium">
                    {selectedStop.stop.data}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedStop(null)}
                  className="w-7 h-7 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 font-bold text-base transition cursor-pointer shadow-xs shrink-0"
                  title="Close popup"
                >
                  ✕
                </button>
              </div>
              {selectedStop.stop.image_url && (
                <div className="w-full h-24 rounded-lg overflow-hidden border border-slate-200 mt-1 mb-1 shadow-inner relative">
                  <img
                    src={selectedStop.stop.image_url}
                    alt={selectedStop.stop.location}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = 'none';
                    }}
                  />
                </div>
              )}
              {selectedStop.expeditionName && (
                <p className="text-xs font-semibold text-amber-700">
                  Voyage: {selectedStop.expeditionName}
                </p>
              )}
              <p className="text-xs text-slate-600 leading-relaxed">
                {selectedStop.stop.description || 'Historical waypoint along the navigation route.'}
              </p>
              <div className="text-[10px] font-mono text-slate-400 pt-1 border-t border-slate-100 flex items-center justify-between">
                <span>Lat: {selectedStop.stop.latitude.toFixed(3)}°</span>
                <span>Lng: {selectedStop.stop.longitude.toFixed(3)}°</span>
              </div>
            </div>
          </Popup>
        )}
      </Map>

      {/* Floating map legend / status */}
      <div className="absolute bottom-4 left-4 z-10 bg-slate-900/85 backdrop-blur-md px-3 py-2 rounded-lg border border-slate-700 text-xs text-gray-300 flex items-center gap-3 shadow-lg">
        <div className="flex items-center gap-1.5">
          <span className="w-4 h-0.5 border-t-2 border-dashed border-amber-400 inline-block" />
          <span>Active Routes ({expeditions.length})</span>
        </div>
        <span>•</span>
        <div className="flex items-center gap-2">
          <span>🚩 Departure</span>
          <span>⚓ Waypoint</span>
          <span>🏁 Arrival</span>
        </div>
      </div>
    </div>
  );
}