"""Upload router — validate potholes via LLM, then save with geolocation."""
import os
import uuid
from typing import Optional
from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException
from sqlalchemy.orm import Session
from PIL import Image

from ..database import get_db
from ..models import DamageReport, DamageType, SeverityLevel, ImageSourceType, RepairStatusEnum
from ..schemas import UploadResponse, DetectionResult, ValidateResponse
from ..services.inference import run_inference, draw_annotations, InferenceRateLimitError, InferenceError
from ..services.severity import compute_severity_for_detections
from ..config import settings
from ..city_config import DEFAULT_LAT, DEFAULT_LNG, is_within_bounds, nearest_ward_id

router = APIRouter(prefix="/api/upload", tags=["Upload"])


def _safe_inference(filepath: str, model_name: str):
    try:
        return run_inference(filepath, model_name)
    except InferenceRateLimitError as exc:
        raise HTTPException(429, str(exc)) from exc
    except InferenceError as exc:
        raise HTTPException(503, str(exc)) from exc
    except Exception as exc:
        raise HTTPException(503, f"Model detection unavailable: {exc}") from exc


def _save_upload(file: UploadFile, content: bytes) -> tuple:
    ext = os.path.splitext(file.filename or "")[1] or ".jpg"
    filename = f"{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(settings.UPLOAD_DIR, filename)
    with open(filepath, "wb") as f:
        f.write(content)
    return filename, filepath


@router.post("/validate", response_model=ValidateResponse)
async def validate_image(
    file: UploadFile = File(...),
    model_name: str = Form(default=""),
):
    """Run LLM vision check — returns whether potholes/cracks were found (no DB write)."""
    content = await file.read()
    filename, filepath = _save_upload(file, content)

    img = Image.open(filepath)
    img_size = img.size

    try:
        detections, inference_time = _safe_inference(filepath, model_name or None)
    except HTTPException:
        os.remove(filepath)
        raise
    detections = compute_severity_for_detections(detections, img_size)

    has_damage = len(detections) > 0
    message = (
        f"Found {len(detections)} damage(s) — proceed to pin location on map."
        if has_damage
        else "No potholes or cracks detected in this image. Please upload a clear road damage photo."
    )

    detection_results = [
        DetectionResult(
            damage_type=d["damage_type"],
            confidence=d["confidence"],
            bbox_x=d["bbox_x"],
            bbox_y=d["bbox_y"],
            bbox_width=d["bbox_width"],
            bbox_height=d["bbox_height"],
            area_pixels=d["area_pixels"],
            severity=d["severity"],
            priority_score=d["priority_score"],
        )
        for d in detections
    ]

    return ValidateResponse(
        valid=has_damage,
        message=message,
        image_id=filename,
        detections=detection_results,
        total_detections=len(detections),
        inference_time_ms=round(inference_time, 1),
    )


@router.post("/", response_model=UploadResponse)
async def upload_image(
    file: UploadFile = File(...),
    latitude: float = Form(...),
    longitude: float = Form(...),
    reporter_name: str = Form(...),
    reporter_contact: str = Form(...),
    notes: str = Form(default=""),
    ward_id: Optional[int] = Form(default=None),
    road_id: int = Form(default=None),
    image_source: str = Form(default="Mobile"),
    model_name: str = Form(default=""),
    db: Session = Depends(get_db),
):
    reporter_name = reporter_name.strip()
    reporter_contact = reporter_contact.strip()
    notes = (notes or "").strip()

    if not reporter_name or not reporter_contact:
        raise HTTPException(400, "Name and contact are required.")

    if not is_within_bounds(latitude, longitude):
        raise HTTPException(
            400,
            "Location must be within Bangalore city limits. Adjust the pin on the map.",
        )

    content = await file.read()
    filename, filepath = _save_upload(file, content)

    img = Image.open(filepath)
    img_size = img.size

    try:
        detections, inference_time = _safe_inference(filepath, model_name or None)
    except HTTPException:
        os.remove(filepath)
        raise
    detections = compute_severity_for_detections(detections, img_size)

    if not detections:
        os.remove(filepath)
        raise HTTPException(
            400,
            "No potholes or cracks detected. Upload was rejected — please use a clear road damage photo.",
        )

    annotated_filename = draw_annotations(filepath, detections)

    if ward_id is None:
        ward_id = nearest_ward_id(latitude, longitude)

    source_enum = (
        ImageSourceType(image_source)
        if image_source in [e.value for e in ImageSourceType]
        else ImageSourceType.MOBILE
    )

    for det in detections:
        report = DamageReport(
            ward_id=ward_id,
            road_id=road_id,
            damage_type=DamageType.POTHOLE if det["damage_type"] == "Pothole" else DamageType.CRACK,
            severity=SeverityLevel(det["severity"]),
            confidence_score=det["confidence"],
            bbox_x=det["bbox_x"],
            bbox_y=det["bbox_y"],
            bbox_width=det["bbox_width"],
            bbox_height=det["bbox_height"],
            area_pixels=det["area_pixels"],
            priority_score=det["priority_score"],
            latitude=latitude,
            longitude=longitude,
            image_source=source_enum,
            original_image_path=filename,
            annotated_image_path=annotated_filename,
            repair_status=RepairStatusEnum.PENDING,
            reporter_name=reporter_name,
            reporter_contact=reporter_contact,
            notes=notes or None,
        )
        db.add(report)

    db.commit()

    detection_results = [
        DetectionResult(
            damage_type=d["damage_type"],
            confidence=d["confidence"],
            bbox_x=d["bbox_x"],
            bbox_y=d["bbox_y"],
            bbox_width=d["bbox_width"],
            bbox_height=d["bbox_height"],
            area_pixels=d["area_pixels"],
            severity=d["severity"],
            priority_score=d["priority_score"],
        )
        for d in detections
    ]

    return UploadResponse(
        message=f"Reported {len(detections)} damage(s) at ({latitude:.5f}, {longitude:.5f})",
        image_id=filename,
        annotated_image_url=f"/annotated/{annotated_filename}",
        detections=detection_results,
        total_detections=len(detections),
        latitude=latitude,
        longitude=longitude,
        ward_id=ward_id,
        reporter_name=reporter_name,
        reporter_contact=reporter_contact,
    )
