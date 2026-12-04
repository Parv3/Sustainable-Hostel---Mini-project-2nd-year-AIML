from contextlib import asynccontextmanager
from datetime import timedelta
from typing import List, Optional

from apscheduler.schedulers.background import BackgroundScheduler
from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import func, text
from sqlalchemy.orm import Session

from . import auth, config, database, ml_service, models, schemas, seed, utils
from .routers import iot

scheduler = BackgroundScheduler()


def scheduled_reading_task():
    db = database.SessionLocal()
    try:
        ml_service.simulate_new_reading(db)
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Fail safely if mandatory production secrets, CORS, or storage are misconfigured
    config.validate_runtime_config()

    # Initialize schema and idempotent first-deploy baseline data
    seed.seed_db()

    # Load pre-trained ML artifacts (.pkl) without training on startup
    ml_service.load_models(require_models=config.REQUIRE_ML_MODELS)

    if config.ENABLE_SIMULATOR and not scheduler.running:
        scheduler.add_job(
            scheduled_reading_task,
            "interval",
            seconds=10,
            id="iot_simulator",
            replace_existing=True,
        )
        scheduler.start()

    yield

    if scheduler.running:
        scheduler.shutdown()


app = FastAPI(
    title="SmartHostel API",
    lifespan=lifespan,
    debug=config.DEBUG,
    docs_url="/docs" if config.ENABLE_API_DOCS else None,
    redoc_url="/redoc" if config.ENABLE_API_DOCS else None,
    openapi_url="/openapi.json" if config.ENABLE_API_DOCS else None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    if config.DEBUG:
        raise exc
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})


app.include_router(iot.router)


def _health_payload(db: Session) -> tuple[int, dict]:
    db_ok = False
    try:
        db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False

    ml_ready = ml_service.ml_engine.is_ready()
    healthy = db_ok and (ml_ready or not config.REQUIRE_ML_MODELS)
    payload = {
        "status": "ok" if healthy else "degraded",
        "environment": config.APP_ENV,
        "database": "connected" if db_ok else "unavailable",
        "ml_models": "ready" if ml_ready else "unavailable",
        "simulator_enabled": config.ENABLE_SIMULATOR,
    }
    return (200 if healthy else 503), payload


@app.get("/")
def read_root():
    return {"message": "Welcome to SmartHostel API"}


@app.get("/health")
@app.get("/api/v1/health")
def health_check(db: Session = Depends(database.get_db)):
    status_code, payload = _health_payload(db)
    return JSONResponse(status_code=status_code, content=payload)


@app.post("/api/v1/auth/login", response_model=schemas.Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(database.get_db)):
    user = db.query(models.User).filter(models.User.email == form_data.username).first()
    if not user or not utils.verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=400, detail="Incorrect email or password")

    access_token_expires = timedelta(minutes=config.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = utils.create_access_token(
        data={"sub": user.email, "role": user.role}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}


@app.get("/api/v1/users/me", response_model=schemas.User)
def read_users_me(current_user: models.User = Depends(auth.get_current_user)):
    return current_user


@app.get("/api/v1/blocks")
def get_blocks(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    blocks = db.query(models.HostelBlock).order_by(models.HostelBlock.name).all()
    if current_user.role == "admin":
        return [
            {
                "id": b.id,
                "name": b.name,
                "rooms": [{"id": r.id, "room_number": r.room_number, "capacity": r.capacity} for r in b.rooms],
            }
            for b in blocks
        ]

    # Restrict students strictly to their assigned block and room
    if current_user.room_id is None:
        return []
    room = db.query(models.Room).filter(models.Room.id == current_user.room_id).first()
    if not room:
        return []
    block = db.query(models.HostelBlock).filter(models.HostelBlock.id == room.block_id).first()
    if not block:
        return []
    return [
        {
            "id": block.id,
            "name": block.name,
            "rooms": [{"id": room.id, "room_number": room.room_number, "capacity": room.capacity}],
        }
    ]


@app.get("/api/v1/rooms", response_model=List[schemas.Room])
def get_rooms(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    if current_user.role == "admin":
        return db.query(models.Room).all()
    if current_user.room_id is None:
        return []
    return db.query(models.Room).filter(models.Room.id == current_user.room_id).all()


@app.get("/api/v1/rooms/overview")
def get_rooms_overview(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.require_admin),
):
    """Return room-level real telemetry, latest reading, and unresolved anomaly status for the 3D hostel view."""
    rooms = (
        db.query(models.Room, models.HostelBlock.name)
        .join(models.HostelBlock, models.Room.block_id == models.HostelBlock.id)
        .order_by(models.HostelBlock.name, models.Room.room_number)
        .all()
    )

    totals_rows = (
        db.query(
            models.Reading.room_id,
            func.coalesce(func.sum(models.Reading.electricity_kwh), 0.0),
            func.coalesce(func.sum(models.Reading.water_liters), 0.0),
            func.count(models.Reading.id),
        )
        .group_by(models.Reading.room_id)
        .all()
    )
    totals_map = {
        r_id: {"elec": float(e), "water": float(w), "count": int(c)}
        for r_id, e, w, c in totals_rows
    }

    anom_rows = (
        db.query(models.Reading.room_id, func.count(models.Anomaly.id))
        .join(models.Anomaly, models.Anomaly.reading_id == models.Reading.id)
        .filter(models.Anomaly.is_resolved == False)
        .group_by(models.Reading.room_id)
        .all()
    )
    anom_map = {r_id: int(c) for r_id, c in anom_rows}

    overview = []
    for room, block_name in rooms:
        latest = (
            db.query(models.Reading)
            .filter(models.Reading.room_id == room.id)
            .order_by(models.Reading.recorded_at.desc())
            .first()
        )
        t = totals_map.get(room.id, {"elec": 0.0, "water": 0.0, "count": 0})
        active_anom = anom_map.get(room.id, 0)
        latest_elec = round(float(latest.electricity_kwh), 3) if latest else 0.0
        latest_water = round(float(latest.water_liters), 1) if latest else 0.0
        if active_anom > 0:
            room_status = "anomaly"
        elif latest_elec >= 0.8 or latest_water >= 35.0:
            room_status = "high"
        elif t["count"] > 0:
            room_status = "active"
        else:
            room_status = "idle"
        overview.append(
            {
                "id": room.id,
                "block": block_name,
                "room_number": room.room_number,
                "capacity": room.capacity,
                "reading_count": t["count"],
                "total_electricity_kwh": round(t["elec"], 2),
                "total_water_liters": round(t["water"], 1),
                "latest_electricity_kwh": latest_elec,
                "latest_water_liters": latest_water,
                "last_recorded_at": latest.recorded_at.isoformat() if latest else None,
                "active_anomalies": active_anom,
                "status": room_status,
            }
        )
    return overview


@app.get("/api/v1/rooms/{room_id}/readings", response_model=List[schemas.Reading])
def get_room_readings(
    room_id: int,
    limit: int = Query(24, ge=1, le=500),
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    if current_user.role != "admin" and current_user.room_id != room_id:
        raise HTTPException(status_code=403, detail="Not authorized to view readings for this room")

    return (
        db.query(models.Reading)
        .filter(models.Reading.room_id == room_id)
        .order_by(models.Reading.recorded_at.desc())
        .limit(limit)
        .all()
    )


@app.get("/api/v1/analytics/summary")
def get_analytics_summary(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.require_admin),
):
    totals = db.query(
        func.coalesce(func.sum(models.Reading.electricity_kwh), 0.0),
        func.coalesce(func.sum(models.Reading.water_liters), 0.0),
        func.count(models.Reading.id),
    ).first()

    active_anomalies = (
        db.query(func.count(models.Anomaly.id)).filter(models.Anomaly.is_resolved == False).scalar() or 0
    )

    block_rows = (
        db.query(
            models.HostelBlock.name,
            func.coalesce(func.sum(models.Reading.electricity_kwh), 0.0),
            func.coalesce(func.sum(models.Reading.water_liters), 0.0),
        )
        .outerjoin(models.Room, models.Room.block_id == models.HostelBlock.id)
        .outerjoin(models.Reading, models.Reading.room_id == models.Room.id)
        .group_by(models.HostelBlock.id, models.HostelBlock.name)
        .order_by(models.HostelBlock.name)
        .all()
    )

    block_comparison = [
        {
            "block": f"Block {name}",
            "electricity_kwh": round(float(elec), 2),
            "water_liters": round(float(water), 1),
        }
        for name, elec, water in block_rows
    ]

    top_rooms_rows = (
        db.query(
            models.Room.id,
            models.Room.room_number,
            func.coalesce(func.sum(models.Reading.electricity_kwh), 0.0).label("elec"),
            func.coalesce(func.sum(models.Reading.water_liters), 0.0).label("water"),
        )
        .join(models.Reading, models.Reading.room_id == models.Room.id)
        .group_by(models.Room.id, models.Room.room_number)
        .order_by(func.sum(models.Reading.electricity_kwh).desc())
        .limit(5)
        .all()
    )

    top_rooms = [
        {
            "room_id": r_id,
            "room_number": r_num,
            "electricity_kwh": round(float(elec), 2),
            "water_liters": round(float(water), 1),
        }
        for r_id, r_num, elec, water in top_rooms_rows
    ]

    recent_readings = (
        db.query(models.Reading).order_by(models.Reading.recorded_at.desc()).limit(120).all()
    )
    hourly_buckets = {}
    for r in recent_readings:
        key = r.recorded_at.strftime("%m-%d %H:00")
        if key not in hourly_buckets:
            hourly_buckets[key] = {"time": key, "electricity_kwh": 0.0, "water_liters": 0.0}
        hourly_buckets[key]["electricity_kwh"] += float(r.electricity_kwh)
        hourly_buckets[key]["water_liters"] += float(r.water_liters)

    trend = [
        {
            "time": v["time"],
            "electricity_kwh": round(v["electricity_kwh"], 2),
            "water_liters": round(v["water_liters"], 1),
        }
        for v in sorted(hourly_buckets.values(), key=lambda x: x["time"])[-24:]
    ]

    return {
        "total_electricity_kwh": round(float(totals[0]), 2),
        "total_water_liters": round(float(totals[1]), 1),
        "total_readings": int(totals[2]),
        "active_anomalies": int(active_anomalies),
        "block_comparison": block_comparison,
        "top_rooms": top_rooms,
        "recent_trend": trend,
    }


@app.get("/api/v1/alerts")
def get_alerts(
    include_resolved: bool = False,
    room_id: Optional[int] = None,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    query = (
        db.query(models.Alert, models.Anomaly, models.Reading, models.Room)
        .join(models.Anomaly, models.Alert.anomaly_id == models.Anomaly.id)
        .join(models.Reading, models.Anomaly.reading_id == models.Reading.id)
        .join(models.Room, models.Reading.room_id == models.Room.id)
    )

    if current_user.role != "admin":
        if current_user.room_id is None:
            return []
        query = query.filter(models.Room.id == current_user.room_id)
    elif room_id is not None:
        query = query.filter(models.Room.id == room_id)

    if not include_resolved:
        query = query.filter(models.Anomaly.is_resolved == False)

    rows = query.order_by(models.Alert.created_at.desc()).limit(50).all()

    return [
        {
            "id": alert.id,
            "anomaly_id": anomaly.id,
            "room_id": room.id,
            "room_number": room.room_number,
            "resource_type": anomaly.resource_type,
            "anomaly_score": anomaly.anomaly_score,
            "electricity_kwh": reading.electricity_kwh,
            "water_liters": reading.water_liters,
            "message": alert.message,
            "severity": alert.severity,
            "is_resolved": anomaly.is_resolved,
            "created_at": alert.created_at.isoformat(),
        }
        for alert, anomaly, reading, room in rows
    ]


@app.post("/api/v1/alerts/{alert_id}/resolve")
def resolve_alert(
    alert_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.require_admin),
):
    alert = db.query(models.Alert).filter(models.Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    anomaly = db.query(models.Anomaly).filter(models.Anomaly.id == alert.anomaly_id).first()
    if anomaly:
        anomaly.is_resolved = True
        db.commit()

    return {"status": "resolved", "alert_id": alert_id}


@app.post("/api/v1/demo/live-run")
def run_live_demo_sequence(
    resource_type: str = Query("electricity", pattern="^(electricity|water)$"),
    room_id: Optional[int] = None,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.require_admin),
):
    """
    Admin-only one-click live demo sequence: records 3 normal baseline readings followed
    by 1 anomalous electricity or water spike through Isolation Forest without exposing device tokens.
    """
    room = (
        db.query(models.Room).filter(models.Room.id == room_id).first()
        if room_id
        else db.query(models.Room).order_by(models.Room.id.asc()).first()
    )
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    normal_samples = [
        {"electricity_kwh": 0.19, "water_liters": 9.4},
        {"electricity_kwh": 0.24, "water_liters": 11.2},
        {"electricity_kwh": 0.21, "water_liters": 10.1},
    ]

    steps = []
    for idx, sample in enumerate(normal_samples, start=1):
        reading, decision, alerts = ml_service.record_and_evaluate_reading(
            db, room.id, sample["electricity_kwh"], sample["water_liters"]
        )
        steps.append(
            {
                "step": idx,
                "kind": "normal",
                "room_id": room.id,
                "room_number": room.room_number,
                "reading_id": reading.id,
                "electricity_kwh": reading.electricity_kwh,
                "water_liters": reading.water_liters,
                "anomaly_detected": len(alerts) > 0,
                "decision": decision,
            }
        )

    spike = (
        {"electricity_kwh": 4.85, "water_liters": 11.8}
        if resource_type == "electricity"
        else {"electricity_kwh": 0.22, "water_liters": 152.0}
    )
    anom_reading, anom_decision, anom_alerts = ml_service.record_and_evaluate_reading(
        db, room.id, spike["electricity_kwh"], spike["water_liters"]
    )
    steps.append(
        {
            "step": 4,
            "kind": f"abnormal_{resource_type}",
            "room_id": room.id,
            "room_number": room.room_number,
            "reading_id": anom_reading.id,
            "electricity_kwh": anom_reading.electricity_kwh,
            "water_liters": anom_reading.water_liters,
            "anomaly_detected": len(anom_alerts) > 0,
            "decision": anom_decision,
            "alerts_created": len(anom_alerts),
        }
    )

    return {
        "status": "completed",
        "resource_type": resource_type,
        "room_id": room.id,
        "room_number": room.room_number,
        "steps": steps,
    }


@app.post("/api/v1/demo/reset")
def reset_demo_data(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.require_admin),
):
    """Safely remove post-seed demo/simulated readings, anomalies, and alerts while preserving original seed data."""
    seed_reading_ids = [r[0] for r in db.query(models.Reading.id).order_by(models.Reading.id.asc()).limit(145).all()]
    seed_anomaly_ids = [a[0] for a in db.query(models.Anomaly.id).order_by(models.Anomaly.id.asc()).limit(1).all()]
    seed_alert_ids = [al[0] for al in db.query(models.Alert.id).order_by(models.Alert.id.asc()).limit(1).all()]

    deleted_alerts = (
        db.query(models.Alert).filter(~models.Alert.id.in_(seed_alert_ids)).delete(synchronize_session=False)
        if seed_alert_ids
        else db.query(models.Alert).delete(synchronize_session=False)
    )
    deleted_anomalies = (
        db.query(models.Anomaly).filter(~models.Anomaly.id.in_(seed_anomaly_ids)).delete(synchronize_session=False)
        if seed_anomaly_ids
        else db.query(models.Anomaly).delete(synchronize_session=False)
    )
    deleted_readings = (
        db.query(models.Reading).filter(~models.Reading.id.in_(seed_reading_ids)).delete(synchronize_session=False)
        if seed_reading_ids
        else db.query(models.Reading).delete(synchronize_session=False)
    )

    if seed_anomaly_ids:
        db.query(models.Anomaly).filter(models.Anomaly.id == seed_anomaly_ids[0]).update({"is_resolved": False})
    db.query(models.IoTDevice).update({"relay_state": True})
    db.commit()

    return {
        "status": "reset",
        "preserved_seed_readings": len(seed_reading_ids),
        "deleted_readings": deleted_readings,
        "deleted_anomalies": deleted_anomalies,
        "deleted_alerts": deleted_alerts,
    }


@app.post("/api/v1/anomalies/inject")
def inject_demo_anomaly(
    room_id: Optional[int] = None,
    resource_type: str = Query("electricity", pattern="^(electricity|water)$"),
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.require_admin),
):
    """Trigger a realistic abnormal reading for live demo verification through Isolation Forest."""
    room = (
        db.query(models.Room).filter(models.Room.id == room_id).first()
        if room_id
        else db.query(models.Room).first()
    )
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    e_kwh = 4.65 if resource_type == "electricity" else 0.22
    w_lit = 145.0 if resource_type == "water" else 11.5

    reading, decision, alerts = ml_service.record_and_evaluate_reading(db, room.id, e_kwh, w_lit)
    return {
        "reading_id": reading.id,
        "room_id": room.id,
        "room_number": room.room_number,
        "electricity_kwh": reading.electricity_kwh,
        "water_liters": reading.water_liters,
        "decision": decision,
        "alerts_created": len(alerts),
    }


@app.get("/api/v1/predictions/{room_id}")
def get_predictions(
    room_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    if current_user.role != "admin" and current_user.room_id != room_id:
        raise HTTPException(status_code=403, detail="Not authorized to view predictions for this room")

    room = db.query(models.Room).filter(models.Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    return ml_service.predict_room_consumption(db, room_id, days=7)


@app.get("/api/v1/recommendations/{room_id}")
def get_recommendations(
    room_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    if current_user.role != "admin" and current_user.room_id != room_id:
        raise HTTPException(status_code=403, detail="Not authorized to view recommendations for this room")

    readings = (
        db.query(models.Reading)
        .filter(models.Reading.room_id == room_id)
        .order_by(models.Reading.recorded_at.desc())
        .limit(48)
        .all()
    )
    if not readings:
        return []

    recs = []
    night_elec = [r.electricity_kwh for r in readings if 1 <= r.recorded_at.hour <= 5]
    if night_elec and max(night_elec) > 1.0:
        recs.append(
            {
                "type": "rule-based",
                "severity": "HIGH",
                "title": "High Late-Night Electricity Load",
                "description": f"Peak night reading of {max(night_elec):.2f} kWh/hr detected between 1 AM and 5 AM. Check geysers or heaters.",
            }
        )

    avg_water = sum(r.water_liters for r in readings) / len(readings)
    max_water = max(r.water_liters for r in readings)
    if max_water > max(50.0, avg_water * 2.5):
        recs.append(
            {
                "type": "rule-based",
                "severity": "MEDIUM",
                "title": "Water Usage Spike Detected",
                "description": f"Peak water flow ({max_water:.1f} L/hr) is more than 2.5x your room average ({avg_water:.1f} L/hr). Inspect taps for leaks.",
            }
        )

    unresolved_count = (
        db.query(func.count(models.Anomaly.id))
        .join(models.Reading, models.Anomaly.reading_id == models.Reading.id)
        .filter(models.Reading.room_id == room_id, models.Anomaly.is_resolved == False)
        .scalar()
        or 0
    )
    if unresolved_count > 0:
        recs.append(
            {
                "type": "ml-backed",
                "severity": "HIGH",
                "title": f"{unresolved_count} Active Isolation Forest Alert(s)",
                "description": "Our anomaly detection model flagged recent consumption spikes in your room. Verify appliances are turned off when unattended.",
            }
        )

    if not recs:
        recs.append(
            {
                "type": "rule-based",
                "severity": "LOW",
                "title": "Consumption Within Normal Baseline",
                "description": f"Recent room average is {sum(r.electricity_kwh for r in readings)/len(readings):.2f} kWh/hr and {avg_water:.1f} L/hr.",
            }
        )

    return recs
