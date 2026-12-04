from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, Float, DateTime
from sqlalchemy.orm import relationship
from .database import Base
import datetime

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    password_hash = Column(String)
    role = Column(String) # "admin" or "student"
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=True)
    
    room = relationship("Room", back_populates="users")

class HostelBlock(Base):
    __tablename__ = "hostel_blocks"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True)
    
    rooms = relationship("Room", back_populates="block")

class Room(Base):
    __tablename__ = "rooms"
    id = Column(Integer, primary_key=True, index=True)
    block_id = Column(Integer, ForeignKey("hostel_blocks.id"))
    room_number = Column(String, index=True)
    capacity = Column(Integer)
    
    block = relationship("HostelBlock", back_populates="rooms")
    users = relationship("User", back_populates="room")
    readings = relationship("Reading", back_populates="room")

class Reading(Base):
    __tablename__ = "readings"
    id = Column(Integer, primary_key=True, index=True)
    room_id = Column(Integer, ForeignKey("rooms.id"))
    recorded_at = Column(DateTime, default=datetime.datetime.utcnow, index=True)
    electricity_kwh = Column(Float)
    water_liters = Column(Float)
    
    room = relationship("Room", back_populates="readings")
    anomaly = relationship("Anomaly", back_populates="reading", uselist=False)

class Anomaly(Base):
    __tablename__ = "anomalies"
    id = Column(Integer, primary_key=True, index=True)
    reading_id = Column(Integer, ForeignKey("readings.id"))
    resource_type = Column(String) # "electricity" or "water"
    anomaly_score = Column(Float)
    is_resolved = Column(Boolean, default=False)
    
    reading = relationship("Reading", back_populates="anomaly")
    alerts = relationship("Alert", back_populates="anomaly")

class Alert(Base):
    __tablename__ = "alerts"
    id = Column(Integer, primary_key=True, index=True)
    anomaly_id = Column(Integer, ForeignKey("anomalies.id"))
    message = Column(String)
    severity = Column(String)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    anomaly = relationship("Anomaly", back_populates="alerts")

class IoTDevice(Base):
    __tablename__ = "iot_devices"
    id = Column(Integer, primary_key=True, index=True)
    device_token = Column(String, unique=True, index=True)
    mac_address = Column(String, nullable=True)
    room_id = Column(Integer, ForeignKey("rooms.id"))
    device_name = Column(String, default="ESP32-Node")
    is_online = Column(Boolean, default=True)
    relay_state = Column(Boolean, default=True) # True = Relay Closed / Power ON
    last_ping = Column(DateTime, default=datetime.datetime.utcnow)
    
    room = relationship("Room")

