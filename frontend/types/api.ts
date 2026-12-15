export type EntityTranslations = Record<string, Record<string, string>>;

export type ReferenceType = "book" | "article" | "wikipedia" | "youtube";

export interface ReferenceItem {
  url: string;
  type: ReferenceType;
  title?: string | null;
  quote?: string | null;
}

export interface Stop {
  id: number;
  data: string; // e.g. "1498-05-20"
  description: string;
  location: string;
  latitude: number;
  longitude: number;
  indigenous_local_perspective?: string | null;
  image_url?: string;
  source_locale?: string | null;
  translations?: EntityTranslations | null;
  references?: ReferenceItem[] | null;
}

export type StopCreate = Omit<Stop, 'id'>;

export interface Patron {
  id: number;
  name: string;
  title?: string | null;
  kingdom_or_institution?: string | null;
  era?: string | null;
  description?: string | null;
  image_url?: string | null;
  source_locale?: string | null;
  translations?: EntityTranslations | null;
  references?: ReferenceItem[] | null;
}

export type PatronCreate = Omit<Patron, 'id'>;

export interface Character {
  id: number;
  name: string;
  age: number;
  gender: string;
  patron: string;
  patron_id?: number | null;
  patron_entity?: Patron | null;
  char_class: string;
  description: string;
  image_url?: string | null;
  source_locale?: string | null;
  translations?: EntityTranslations | null;
  references?: ReferenceItem[] | null;
}

export type CharacterCreate = Omit<Character, 'id'>;

export interface VesselClass {
  id: number;
  name: string;
  size: string;
  description: string;
  model_3d: string;
  source_locale?: string | null;
  translations?: EntityTranslations | null;
  references?: ReferenceItem[] | null;
}

export type VesselClassCreate = Omit<VesselClass, 'id'>;

export interface Vessel {
  id: number;
  name: string;
  vessel_class_id: number;
  vessel_class?: VesselClass;
  references?: ReferenceItem[] | null;
}

export type VesselCreate = Omit<Vessel, 'id' | 'vessel_class'>;

export interface ExpeditionCharacterLink {
  role: string;
  character: Character;
}

export interface BibliographyLink {
  title: string;
  url: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ExpeditionStopMediaItem {
  stop_id: number;
  outbound_image_url?: string | null;
  return_image_url?: string | null;
}

export interface Expedition {
  id: number;
  name: string;
  description: string;
  start_stop_id: number;
  end_stop_id: number;
  crew_size?: number;
  route_geometry?: number[][];
  historical_context?: string | null;
  primary_source_quote?: string | null;
  primary_source_ref?: string | null;
  indigenous_local_perspective?: string | null;
  bibliography_links?: BibliographyLink[] | null;
  patron_id?: number | null;
  patron?: Patron | null;
  source_locale?: string | null;
  translations?: EntityTranslations | null;
  references?: ReferenceItem[] | null;
  stop_media?: ExpeditionStopMediaItem[];
  quiz?: QuizQuestion[] | null;
  start?: Stop;
  end?: Stop;
  stops?: Stop[];
  vessels?: Vessel[];
  character_links?: ExpeditionCharacterLink[];
}

export interface ExpeditionCreate {
  name: string;
  description: string;
  start_stop_id: number;
  end_stop_id: number;
  crew_size?: number;
  route_geometry?:  number[][];
  intermediate_stop_ids?: number[];
  historical_context?: string | null;
  primary_source_quote?: string | null;
  primary_source_ref?: string | null;
  indigenous_local_perspective?: string | null;
  bibliography_links?: BibliographyLink[] | null;
  patron_id?: number | null;
  source_locale?: string | null;
  translations?: EntityTranslations | null;
  references?: ReferenceItem[] | null;
  stop_media?: ExpeditionStopMediaItem[];
}

export type TerritoryType = 'official_border' | 'indigenous_tribe' | 'decentralized_nation';

export interface GeoJsonPolygon {
  type: 'Polygon';
  coordinates: number[][][];
}

export interface GeoJsonMultiPolygon {
  type: 'MultiPolygon';
  coordinates: number[][][][];
}

export type TerritoryGeoJson = GeoJsonPolygon | GeoJsonMultiPolygon;

export interface HistoricalTerritory {
  id: number;
  name: string;
  territory_type: TerritoryType;
  valid_from_year: number;
  valid_to_year: number;
  color: string;
  description?: string | null;
  geojson: TerritoryGeoJson;
  references?: ReferenceItem[] | null;
  source_locale?: string | null;
  translations?: EntityTranslations | null;
}

export interface HistoricalTerritoryCreate {
  name: string;
  territory_type: TerritoryType;
  valid_from_year: number;
  valid_to_year: number;
  color: string;
  description?: string | null;
  geojson: TerritoryGeoJson;
  references?: ReferenceItem[] | null;
  source_locale?: string | null;
  translations?: EntityTranslations | null;
}
