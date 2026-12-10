from db import SessionLocal, create_table
import stops.models
import vessels.models
import characters.models
import expeditions.models

from stops.models import Stop
from vessels.models import VesselClass, Vessel
from characters.models import Character
from expeditions.models import Expedition, ExpeditionCharacter

def seed():
    create_table()
    db = SessionLocal()
    try:
        # 1. Stops
        if db.query(Stop).count() == 0 or not db.query(Stop).filter(Stop.id == 1).first():
            stops_data = [
                Stop(id=1, location="Lisbon, Portugal", data="1497-07-08", description="Departure from Restelo beach along the Tagus river.", latitude=38.7223, longitude=-9.1393),
                Stop(id=2, location="Cape of Good Hope, South Africa", data="1497-11-22", description="Rounded the southern tip of Africa after enduring stormy ocean currents.", latitude=-34.3568, longitude=18.474),
                Stop(id=3, location="Calicut, India", data="1498-05-20", description="Arrival at the Malabar Coast, pioneering the direct sea route from Europe to India.", latitude=11.2588, longitude=75.7804),
            ]
            for s in stops_data:
                existing = db.query(Stop).filter(Stop.id == s.id).first()
                if not existing:
                    db.add(s)
                else:
                    existing.location = s.location
                    existing.data = s.data
                    existing.description = s.description
                    existing.latitude = s.latitude
                    existing.longitude = s.longitude
            db.commit()
            print("Stops seeded.")

        # 2. Vessel Classes
        if db.query(VesselClass).count() == 0:
            classes = [
                VesselClass(id=1, name="Nau (Carrack)", size="Large (100–120 tons)", description="Sturdy oceanic cargo and flag vessels designed for high-seas navigation.", model_3d="/models/nau.glb"),
                VesselClass(id=2, name="Caravela Redonda", size="Medium (50–70 tons)", description="Fast, agile exploration vessels with lateen sails capable of sailing close to the wind.", model_3d="/models/berrio.glb"),
            ]
            for c in classes:
                if not db.query(VesselClass).filter(VesselClass.id == c.id).first():
                    db.add(c)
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
            vessels = [
                Vessel(id=1, name="São Gabriel", vessel_class_id=1),
                Vessel(id=2, name="São Rafael", vessel_class_id=1),
                Vessel(id=3, name="Bérrio", vessel_class_id=2),
            ]
            for v in vessels:
                if not db.query(Vessel).filter(Vessel.id == v.id).first():
                    db.add(v)
            db.commit()
            print("Vessels seeded.")

        # 4. Characters
        if db.query(Character).count() == 0:
            characters = [
                Character(id=1, name="Vasco da Gama", age=38, gender="Male", patron="King Manuel I", char_class="Navigator & Explorer", description="Commander of the pioneering Portuguese armada to India."),
                Character(id=2, name="Paulo da Gama", age=40, gender="Male", patron="King Manuel I", char_class="Captain", description="Older brother of Vasco da Gama, captained the São Rafael."),
                Character(id=3, name="Nicolau Coelho", age=35, gender="Male", patron="King Manuel I", char_class="Pilot & Captain", description="Experienced navigator, captained the caravel Bérrio and was the first to return to Lisbon."),
            ]
            for ch in characters:
                if not db.query(Character).filter(Character.id == ch.id).first():
                    db.add(ch)
            db.commit()
            print("Characters seeded.")

        # 5. Expeditions
        if db.query(Expedition).count() == 0:
            route_geometry = [
                [-9.1393, 38.7223],
                [-14.5, 29.0],
                [-23.6, 15.1],
                [-32.0, -2.0],
                [-35.0, -18.0],
                [-28.0, -32.0],
                [0.0, -36.5],
                [18.474, -34.3568],
                [32.5, -28.0],
                [40.1, -12.5],
                [39.8, -4.0],
                [52.0, 5.0],
                [75.7804, 11.2588]
            ]
            exp = Expedition(
                id=1,
                name="First Voyage to India",
                description="Pioneering Portuguese sea journey connecting Europe to India via the Cape Route.",
                start_stop_id=1,
                end_stop_id=3,
                crew_size=170,
                route_geometry=route_geometry,
            )
            # Link middle stop
            mid_stop = db.query(Stop).filter(Stop.id == 2).first()
            if mid_stop:
                exp.stops.append(mid_stop)
            # Link vessels
            all_vessels = db.query(Vessel).all()
            for v in all_vessels:
                exp.vessels.append(v)
            db.add(exp)
            db.commit()

            # Link characters
            links = [
                ExpeditionCharacter(expedition_id=1, character_id=1, role="Armada Commander"),
                ExpeditionCharacter(expedition_id=1, character_id=2, role="Captain (São Rafael)"),
                ExpeditionCharacter(expedition_id=1, character_id=3, role="Captain (Bérrio)"),
            ]
            for lk in links:
                db.add(lk)
            db.commit()
            print("Expedition 1 seeded with volta do mar route geometry!")
        else:
            print("Expeditions already present.")

    finally:
        db.close()

if __name__ == "__main__":
    seed()
