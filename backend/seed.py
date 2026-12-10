import json
from pathlib import Path

from db import SessionLocal, create_table
import stops.models  # noqa: F401
import vessels.models  # noqa: F401
import characters.models  # noqa: F401
import patrons.models  # noqa: F401
import expeditions.models  # noqa: F401

from stops.models import Stop
from vessels.models import VesselClass, Vessel
from characters.models import Character
from patrons.models import Patron
from expeditions.models import Expedition, ExpeditionCharacter

SEED_DATA_PATH = Path(__file__).resolve().parent.parent / "shared" / "seed-data.json"


def load_seed_data() -> dict:
    with SEED_DATA_PATH.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def seed():
    create_table()
    data = load_seed_data()
    db = SessionLocal()
    try:
        # 1. Stops
        if db.query(Stop).count() == 0 or not db.query(Stop).filter(Stop.id == 1).first():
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
                        )
                    )
                else:
                    existing.location = s_data["location"]
                    existing.data = s_data["data"]
                    existing.description = s_data["description"]
                    existing.latitude = s_data["latitude"]
                    existing.longitude = s_data["longitude"]
                    existing.indigenous_local_perspective = s_data.get("indigenous_local_perspective")
                    if not existing.image_url and s_data.get("image_url"):
                        existing.image_url = s_data.get("image_url")
            db.commit()
            print("Stops seeded.")

        # 2. Vessel Classes
        if db.query(VesselClass).count() == 0:
            for vc_data in data.get("vessel_classes", []):
                if not db.query(VesselClass).filter(VesselClass.id == vc_data["id"]).first():
                    db.add(
                        VesselClass(
                            id=vc_data["id"],
                            name=vc_data["name"],
                            size=vc_data["size"],
                            description=vc_data["description"],
                            model_3d=vc_data["model_3d"],
                        )
                    )
            db.commit()
            print("VesselClasses seeded.")
        else:
            legacy_classes = db.query(VesselClass).filter(VesselClass.model_3d == "/models/caravel.glb").all()
            if legacy_classes:
                for cls in legacy_classes:
                    cls.model_3d = "/models/berrio.glb"
                db.commit()
                print("Updated legacy Caravela Redonda model_3d to /models/berrio.glb.")

        # 3. Vessels
        if db.query(Vessel).count() == 0:
            for v_data in data.get("vessels", []):
                if not db.query(Vessel).filter(Vessel.id == v_data["id"]).first():
                    db.add(
                        Vessel(
                            id=v_data["id"],
                            name=v_data["name"],
                            vessel_class_id=v_data["vessel_class_id"],
                        )
                    )
            db.commit()
            print("Vessels seeded.")

        # 3.5 Patrons
        if db.query(Patron).count() == 0:
            for p_data in data.get("patrons", []):
                if not db.query(Patron).filter(Patron.id == p_data["id"]).first():
                    db.add(
                        Patron(
                            id=p_data["id"],
                            name=p_data["name"],
                            title=p_data.get("title"),
                            kingdom_or_institution=p_data.get("kingdom_or_institution"),
                            era=p_data.get("era"),
                            description=p_data.get("description"),
                            image_url=p_data.get("image_url"),
                        )
                    )
            db.commit()
            print("Patrons seeded.")

        # 4. Characters
        if db.query(Character).count() == 0:
            for ch_data in data.get("characters", []):
                if not db.query(Character).filter(Character.id == ch_data["id"]).first():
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
                        )
                    )
            db.commit()
            print("Characters seeded.")
        else:
            for ch_data in data.get("characters", []):
                existing_ch = db.query(Character).filter(Character.id == ch_data["id"]).first()
                if existing_ch:
                    if not existing_ch.image_url and ch_data.get("image_url"):
                        existing_ch.image_url = ch_data.get("image_url")
                    if existing_ch.patron_id is None and ch_data.get("patron_id") is not None:
                        existing_ch.patron_id = ch_data.get("patron_id")
            db.commit()

        # 5. Expeditions
        if db.query(Expedition).count() == 0:
            for exp_data in data.get("expeditions", []):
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
                )
                for stop_id in exp_data.get("intermediate_stop_ids", []):
                    mid_stop = db.query(Stop).filter(Stop.id == stop_id).first()
                    if mid_stop:
                        exp.stops.append(mid_stop)

                for vessel_id in exp_data.get("vessel_ids", []):
                    vessel = db.query(Vessel).filter(Vessel.id == vessel_id).first()
                    if vessel:
                        exp.vessels.append(vessel)

                db.add(exp)
                db.commit()

                for link in exp_data.get("character_links", []):
                    db.add(
                        ExpeditionCharacter(
                            expedition_id=exp.id,
                            character_id=link["character_id"],
                            role=link["role"],
                        )
                    )
                db.commit()
            print("Expeditions seeded from shared/seed-data.json!")
        else:
            for exp_data in data.get("expeditions", []):
                existing_exp = db.query(Expedition).filter(Expedition.id == exp_data["id"]).first()
                if existing_exp and existing_exp.patron_id is None and exp_data.get("patron_id") is not None:
                    existing_exp.patron_id = exp_data.get("patron_id")
            db.commit()
            print("Expeditions already present.")

    finally:
        db.close()


if __name__ == "__main__":
    seed()
