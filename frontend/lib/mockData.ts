import seedData from '../../shared/seed-data.json';
import { Stop, VesselClass, Vessel, Character, Expedition, Patron } from '@/types/api';

export const INITIAL_STOPS: Stop[] = seedData.stops;

export const INITIAL_PATRONS: Patron[] = (seedData as { patrons?: Patron[] }).patrons ?? [];

const patronById = new Map<number, Patron>(INITIAL_PATRONS.map((p) => [p.id, p]));

export const INITIAL_CLASSES: VesselClass[] = seedData.vessel_classes;

const classById = new Map<number, VesselClass>(
  INITIAL_CLASSES.map((vc) => [vc.id, vc])
);

export const INITIAL_VESSELS: Vessel[] = seedData.vessels.map((v) => ({
  ...v,
  vessel_class: classById.get(v.vessel_class_id),
}));

export const INITIAL_CHARACTERS: Character[] = seedData.characters.map((ch) => ({
  ...ch,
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
  bibliography_links: exp.bibliography_links ?? null,
  patron_id: exp.patron_id ?? null,
  patron: exp.patron_id ? patronById.get(exp.patron_id) ?? null : null,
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
