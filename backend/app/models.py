import enum
from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Float, Text, DateTime,
    ForeignKey, Enum as SQLEnum, Boolean
)
from sqlalchemy.orm import relationship
from .database import Base


class SeverityLevel(str, enum.Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"


class DamageType(str, enum.Enum):
    POTHOLE = "Pothole"
    CRACK = "Crack"


class RepairStatusEnum(str, enum.Enum):
    PENDING = "Pending"
    IN_PROGRESS = "In Progress"
    COMPLETED = "Completed"


class ImageSourceType(str, enum.Enum):
    DRONE = "Drone"
    VEHICLE_MOUNTED = "Vehicle Mounted"
    MOBILE = "Mobile"


class UserRole(str, enum.Enum):
    ADMIN = "admin"
    ENGINEER = "engineer"


class Ward(Base):
    __tablename__ = "wards"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, unique=True)
    ward_number = Column(Integer, nullable=False, unique=True)
    area_sq_km = Column(Float, default=0.0)
    population = Column(Integer, default=0)
    roads = relationship("Road", back_populates="ward")
    damage_reports = relationship("DamageReport", back_populates="ward")


class Road(Base):
    __tablename__ = "roads"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    ward_id = Column(Integer, ForeignKey("wards.id"), nullable=False)
    length_km = Column(Float, default=0.0)
    traffic_level = Column(Integer, default=5)  # 1-10 scale
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    ward = relationship("Ward", back_populates="roads")
    damage_reports = relationship("DamageReport", back_populates="road")


class DamageReport(Base):
    __tablename__ = "damage_reports"
    id = Column(Integer, primary_key=True, index=True)
    ward_id = Column(Integer, ForeignKey("wards.id"), nullable=False)
    road_id = Column(Integer, ForeignKey("roads.id"), nullable=True)
    damage_type = Column(SQLEnum(DamageType, native_enum=False, length=20), nullable=False)
    severity = Column(SQLEnum(SeverityLevel, native_enum=False, length=20), nullable=False)
    confidence_score = Column(Float, nullable=False)
    bbox_x = Column(Float, nullable=False)
    bbox_y = Column(Float, nullable=False)
    bbox_width = Column(Float, nullable=False)
    bbox_height = Column(Float, nullable=False)
    area_pixels = Column(Float, default=0.0)
    priority_score = Column(Float, default=0.0)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    image_source = Column(SQLEnum(ImageSourceType, native_enum=False, length=30), default=ImageSourceType.MOBILE)
    original_image_path = Column(String(500), nullable=False)
    annotated_image_path = Column(String(500), nullable=True)
    repair_status = Column(SQLEnum(RepairStatusEnum, native_enum=False, length=20), default=RepairStatusEnum.PENDING)
    reporter_name = Column(String(100), nullable=True)
    reporter_contact = Column(String(50), nullable=True)
    notes = Column(Text, nullable=True)
    detected_at = Column(DateTime, default=datetime.utcnow)
    repaired_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    ward = relationship("Ward", back_populates="damage_reports")
    road = relationship("Road", back_populates="damage_reports")


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(100), unique=True, nullable=False)
    full_name = Column(String(100), nullable=False)
    hashed_password = Column(String(200), nullable=False)
    role = Column(SQLEnum(UserRole, native_enum=False, length=20), default=UserRole.ENGINEER)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
