'use client';

import Map, { NavigationControl } from 'react-map-gl/mapbox';
import { FilterState } from '@/components/FilterPanel';

interface ExpeditionMapProps {
  filters?: FilterState;
}

export default function ExpeditionMap({ filters }: ExpeditionMapProps) {
  return(
    <div className='w-full h-150 rounded-lg overflow-hidden border border-gray-700 shadow-xl'>
      <Map
        mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
        initialViewState={{
          longitude: -40, // Centered somewhere over the Atlantic Ocean
          latitude: 0,
          zoom: 3,
          pitch: 45, // Tilts the camera for a 3D effect
        }}
        mapStyle="mapbox://styles/stuepp/cmuoefubq007j01rzad8k0oc0"
      >
        <NavigationControl position="top-right" />
      </Map>
    </div>
  );
}