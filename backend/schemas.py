from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class RoomBase(BaseModel):
    room_number: str
    capacity: int

class RoomCreate(RoomBase):
    block_id: int

class Room(RoomBase):
    id: int
    block_id: int
    class Config:
        from_attributes = True

class UserBase(BaseModel):
    email: str
    role: str

class UserCreate(UserBase):
    password: str
    room_id: Optional[int] = None

class User(UserBase):
    id: int
    room_id: Optional[int] = None
    class Config:
        from_attributes = True

class ReadingBase(BaseModel):
    electricity_kwh: float
    water_liters: float
    recorded_at: Optional[datetime] = None

class ReadingCreate(ReadingBase):
    room_id: int

class Reading(ReadingBase):
    id: int
    room_id: int
    class Config:
        from_attributes = True
        
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

class IoTReadingCreate(BaseModel):
    device_token: str
    electricity_kwh: float
    water_liters: float
    current_amps: Optional[float] = 0.0
    flow_rate_lpm: Optional[float] = 0.0

class IoTDeviceSchema(BaseModel):
    id: int
    device_token: str
    device_name: str
    mac_address: Optional[str] = None
    room_id: int
    is_online: bool
    relay_state: bool
    last_ping: datetime
    class Config:
        from_attributes = True

