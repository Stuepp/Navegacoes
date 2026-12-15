import seedData from '../../shared/seed-data.json';
import {
  Stop,
  VesselClass,
  Vessel,
  Character,
  Expedition,
  ExpeditionStopMediaItem,
  Patron,
  EntityTranslations,
  ReferenceItem,
  HistoricalTerritory,
  TerritoryType,
  TerritoryGeoJson,
} from '@/types/api';

export const INITIAL_STOPS: Stop[] = seedData.stops.map((s) => ({
  ...s,
  translations: (s.translations ?? null) as EntityTranslations | null,
  references: ((s as { references?: ReferenceItem[] | null }).references ?? null),
}));

export const INITIAL_PATRONS: Patron[] = ((seedData as { patrons?: Patron[] }).patrons ?? []).map((p) => ({
  ...p,
  translations: (p.translations ?? null) as EntityTranslations | null,
}));

const patronById = new Map<number, Patron>(INITIAL_PATRONS.map((p) => [p.id, p]));

export const INITIAL_CLASSES: VesselClass[] = seedData.vessel_classes.map((vc) => ({
  ...vc,
  translations: (vc.translations ?? null) as EntityTranslations | null,
  references: ((vc as { references?: ReferenceItem[] | null }).references ?? null),
}));

const classById = new Map<number, VesselClass>(
  INITIAL_CLASSES.map((vc) => [vc.id, vc])
);

export const INITIAL_VESSELS: Vessel[] = seedData.vessels.map((v) => ({
  ...v,
  vessel_class: classById.get(v.vessel_class_id),
  references: ((v as { references?: ReferenceItem[] | null }).references ?? null),
}));

export const INITIAL_CHARACTERS: Character[] = seedData.characters.map((ch) => ({
  ...ch,
  translations: (ch.translations ?? null) as EntityTranslations | null,
  references: ((ch as { references?: ReferenceItem[] | null }).references ?? null),
  patron_entity: ch.patron_id ? patronById.get(ch.patron_id) ?? null : null,
}));

const stopById = new Map<number, Stop>(INITIAL_STOPS.map((s) => [s.id, s]));
const vesselById = new Map<number, Vessel>(INITIAL_VESSELS.map((v) => [v.id, v]));
const characterById = new Map<number, Character>(
  INITIAL_CHARACTERS.map((c) => [c.id, c])
);

export const INITIAL_EXPEDITIONS: Expedition[] = seedData.expeditions.map((exp) => ({
  id: exp.id,
  name: exp.name,
  description: exp.description,
  start_stop_id: exp.start_stop_id,
  end_stop_id: exp.end_stop_id,
  crew_size: exp.crew_size,
  route_geometry: exp.route_geometry,
  historical_context: exp.historical_context ?? null,
  primary_source_quote: exp.primary_source_quote ?? null,
  primary_source_ref: exp.primary_source_ref ?? null,
  indigenous_local_perspective: exp.indigenous_local_perspective ?? null,
  bibliography_links: exp.bibliography_links ?? null,
  patron_id: exp.patron_id ?? null,
  patron: exp.patron_id ? patronById.get(exp.patron_id) ?? null : null,
  source_locale: exp.source_locale ?? 'en',
  translations: (exp.translations ?? null) as EntityTranslations | null,
  references: ((exp as { references?: ReferenceItem[] | null }).references ?? null),
  stop_media: ((exp as { stop_media?: ExpeditionStopMediaItem[] }).stop_media ?? []),
  quiz: exp.quiz ?? null,
  start: stopById.get(exp.start_stop_id) ?? INITIAL_STOPS[0],
  end: stopById.get(exp.end_stop_id) ?? INITIAL_STOPS[INITIAL_STOPS.length - 1],
  stops: exp.stop_ids
    .map((id) => stopById.get(id))
    .filter((s): s is Stop => Boolean(s)),
  vessels: exp.vessel_ids
    .map((id) => vesselById.get(id))
    .filter((v): v is Vessel => Boolean(v)),
  character_links: exp.character_links
    .map((link) => {
      const character = characterById.get(link.character_id);
      return character ? { role: link.role, character } : null;
    })
    .filter((item): item is { role: string; character: Character } => Boolean(item)),
}));

export const INITIAL_TERRITORIES: HistoricalTerritory[] = (
  (seedData as { territories?: Array<Record<string, unknown>> }).territories ?? []
).map((t) => ({
  id: t.id as number,
  name: t.name as string,
  territory_type: (t.territory_type as TerritoryType) ?? 'official_border',
  valid_from_year: t.valid_from_year as number,
  valid_to_year: t.valid_to_year as number,
  color: (t.color as string) ?? '#d97706',
  description: (t.description as string | null) ?? null,
  geojson: t.geojson as TerritoryGeoJson,
  references: (t.references as ReferenceItem[] | null) ?? null,
  source_locale: (t.source_locale as string | null) ?? 'pt-BR',
  translations: (t.translations as EntityTranslations | null) ?? null,
}));
