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

  // 1. Transform active expeditions into GeoJSON LineStrings
  const routesGeoJSON = useMemo(() => {
    const features: GeoJSON.Feature<GeoJSON.LineString>[] = [];

    (expeditions || []).forEach((exp) => {
      // Collect stops in chronological order
      const stopsList: Stop[] =
        exp.stops && exp.stops.length > 0
          ? exp.stops
          : ([exp.start, exp.end].filter(Boolean) as Stop[]);

      // Extract valid coordinates [lng, lat]
      const coordinates = stopsList
        .filter(
          (s) =>
            s &&
            s.longitude !== undefined &&
            s.latitude !== undefined &&
            (s.longitude !== 0 || s.latitude !== 0)
        )
        .map((s) => [s.longitude, s.latitude]);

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

  // 2. Collect unique stops from active expeditions for markers
  const activeStops = useMemo<ActiveStopItem[]>(() => {
    const stopDict: Record<number, ActiveStopItem> = {};

    (expeditions || []).forEach((exp) => {
      (exp.stops || []).forEach((stop, idx) => {
        if (stop.longitude !== 0 || stop.latitude !== 0) {
          if (!stopDict[stop.id]) {
            stopDict[stop.id] = {
              stop,
              expName: exp.name,
              isStart: stop.id === exp.start_stop_id || idx === 0,
              isEnd: stop.id === exp.end_stop_id || idx === (exp.stops?.length || 1) - 1,
            };
          }
        }
      });
    });

    return Object.values(stopDict);
  }, [expeditions]);

  return (
    <div className="w-full h-150 rounded-lg overflow-hidden border border-gray-700 shadow-xl relative">
      <Map
        mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
        initialViewState={{
          longitude: -20, // Centered between Europe, Africa, and Atlantic
          latitude: 10,
          zoom: 2.5,
          pitch: 35,
        }}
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
            className="z-50 text-slate-900"
          >
            <div className="p-1 space-y-1 max-w-xs">
              <div className="font-bold text-sm text-slate-900 flex items-center justify-between gap-2 border-b border-slate-200 pb-1">
                <span>{selectedStop.stop.location}</span>
                <span className="text-[11px] font-mono bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                  {selectedStop.stop.data}
                </span>
              </div>
              {selectedStop.expeditionName && (
                <p className="text-xs font-semibold text-amber-700">
                  Voyage: {selectedStop.expeditionName}
                </p>
              )}
              <p className="text-xs text-slate-600">
                {selectedStop.stop.description || 'Historical waypoint along the navigation route.'}
              </p>
              <div className="text-[10px] font-mono text-slate-400 pt-1">
                Coordinates: {selectedStop.stop.latitude.toFixed(3)}°, {selectedStop.stop.longitude.toFixed(3)}°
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