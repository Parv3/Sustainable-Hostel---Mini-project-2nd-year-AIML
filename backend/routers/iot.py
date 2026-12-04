from datetime import datetime
import hmac
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import config
from ..auth import require_admin
from ..database import get_db
from ..ml_service import ml_engine, record_and_evaluate_reading
from ..models import IoTDevice, Room, User
from ..schemas import IoTDeviceSchema, IoTReadingCreate

router = APIRouter(prefix="/api/v1/iot", tags=["IoT Hardware Integration"])


def _find_authenticated_device(db: Session, candidate_token: str) -> Optional[IoTDevice]:
    """Match incoming device_token using constant-time comparison across registered devices."""
    devices = db.query(IoTDevice).all()
    for dev in devices:
        if dev.device_token and hmac.compare_digest(dev.device_token, candidate_token):
            return dev
    return None


@router.post("/readings", status_code=201)
def receive_iot_reading(payload: IoTReadingCreate, db: Session = Depends(get_db)):
    """
    Endpoint invoked by registered ESP32 hardware nodes (or authorized device clients)
    to submit sensor telemetry, trigger Isolation Forest evaluation, and read relay state.
    """
    device = _find_authenticated_device(db, payload.device_token)

    if not device:
        if config.ALLOW_DEVICE_AUTO_REGISTER and not config.IS_PRODUCTION:
            room = db.query(Room).first()
            device = IoTDevice(
                device_token=payload.device_token,
                device_name=f"ESP32-{payload.device_token[:8]}",
                room_id=room.id if room else 1,
                is_online=True,
                relay_state=True,
                last_ping=datetime.utcnow(),
            )
            db.add(device)
            db.commit()
            db.refresh(device)
        else:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or unregistered IoT device token",
            )
    else:
        device.is_online = True
        device.last_ping = datetime.utcnow()
        db.commit()

    _, decision, alerts = record_and_evaluate_reading(
        db=db,
        room_id=device.room_id,
        electricity_kwh=payload.electricity_kwh,
        water_liters=payload.water_liters,
        recorded_at=datetime.utcnow(),
    )

    return {
        "status": "success",
        "device_id": device.id,
        "room_id": device.room_id,
        "relay_state": device.relay_state,
        "anomaly_detected": len(alerts) > 0,
        "decision": decision,
    }


@router.get("/devices", response_model=List[IoTDeviceSchema])
def list_iot_devices(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """List registered IoT controller nodes without exposing secret device tokens."""
    return db.query(IoTDevice).order_by(IoTDevice.id.asc()).all()


@router.post("/devices/{device_id}/relay")
def toggle_device_relay(
    device_id: int,
    state: bool,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Admin-only remote control endpoint to open/close a room controller relay."""
    device = db.query(IoTDevice).filter(IoTDevice.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")

    device.relay_state = state
    db.commit()
    return {
        "message": f"Relay {'ENABLED (Power ON)' if state else 'DISABLED (Cutoff Active)'}",
        "device_id": device_id,
        "relay_state": device.relay_state,
    }
