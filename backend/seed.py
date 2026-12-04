from datetime import datetime, timedelta
import random

from backend import config
from backend.database import SessionLocal, engine
from backend.models import User, HostelBlock, Room, Base, Reading, Anomaly, Alert, IoTDevice
from backend.utils import get_password_hash


def seed_db():
    config.ensure_database_storage_ready()
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        # Ensure hostel blocks and rooms exist idempotently
        blocks = db.query(HostelBlock).order_by(HostelBlock.id.asc()).all()
        if not blocks:
            print("Seeding hostel blocks and rooms (Blocks A, B, C)...")
            for b_name in ["A", "B", "C"]:
                block = HostelBlock(name=b_name)
                db.add(block)
                blocks.append(block)
            db.commit()
            for block in blocks:
                db.refresh(block)

        rooms = db.query(Room).order_by(Room.id.asc()).all()
        if not rooms:
            for block in blocks:
                for i in range(1, 11):
                    room = Room(block_id=block.id, room_number=f"{block.name}{i:03d}", capacity=2)
                    db.add(room)
                    rooms.append(room)
            db.commit()
            for room in rooms:
                db.refresh(room)

        if not config.ENABLE_DEMO_SEED:
            print("ENABLE_DEMO_SEED is false; skipping demo account and telemetry seeding.")
            return

        config.validate_demo_seed_config()

        # Idempotent check: never duplicate users, readings, anomalies, or alerts on restart
        if db.query(User).first() or db.query(Reading).first():
            print("Database already initialized; skipping duplicate seed.")
            return

        random.seed(42)
        print("Seeding initial demo accounts...")
        admin = User(
            email=config.DEMO_ADMIN_EMAIL,
            password_hash=get_password_hash(config.DEMO_ADMIN_PASSWORD),
            role="admin",
        )
        db.add(admin)

        student = User(
            email=config.DEMO_STUDENT_EMAIL,
            password_hash=get_password_hash(config.DEMO_STUDENT_PASSWORD),
            role="student",
            room_id=rooms[0].id,
        )
        db.add(student)
        db.commit()

        print("Seeding 24h baseline readings across Blocks A, B, C (144 baseline + 1 initial alert reading)...")
        now = datetime.utcnow()
        target_rooms = [rooms[0], rooms[1], rooms[10], rooms[11], rooms[20], rooms[21]]
        for room in target_rooms:
            block_offset = 1.15 if room.room_number.startswith("B") else (0.9 if room.room_number.startswith("C") else 1.0)
            for i in range(24):
                past = now - timedelta(hours=i)
                hour = past.hour
                mult = 1.8 if (7 <= hour <= 9 or 18 <= hour <= 22) else (0.4 if 1 <= hour <= 5 else 1.0)
                r = Reading(
                    room_id=room.id,
                    electricity_kwh=round(random.uniform(0.12, 0.35) * mult * block_offset, 3),
                    water_liters=round(random.uniform(6.0, 16.0) * mult * block_offset, 1),
                    recorded_at=past,
                )
                db.add(r)
        db.commit()

        spike_reading = Reading(
            room_id=rooms[0].id,
            electricity_kwh=3.85,
            water_liters=14.2,
            recorded_at=now - timedelta(minutes=15),
        )
        db.add(spike_reading)
        db.commit()
        db.refresh(spike_reading)

        anomaly = Anomaly(
            reading_id=spike_reading.id,
            resource_type="electricity",
            anomaly_score=-0.18,
            is_resolved=False,
        )
        db.add(anomaly)
        db.commit()
        db.refresh(anomaly)

        alert = Alert(
            anomaly_id=anomaly.id,
            message=f"High electricity spike detected in {rooms[0].room_number}: 3.85 kWh/hr (possible geyser or iron left on).",
            severity="HIGH",
            created_at=now - timedelta(minutes=15),
        )
        db.add(alert)

        if config.IOT_DEVICE_TOKEN and not db.query(IoTDevice).first():
            iot_node = IoTDevice(
                device_token=config.IOT_DEVICE_TOKEN,
                device_name="ESP32-A001-Main",
                mac_address="24:6F:28:AB:CD:EF",
                room_id=rooms[0].id,
                is_online=True,
                relay_state=True,
                last_ping=now,
            )
            db.add(iot_node)

        db.commit()
        print("Database seeded successfully!")
    finally:
        db.close()


if __name__ == "__main__":
    seed_db()
