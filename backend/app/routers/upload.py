"""Upload router — image upload triggers ML inference."""
import os
import uuid
from fastapi import APIRouter, UploadFile, File, Form, Depends
from sqlalchemy.orm import Session
from PIL import Image

from ..database import get_db
from ..models import DamageReport, DamageType, SeverityLevel, ImageSourceType, RepairStatusEnum
from ..schemas import UploadResponse, DetectionResult
from ..services.inference import run_inference, draw_annotations
from ..services.severity import compute_severity_for_detections
from ..config import settings

router = APIRouter(prefix="/api/upload", tags=["Upload"])


@router.post("/", response_model=UploadResponse)
async def upload_image(
    file: UploadFile = File(...),
    ward_id: int = Form(default=1),
    road_id: int = Form(default=None),
    latitude: float = Form(default=17.6599),
    longitude: float = Form(default=75.9064),
    image_source: str = Form(default="Mobile"),
    model_name: str = Form(default="YOLOv8n"),
    db: Session = Depends(get_db),
):
    # Save uploaded file
    ext = os.path.splitext(file.filename)[1] or ".jpg"
    filename = f"{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(settings.UPLOAD_DIR, filename)

    content = await file.read()
    with open(filepath, "wb") as f:
        f.write(content)

    # Get image dimensions
    img = Image.open(filepath)
    img_size = img.size

    # Run ML inference
    detections, inference_time = run_inference(filepath, model_name)

    # Compute severity for each detection
    detections = compute_severity_for_detections(detections, img_size)

    # Draw annotations
    annotated_filename = draw_annotations(filepath, detections)

    # Save damage reports to DB
    source_enum = ImageSourceType(image_source) if image_source in [e.value for e in ImageSourceType] else ImageSourceType.MOBILE

    for det in detections:
        damage_type_enum = DamageType.POTHOLE if det["damage_type"] == "Pothole" else DamageType.CRACK
        severity_enum = SeverityLevel(det["severity"])

        report = DamageReport(
            ward_id=ward_id,
            road_id=road_id,
            damage_type=damage_type_enum,
            severity=severity_enum,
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
        message=f"Detected {len(detections)} damage(s) using {model_name} in {inference_time:.1f}ms",
        image_id=filename,
        annotated_image_url=f"/annotated/{annotated_filename}",
        detections=detection_results,
        total_detections=len(detections),
    )
