import os
import sys
from datetime import datetime, timedelta
import random

# Make sure we import from the backend package
from backend.database import SessionLocal, engine
from backend.models import User, HostelBlock, Room, Base, Reading, Anomaly, Alert, IoTDevice
from backend.utils import get_password_hash


def seed_db():
    random.seed(42)
    print("Creating tables...")
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        # Check if seeded
        if db.query(User).first():
            print("Database already seeded.")
            return

        print("Seeding Blocks and Rooms...")
        blocks = []
        for b_name in ["A", "B", "C"]:
            block = HostelBlock(name=b_name)
            db.add(block)
            blocks.append(block)
        db.commit()

        rooms = []
        for block in blocks:
            for i in range(1, 11):
                room = Room(block_id=block.id, room_number=f"{block.name}{i:03d}", capacity=2)
                db.add(room)
                rooms.append(room)
        db.commit()

        print("Seeding Users...")
        admin = User(email="admin@smarthostel.com", password_hash=get_password_hash("admin123"), role="admin")
        db.add(admin)

        student = User(
            email="student@smarthostel.com",
            password_hash=get_password_hash("student123"),
            role="student",
            room_id=rooms[0].id,
        )
        db.add(student)
        db.commit()

        print("Seeding historical readings for Student's room and sample rooms across Blocks A, B, C (last 24 hours)...")
        now = datetime.utcnow()
        # Seed full 24h for A001 (rooms[0]) plus sample readings for B001 (rooms[10]) and C001 (rooms[20])
        # and a couple rooms per block so admin block comparisons come from real DB rows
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

        print("Seeding an initial abnormal reading and active alert for Room A001...")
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

        print("Seeding default ESP32 IoT node for Room A001...")
        iot_node = IoTDevice(
            device_token="esp32_demo_room_101",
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
