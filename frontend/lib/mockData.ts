import { Stop, VesselClass, Vessel, Character, Expedition } from '@/types/api';

export const INITIAL_STOPS: Stop[] = [
  {
    id: 1,
    location: 'Lisbon, Portugal',
    data: '1497-07-08',
    description: 'Departure from Restelo beach along the Tagus river.',
    latitude: 38.7223,
    longitude: -9.1393,
    image_url: 'https://images.unsplash.com/photo-1588614959060-4d144f28b207?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 2,
    location: 'Cape of Good Hope, South Africa',
    data: '1497-11-22',
    description: 'Rounded the southern tip of Africa after enduring stormy ocean currents.',
    latitude: -34.3568,
    longitude: 18.474,
    image_url: 'https://images.unsplash.com/photo-1580618672591-eb180b1a973f?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 3,
    location: 'Calicut, India',
    data: '1498-05-20',
    description: 'Arrival at the Malabar Coast, pioneering the direct sea route from Europe to India.',
    latitude: 11.2588,
    longitude: 75.7804,
    image_url: 'https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=800&q=80',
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
    description: 'Commander of the pioneering Portuguese armada to India. Born in Sines, he was appointed by King Manuel I to discover the maritime route to the spices of the East.',
    image_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/Vasco_da_Gama_-_1838.png/480px-Vasco_da_Gama_-_1838.png',
  },
  {
    id: 2,
    name: 'Paulo da Gama',
    age: 40,
    gender: 'Male',
    patron: 'King Manuel I',
    char_class: 'Captain',
    description: 'Older brother of Vasco da Gama, captained the São Rafael. Beloved by the sailors for his gentle leadership, he fell ill on the return journey.',
    image_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/47/Vasco_da_Gama_dictating_his_will.jpg/480px-Vasco_da_Gama_dictating_his_will.jpg',
  },
  {
    id: 3,
    name: 'Nicolau Coelho',
    age: 35,
    gender: 'Male',
    patron: 'King Manuel I',
    char_class: 'Pilot & Captain',
    description: 'Experienced navigator, captained the caravel Bérrio and was the first to return to Lisbon with news of India.',
    image_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/Pedro_%C3%81lvares_Cabral_-_1903.png/480px-Pedro_%C3%81lvares_Cabral_-_1903.png',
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
    route_geometry: [
      [-9.1393, 38.7223],   // Lisbon departure
      [-14.5, 29.0],        // Canary Islands offshore
      [-23.6, 15.1],        // Cape Verde waters
      [-32.0, -2.0],        // Equatorial Atlantic swing
      [-35.0, -18.0],       // Volta do mar (South Atlantic wide arc)
      [-28.0, -32.0],       // Catching Southern Westerlies
      [0.0, -36.5],         // Approaching southern Africa
      [18.474, -34.3568],   // Cape of Good Hope rounding
      [32.5, -28.0],        // Southern Indian Ocean / Natal
      [40.5, -15.0],        // Mozambique Channel
      [40.1, -3.2],         // Malindi
      [55.0, 4.0],          // Arabian Sea monsoon crossing
      [75.7804, 11.2588],   // Calicut arrival
    ],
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
