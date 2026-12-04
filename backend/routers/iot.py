from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
import pandas as pd
from typing import List

from ..database import get_db
from ..models import IoTDevice, Reading, Anomaly, Alert, Room
from ..schemas import IoTReadingCreate, IoTDeviceSchema
from ..ml_service import ml_engine

router = APIRouter(prefix="/api/v1/iot", tags=["IoT Hardware Integration"])

@router.post("/readings", status_code=201)
def receive_iot_reading(payload: IoTReadingCreate, db: Session = Depends(get_db)):
    """
    Endpoint invoked by physical ESP32 microcontrollers to send real-time sensor data.
    Evaluates ML anomaly models instantly and returns relay control commands.
    """
    # 1. Authenticate / Lookup Device
    device = db.query(IoTDevice).filter(IoTDevice.device_token == payload.device_token).first()
    
    if not device:
        # Auto-register device for demo convenience if token matches pattern or default to Room 1
        room = db.query(Room).first()
        room_id = room.id if room else 1
        device = IoTDevice(
            device_token=payload.device_token,
            device_name=f"ESP32-{payload.device_token[:8]}",
            room_id=room_id,
            is_online=True,
            relay_state=True,
            last_ping=datetime.utcnow()
        )
        db.add(device)
        db.commit()
        db.refresh(device)
    else:
        device.is_online = True
        device.last_ping = datetime.utcnow()
        db.commit()

    # 2. Record Reading in DB
    now = datetime.utcnow()
    new_reading = Reading(
        room_id=device.room_id,
        recorded_at=now,
        electricity_kwh=payload.electricity_kwh,
        water_liters=payload.water_liters
    )
    db.add(new_reading)
    db.commit()
    db.refresh(new_reading)

    # 3. Evaluate ML Anomaly Detection (Isolation Forest)
    anomaly_detected = False
    decision = {"elec_anomaly": False, "water_anomaly": False, "elec_score": 0.0, "water_score": 0.0}
    
    if ml_engine.is_ready():
        decision = ml_engine.predict_anomaly(
            electricity_kwh=payload.electricity_kwh,
            water_liters=payload.water_liters,
            timestamp=now
        )
        
        if decision["elec_anomaly"]:
            anomaly_detected = True
            anom = Anomaly(
                reading_id=new_reading.id,
                resource_type="electricity",
                anomaly_score=decision["elec_score"],
                is_resolved=False
            )
            db.add(anom)
            db.commit()
            db.refresh(anom)
            
            alert = Alert(
                anomaly_id=anom.id,
                message=f"⚡ Hardware Alert: Heavy electricity spike ({payload.electricity_kwh:.2f} kWh) recorded by ESP32 sensor in Room {device.room_id}.",
                severity="HIGH"
            )
            db.add(alert)
            db.commit()

        if decision["water_anomaly"]:
            anomaly_detected = True
            anom = Anomaly(
                reading_id=new_reading.id,
                resource_type="water",
                anomaly_score=decision["water_score"],
                is_resolved=False
            )
            db.add(anom)
            db.commit()
            db.refresh(anom)
            
            alert = Alert(
                anomaly_id=anom.id,
                message=f"💧 Hardware Alert: Abnormal water flow ({payload.water_liters:.1f} L) detected by ESP32 flow sensor in Room {device.room_id}.",
                severity="HIGH"
            )
            db.add(alert)
            db.commit()

    return {
        "status": "success",
        "device_id": device.id,
        "room_id": device.room_id,
        "relay_state": device.relay_state,
        "anomaly_detected": anomaly_detected,
        "decision": decision
    }

@router.get("/devices", response_model=List[IoTDeviceSchema])
def list_iot_devices(db: Session = Depends(get_db)):
    """List all physical/simulated IoT nodes and their operational health."""
    devices = db.query(IoTDevice).all()
    if not devices:
        # Create a default hardware device for demonstration if empty
        room = db.query(Room).first()
        demo_device = IoTDevice(
            device_token="esp32_demo_room_101",
            device_name="ESP32-Room101-Main",
            mac_address="24:6F:28:AB:CD:EF",
            room_id=room.id if room else 1,
            is_online=True,
            relay_state=True,
            last_ping=datetime.utcnow()
        )
        db.add(demo_device)
        db.commit()
        db.refresh(demo_device)
        devices = [demo_device]
    return devices

@router.post("/devices/{device_id}/relay")
def toggle_device_relay(device_id: int, state: bool, db: Session = Depends(get_db)):
    """Remote control endpoint to open/close relay (turn power/water ON or OFF)."""
    device = db.query(IoTDevice).filter(IoTDevice.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    device.relay_state = state
    db.commit()
    return {
        "message": f"Relay {'ENABLED (Power ON)' if state else 'DISABLED (Cutoff Active)'}",
        "device_id": device_id,
        "relay_state": device.relay_state
    }
