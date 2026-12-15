import json
from pathlib import Path

from sqlalchemy import text

from db import SessionLocal, create_table
import stops.models  # noqa: F401
import vessels.models  # noqa: F401
import characters.models  # noqa: F401
import patrons.models  # noqa: F401
import expeditions.models  # noqa: F401
import territories.models  # noqa: F401

from stops.models import Stop
from vessels.models import VesselClass, Vessel
from characters.models import Character
from patrons.models import Patron
from expeditions.models import Expedition, ExpeditionCharacter, ExpeditionStopMedia
from territories.models import HistoricalTerritory

SEED_DATA_PATH = Path(__file__).resolve().parent.parent / "shared" / "seed-data.json"


def load_seed_data() -> dict:
    with SEED_DATA_PATH.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def _sync_postgres_sequences(db) -> None:
    """Keep PostgreSQL serial sequences aligned after explicit-ID seed inserts."""
    bind = db.get_bind()
    if not bind or bind.dialect.name != "postgresql":
        return

    tables = ["Stops", "VesselClasses", "Vessels", "Patrons", "Characters", "Expeditions", "ExpeditionStopMedia", "HistoricalTerritories"]
    for table_name in tables:
        db.execute(
            text(
                f"SELECT setval(pg_get_serial_sequence('\"{table_name}\"', 'id'), "
                f"COALESCE((SELECT MAX(id) FROM \"{table_name}\"), 1), true)"
            )
        )
    db.commit()


def seed():
    create_table()
    data = load_seed_data()
    db = SessionLocal()
    try:
        # 1. Stops (idempotent upsert by ID)
        for s_data in data.get("stops", []):
            existing = db.query(Stop).filter(Stop.id == s_data["id"]).first()
            if not existing:
                db.add(
                    Stop(
                        id=s_data["id"],
                        location=s_data["location"],
                        data=s_data["data"],
                        description=s_data["description"],
                        latitude=s_data["latitude"],
                        longitude=s_data["longitude"],
                        indigenous_local_perspective=s_data.get("indigenous_local_perspective"),
                        image_url=s_data.get("image_url"),
                        source_locale=s_data.get("source_locale", "en"),
                        translations=s_data.get("translations"),
                        references=s_data.get("references"),
                    )
                )
            else:
                existing.location = s_data["location"]
                existing.data = s_data["data"]
                existing.description = s_data["description"]
                existing.latitude = s_data["latitude"]
                existing.longitude = s_data["longitude"]
                existing.indigenous_local_perspective = s_data.get("indigenous_local_perspective")
                if s_data.get("image_url") and (
                    not existing.image_url or existing.image_url.startswith("https://images.unsplash.com/")
                ):
                    existing.image_url = s_data.get("image_url")
                existing.source_locale = s_data.get("source_locale", existing.source_locale or "en")
                if s_data.get("translations"):
                    existing.translations = s_data.get("translations")
                if s_data.get("references") is not None:
                    existing.references = s_data.get("references")
        db.commit()

        # 2. Vessel Classes (idempotent upsert by ID)
        for vc_data in data.get("vessel_classes", []):
            existing_vc = db.query(VesselClass).filter(VesselClass.id == vc_data["id"]).first()
            if not existing_vc:
                db.add(
                    VesselClass(
                        id=vc_data["id"],
                        name=vc_data["name"],
                        size=vc_data["size"],
                        description=vc_data["description"],
                        model_3d=vc_data["model_3d"],
                        source_locale=vc_data.get("source_locale", "en"),
                        translations=vc_data.get("translations"),
                        references=vc_data.get("references"),
                    )
                )
            else:
                existing_vc.name = vc_data["name"]
                existing_vc.size = vc_data["size"]
                existing_vc.description = vc_data["description"]
                existing_vc.model_3d = vc_data["model_3d"]
                existing_vc.source_locale = vc_data.get("source_locale", existing_vc.source_locale or "en")
                if vc_data.get("translations"):
                    existing_vc.translations = vc_data.get("translations")
                if vc_data.get("references") is not None:
                    existing_vc.references = vc_data.get("references")
        db.commit()

        # 3. Vessels (idempotent upsert by ID)
        for v_data in data.get("vessels", []):
            existing_v = db.query(Vessel).filter(Vessel.id == v_data["id"]).first()
            if not existing_v:
                db.add(
                    Vessel(
                        id=v_data["id"],
                        name=v_data["name"],
                        vessel_class_id=v_data["vessel_class_id"],
                        references=v_data.get("references"),
                    )
                )
            else:
                existing_v.name = v_data["name"]
                existing_v.vessel_class_id = v_data["vessel_class_id"]
                if v_data.get("references") is not None:
                    existing_v.references = v_data.get("references")
        db.commit()

        # 4. Patrons (idempotent upsert by ID)
        for p_data in data.get("patrons", []):
            existing_p = db.query(Patron).filter(Patron.id == p_data["id"]).first()
            if not existing_p:
                db.add(
                    Patron(
                        id=p_data["id"],
                        name=p_data["name"],
                        title=p_data.get("title"),
                        kingdom_or_institution=p_data.get("kingdom_or_institution"),
                        era=p_data.get("era"),
                        description=p_data.get("description"),
                        image_url=p_data.get("image_url"),
                        source_locale=p_data.get("source_locale", "en"),
                        translations=p_data.get("translations"),
                        references=p_data.get("references"),
                    )
                )
            else:
                existing_p.name = p_data["name"]
                existing_p.title = p_data.get("title")
                existing_p.kingdom_or_institution = p_data.get("kingdom_or_institution")
                existing_p.era = p_data.get("era")
                existing_p.description = p_data.get("description")
                if not existing_p.image_url and p_data.get("image_url"):
                    existing_p.image_url = p_data.get("image_url")
                existing_p.source_locale = p_data.get("source_locale", existing_p.source_locale or "en")
                if p_data.get("translations"):
                    existing_p.translations = p_data.get("translations")
                if p_data.get("references") is not None:
                    existing_p.references = p_data.get("references")
        db.commit()

        # 5. Characters (idempotent upsert by ID)
        for ch_data in data.get("characters", []):
            existing_ch = db.query(Character).filter(Character.id == ch_data["id"]).first()
            if not existing_ch:
                db.add(
                    Character(
                        id=ch_data["id"],
                        name=ch_data["name"],
                        age=ch_data["age"],
                        gender=ch_data["gender"],
                        patron=ch_data["patron"],
                        patron_id=ch_data.get("patron_id"),
                        char_class=ch_data["char_class"],
                        description=ch_data["description"],
                        image_url=ch_data.get("image_url"),
                        source_locale=ch_data.get("source_locale", "en"),
                        translations=ch_data.get("translations"),
                        references=ch_data.get("references"),
                    )
                )
            else:
                existing_ch.name = ch_data["name"]
                existing_ch.age = ch_data["age"]
                existing_ch.gender = ch_data["gender"]
                existing_ch.patron = ch_data["patron"]
                existing_ch.patron_id = ch_data.get("patron_id")
                existing_ch.char_class = ch_data["char_class"]
                existing_ch.description = ch_data["description"]
                if not existing_ch.image_url and ch_data.get("image_url"):
                    existing_ch.image_url = ch_data.get("image_url")
                existing_ch.source_locale = ch_data.get("source_locale", existing_ch.source_locale or "en")
                if ch_data.get("translations"):
                    existing_ch.translations = ch_data.get("translations")
                if ch_data.get("references") is not None:
                    existing_ch.references = ch_data.get("references")
        db.commit()

        # 6. Expeditions (idempotent upsert by ID)
        for exp_data in data.get("expeditions", []):
            exp = db.query(Expedition).filter(Expedition.id == exp_data["id"]).first()
            if not exp:
                exp = Expedition(
                    id=exp_data["id"],
                    name=exp_data["name"],
                    description=exp_data["description"],
                    start_stop_id=exp_data["start_stop_id"],
                    end_stop_id=exp_data["end_stop_id"],
                    crew_size=exp_data["crew_size"],
                    route_geometry=exp_data["route_geometry"],
                    historical_context=exp_data.get("historical_context"),
                    primary_source_quote=exp_data.get("primary_source_quote"),
                    primary_source_ref=exp_data.get("primary_source_ref"),
                    indigenous_local_perspective=exp_data.get("indigenous_local_perspective"),
                    bibliography_links=exp_data.get("bibliography_links"),
                    patron_id=exp_data.get("patron_id"),
                    source_locale=exp_data.get("source_locale", "en"),
                    translations=exp_data.get("translations"),
                    references=exp_data.get("references"),
                )
                db.add(exp)
                db.flush()
            else:
                exp.name = exp_data["name"]
                exp.description = exp_data["description"]
                exp.start_stop_id = exp_data["start_stop_id"]
                exp.end_stop_id = exp_data["end_stop_id"]
                exp.crew_size = exp_data["crew_size"]
                exp.route_geometry = exp_data["route_geometry"]
                exp.historical_context = exp_data.get("historical_context")
                exp.primary_source_quote = exp_data.get("primary_source_quote")
                exp.primary_source_ref = exp_data.get("primary_source_ref")
                exp.indigenous_local_perspective = exp_data.get("indigenous_local_perspective")
                exp.bibliography_links = exp_data.get("bibliography_links")
                exp.patron_id = exp_data.get("patron_id")
                exp.source_locale = exp_data.get("source_locale", exp.source_locale or "en")
                if exp_data.get("translations"):
                    exp.translations = exp_data.get("translations")
                if exp_data.get("references") is not None:
                    exp.references = exp_data.get("references")

            # Sync intermediate stops idempotently
            desired_stops = [
                s for s in (
                    db.query(Stop).filter(Stop.id == stop_id).first()
                    for stop_id in exp_data.get("intermediate_stop_ids", [])
                )
                if s is not None
            ]
            exp.stops = desired_stops

            # Sync vessels idempotently
            desired_vessels = [
                v for v in (
                    db.query(Vessel).filter(Vessel.id == vessel_id).first()
                    for vessel_id in exp_data.get("vessel_ids", [])
                )
                if v is not None
            ]
            exp.vessels = desired_vessels
            db.flush()

            # Sync character links idempotently
            desired_links = {
                link["character_id"]: link["role"]
                for link in exp_data.get("character_links", [])
            }
            existing_links = (
                db.query(ExpeditionCharacter)
                .filter(ExpeditionCharacter.expedition_id == exp.id)
                .all()
            )
            existing_by_char = {ec.character_id: ec for ec in existing_links}
            for ec in existing_links:
                if ec.character_id not in desired_links:
                    db.delete(ec)
            for char_id, role in desired_links.items():
                if char_id in existing_by_char:
                    existing_by_char[char_id].role = role
                else:
                    db.add(
                        ExpeditionCharacter(
                            expedition_id=exp.id,
                            character_id=char_id,
                            role=role,
                        )
                    )

            # Sync ExpeditionStopMedia idempotently
            desired_media = {
                m["stop_id"]: m
                for m in exp_data.get("stop_media", [])
                if m.get("outbound_image_url") or m.get("return_image_url")
            }
            existing_media = (
                db.query(ExpeditionStopMedia)
                .filter(ExpeditionStopMedia.expedition_id == exp.id)
                .all()
            )
            existing_by_stop = {em.stop_id: em for em in existing_media}
            for em in existing_media:
                if em.stop_id not in desired_media:
                    db.delete(em)
            for stop_id, m in desired_media.items():
                if stop_id in existing_by_stop:
                    existing_by_stop[stop_id].outbound_image_url = m.get("outbound_image_url")
                    existing_by_stop[stop_id].return_image_url = m.get("return_image_url")
                else:
                    db.add(
                        ExpeditionStopMedia(
                            expedition_id=exp.id,
                            stop_id=stop_id,
                            outbound_image_url=m.get("outbound_image_url"),
                            return_image_url=m.get("return_image_url"),
                        )
                    )
            db.commit()

        # 7. Historical Territories (upsert idempotently by id)
        for territory_data in data.get("territories", []):
            territory = db.query(HistoricalTerritory).filter(HistoricalTerritory.id == territory_data["id"]).first()
            if not territory:
                db.add(
                    HistoricalTerritory(
                        id=territory_data["id"],
                        name=territory_data["name"],
                        territory_type=territory_data.get("territory_type", "official_border"),
                        valid_from_year=territory_data["valid_from_year"],
                        valid_to_year=territory_data["valid_to_year"],
                        color=territory_data.get("color", "#d97706"),
                        description=territory_data.get("description"),
                        geojson=territory_data["geojson"],
                        references=territory_data.get("references"),
                        source_locale=territory_data.get("source_locale", "pt-BR"),
                        translations=territory_data.get("translations"),
                    )
                )
            else:
                territory.name = territory_data["name"]
                territory.territory_type = territory_data.get("territory_type", "official_border")
                territory.valid_from_year = territory_data["valid_from_year"]
                territory.valid_to_year = territory_data["valid_to_year"]
                territory.color = territory_data.get("color", "#d97706")
                territory.description = territory_data.get("description")
                territory.geojson = territory_data["geojson"]
                territory.references = territory_data.get("references")
                territory.source_locale = territory_data.get("source_locale", territory.source_locale or "pt-BR")
                if territory_data.get("translations"):
                    territory.translations = territory_data.get("translations")
        db.commit()

        _sync_postgres_sequences(db)
        print("Database seeded idempotently from shared/seed-data.json!")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
