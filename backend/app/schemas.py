from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel


# --- Auth ---
class UserCreate(BaseModel):
    username: str
    email: str
    full_name: str
    password: str
    role: str = "engineer"

class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    full_name: str
    role: str
    is_active: bool
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class LoginRequest(BaseModel):
    username: str
    password: str


# --- Ward ---
class WardCreate(BaseModel):
    name: str
    ward_number: int
    area_sq_km: float = 0.0
    population: int = 0

class WardResponse(BaseModel):
    id: int
    name: str
    ward_number: int
    area_sq_km: float
    population: int
    class Config:
        from_attributes = True

class WardStats(BaseModel):
    ward: WardResponse
    total_damages: int
    high_severity: int
    medium_severity: int
    low_severity: int
    pending_repairs: int
    completed_repairs: int


# --- Road ---
class RoadCreate(BaseModel):
    name: str
    ward_id: int
    length_km: float = 0.0
    traffic_level: int = 5
    latitude: Optional[float] = None
    longitude: Optional[float] = None

class RoadResponse(BaseModel):
    id: int
    name: str
    ward_id: int
    length_km: float
    traffic_level: int
    latitude: Optional[float]
    longitude: Optional[float]
    class Config:
        from_attributes = True


# --- Detection / Damage Report ---
class DetectionResult(BaseModel):
    damage_type: str
    confidence: float
    bbox_x: float
    bbox_y: float
    bbox_width: float
    bbox_height: float
    area_pixels: float
    severity: str
    priority_score: float

class ValidateResponse(BaseModel):
    valid: bool
    message: str
    image_id: str
    detections: List[DetectionResult]
    total_detections: int
    inference_time_ms: float

class UploadResponse(BaseModel):
    message: str
    image_id: str
    annotated_image_url: str
    detections: List[DetectionResult]
    total_detections: int
    latitude: float
    longitude: float
    ward_id: int
    reporter_name: str
    reporter_contact: str

class DamageReportResponse(BaseModel):
    id: int
    ward_id: int
    road_id: Optional[int]
    damage_type: str
    severity: str
    confidence_score: float
    bbox_x: float
    bbox_y: float
    bbox_width: float
    bbox_height: float
    area_pixels: float
    priority_score: float
    latitude: Optional[float]
    longitude: Optional[float]
    image_source: str
    original_image_path: str
    annotated_image_path: Optional[str]
    repair_status: str
    reporter_name: Optional[str] = None
    reporter_contact: Optional[str] = None
    notes: Optional[str] = None
    detected_at: datetime
    repaired_at: Optional[datetime]
    class Config:
        from_attributes = True

class RepairStatusUpdate(BaseModel):
    repair_status: str
    reporter_name: Optional[str] = None
    reporter_contact: Optional[str] = None
    notes: Optional[str] = None


# --- Analytics ---
class DashboardStats(BaseModel):
    total_detections: int
    total_potholes: int
    total_cracks: int
    high_severity_count: int
    medium_severity_count: int
    low_severity_count: int
    pending_repairs: int
    in_progress_repairs: int
    completed_repairs: int
    avg_confidence: float
    detection_trend: List[dict]
    severity_distribution: List[dict]
    ward_summary: List[dict]


# --- Model Analysis ---
class ModelMetrics(BaseModel):
    model_name: str
    mAP50: float
    mAP50_95: float
    precision: float
    recall: float
    f1: float
    inference_ms: float
    model_size_mb: float

class ModelComparisonResponse(BaseModel):
    models: List[ModelMetrics]
    training_loss: dict
    confusion_matrices: dict
    f1_confidence_curves: dict
    recommendation: dict

class ImageComparisonResult(BaseModel):
    model_name: str
    detections: List[DetectionResult]
    inference_time_ms: float
    annotated_image_url: str
