import { Stop, VesselClass, Vessel, Character, Expedition } from '@/types/api';

export const INITIAL_STOPS: Stop[] = [
  {
    id: 1,
    location: 'Lisbon, Portugal',
    data: '1497-07-08',
    description: 'Departure from Restelo beach along the Tagus river.',
    latitude: 38.7223,
    longitude: -9.1393,
  },
  {
    id: 2,
    location: 'Cape of Good Hope, South Africa',
    data: '1497-11-22',
    description: 'Rounded the southern tip of Africa after enduring stormy ocean currents.',
    latitude: -34.3568,
    longitude: 18.474,
  },
  {
    id: 3,
    location: 'Calicut, India',
    data: '1498-05-20',
    description: 'Arrival at the Malabar Coast, pioneering the direct sea route from Europe to India.',
    latitude: 11.2588,
    longitude: 75.7804,
  },
];

export const INITIAL_CLASSES: VesselClass[] = [
  {
    id: 1,
    name: 'Nau (Carrack)',
    size: 'Large (100–120 tons)',
    description: 'Sturdy oceanic cargo and flag vessels designed for high-seas navigation.',
    model_3d: '/models/nau.glb',
  },
  {
    id: 2,
    name: 'Caravela Redonda',
    size: 'Medium (50–70 tons)',
    description: 'Fast, agile exploration vessels with lateen sails capable of sailing close to the wind.',
    model_3d: '/models/caravel.glb',
  },
];

export const INITIAL_VESSELS: Vessel[] = [
  { id: 1, name: 'São Gabriel', vessel_class_id: 1, vessel_class: INITIAL_CLASSES[0] },
  { id: 2, name: 'São Rafael', vessel_class_id: 1, vessel_class: INITIAL_CLASSES[0] },
  { id: 3, name: 'Bérrio', vessel_class_id: 2, vessel_class: INITIAL_CLASSES[1] },
];

export const INITIAL_CHARACTERS: Character[] = [
  {
    id: 1,
    name: 'Vasco da Gama',
    age: 38,
    gender: 'Male',
    patron: 'King Manuel I',
    char_class: 'Navigator & Explorer',
    description: 'Commander of the pioneering Portuguese armada to India.',
  },
  {
    id: 2,
    name: 'Paulo da Gama',
    age: 40,
    gender: 'Male',
    patron: 'King Manuel I',
    char_class: 'Captain',
    description: 'Older brother of Vasco da Gama, captained the São Rafael.',
  },
  {
    id: 3,
    name: 'Nicolau Coelho',
    age: 35,
    gender: 'Male',
    patron: 'King Manuel I',
    char_class: 'Pilot & Captain',
    description: 'Experienced navigator, captained the caravel Bérrio and was the first to return to Lisbon.',
  },
];

export const INITIAL_EXPEDITIONS: Expedition[] = [
  {
    id: 1,
    name: 'First Voyage to India',
    description: 'Pioneering Portuguese sea journey connecting Europe to India via the Cape Route.',
    start_stop_id: 1,
    end_stop_id: 3,
    crew_size: 170,
    start: INITIAL_STOPS[0],
    end: INITIAL_STOPS[2],
    stops: [INITIAL_STOPS[0], INITIAL_STOPS[1], INITIAL_STOPS[2]],
    vessels: [INITIAL_VESSELS[0], INITIAL_VESSELS[1], INITIAL_VESSELS[2]],
    character_links: [
      { role: 'Captain-Major', character: INITIAL_CHARACTERS[0] },
      { role: 'Captain', character: INITIAL_CHARACTERS[1] },
      { role: 'Captain', character: INITIAL_CHARACTERS[2] },
    ],
  },
];
